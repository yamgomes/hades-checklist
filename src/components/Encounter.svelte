<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { blockedBySigil, groupPicksByPriority } from "../../planner.ts";
  import { byName } from "../catalog/display";
  import { boons } from "../catalog/index.ts";
  import { focus, type Checklist } from "../checklist.svelte";
  import type { TaskResult } from "../domain";
  import { ForecastSelection } from "../forecast-selection.svelte";
  import { startPlanning, type PanelResult } from "../planning";
  import EncounterHeader from "./EncounterHeader.svelte";
  import ForecastControls from "./ForecastControls.svelte";
  import PickCard from "./PickCard.svelte";
  import PlanningStatus from "./PlanningStatus.svelte";

  let {
    model,
    enabled,
    visible,
  }: { model: Checklist; enabled: boolean; visible: boolean } = $props();
  const filter = new ForecastSelection();
  let encounter = $derived(model.encounter);
  let isHammer = $derived(encounter === "Hammer");
  let nextGod = $derived(
    filter.open && encounter && !isHammer ? filter.god || undefined : undefined,
  );
  let targetOptions = $derived.by(() => {
    const god = filter.god;
    return god
      ? boons
          .filter(
            (boon) =>
              boon.gods.includes(god) &&
              !model.collected.has(boon.id) &&
              !blockedBySigil(boon, model.held),
          )
          .sort(byName)
      : [];
  });
  let chosenTarget = $derived(
    nextGod && targetOptions.some((boon) => boon.id === filter.target)
      ? filter.target
      : "",
  );
  let result = $state.raw<PanelResult<TaskResult<"encounter">>>({
    status: "loading",
  });
  let ranked = $derived(result.status === "ready" ? result.value.ranked : []);
  let forecast = $derived(
    result.status === "ready" ? result.value.forecast : undefined,
  );
  let groups = $derived(groupPicksByPriority(ranked));
  let first = $derived(ranked[0]);
  let leading = $derived(
    first !== undefined &&
      (isHammer
        ? first.fresh ||
          ranked.some((pick) => pick.loses.length > first.loses.length)
        : (first.score ?? 0) > 0),
  );
  let list: HTMLDivElement;

  $effect(() => {
    if (!visible || isHammer) {
      filter.reset();
    }
  });

  $effect(() => {
    if (
      filter.target &&
      !targetOptions.some((boon) => boon.id === filter.target)
    )
      filter.target = "";
  });

  $effect(() => {
    if (!enabled || !encounter || (isHammer && !model.progress.weapon)) return;
    return startPlanning(
      model.planner,
      "encounter",
      {
        ...model.context,
        god: encounter,
        forecastGod: nextGod,
        offered: [...model.offered],
        target: chosenTarget,
        modifiers: {
          ...model.modifiers,
          trial: filter.kind === "trial",
          rarityBonus: Number(filter.bonus),
        },
      },
      (value) => {
        result = value;
      },
    );
  });

  function clearOffers() {
    model.offered = [];
    void focus("open-offers");
  }
</script>

<Card
  as="section"
  class="encounter"
  aria-labelledby="encounter-heading"
  hidden={!visible}
>
  <EncounterHeader {model} />
  <ForecastControls
    {filter}
    {chosenTarget}
    {targetOptions}
    {forecast}
    {isHammer}
    resetScroll={() => {
      list.scrollTop = 0;
    }}
    showHelp={() => {
      model.dialog = { kind: "forecast" };
    }}
  />

  <div class="flex items-center justify-between gap-4">
    <h3 id="rank-heading">Lista de prioridade</h3>
    <Button
      variant="link"
      size="sm"
      type="button"
      hidden={!model.offered.length}
      onclick={clearOffers}>Limpar opções</Button
    >
  </div>
  <p class="mt-1 mb-2 text-sm text-muted-foreground">
    {#if isHammer && !model.progress.weapon}
      Selecione sua arma para consultar as melhorias do martelo.
    {:else if isHammer}
      Priorize melhorias faltantes que preservam outras opções para esta
      tentativa.
    {:else if model.offered.length}
      Compare o avanço na coleção, os pré-requisitos e o efeito de cada escolha
      nos espaços ocupados.
    {:else}
      Informe as opções do jogo para restringir a comparação.
    {/if}
    {#if !isHammer && !nextGod}
      A prioridade já considera como cada escolha afeta futuras ofertas
      olímpicas.
    {/if}
  </p>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (A lista é rolável pelo teclado.) -->
  <div
    class="recommendations"
    role="region"
    aria-labelledby="rank-heading"
    tabindex="0"
    bind:this={list}
    aria-busy={(!isHammer || Boolean(model.progress.weapon)) &&
      result.status === "loading"}
  >
    {#if !isHammer || model.progress.weapon}
      <PlanningStatus status={result.status} />
      {#if result.status === "ready"}
        {#each groups as group, index (group[0]?.boon.id)}
          <Card
            as="section"
            class={["priority-group", { leading: index === 0 && leading }]}
            aria-labelledby={"priority-heading-" + (index + 1)}
          >
            <header class="priority-group-heading">
              <h4 id={"priority-heading-" + (index + 1)}>
                Prioridade {index + 1}
              </h4>
              {#if group.length > 1}<span class="text-muted-foreground"
                  >{group.length} opções empatadas</span
                >{/if}
            </header>
            <div class="priority-entries">
              {#each group as pick (pick.boon.id)}
                <PickCard
                  {model}
                  {pick}
                  {forecast}
                  target={chosenTarget}
                  highlighted={index === 0 && leading}
                />
              {/each}
            </div>
          </Card>
        {:else}
          <p class="empty">
            Nenhuma sugestão com a configuração registrada. Você pode informar
            as opções que aparecem no jogo.
          </p>
        {/each}
      {/if}
    {/if}
  </div>
</Card>

<style lang="postcss">
  @reference "../../style.css";

  :global(.encounter) {
    @apply min-w-0 border border-border;
    padding: clamp(0.65rem, 1.2vw, 1rem);
  }

  .recommendations {
    @apply grid gap-3;
    align-content: start;
  }
  .recommendations :global(.priority-group) {
    background: #2b222c;
    border: 1px solid #4f3b4b;
    border-radius: 0.7rem;
  }
  .recommendations :global(.priority-group.leading) {
    border-color: #aa6f70;
  }
  .priority-group-heading {
    @apply flex items-baseline flex-wrap;
    gap: 0.35rem 0.7rem;
    padding: 0.65rem 0.85rem;
    border-bottom: 1px solid var(--line);
  }
  .recommendations :global(.priority-group.leading .priority-group-heading) {
    background: #3d2932;
    border-radius: 0.65rem 0.65rem 0 0;
  }
  .priority-group-heading h4 {
    font:
      650 1rem "Segoe UI",
      system-ui,
      sans-serif;
  }
  .priority-group-heading span {
    font-size: 0.85rem;
  }
  .priority-entries > :global(.pick + .pick) {
    border-top: 1px solid var(--line);
  }
</style>
