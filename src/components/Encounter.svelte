<script lang="ts">
  import { t } from "../i18n";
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
  let showFutureOffer = $derived(
    ranked.some(({ futureOffer }) => futureOffer && futureOffer.chance > 0),
  );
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
  class="min-w-0 border border-border p-[clamp(.65rem,1.2vw,1rem)]"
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
    <h3 id="rank-heading">{t("encounter.priorityList")}</h3>
    <Button
      variant="link"
      size="sm"
      type="button"
      hidden={!model.offered.length}
      onclick={clearOffers}>{t("encounter.clearOptions")}</Button
    >
  </div>
  <p class="mt-1 mb-2 text-sm text-muted-foreground">
    {#if isHammer && !model.progress.weapon}
      {t("encounter.weaponRequired")}
    {:else if isHammer}
      {t("encounter.hammerAdvice")}
    {:else if model.offered.length}
      {t("encounter.boonAdvice")}
    {:else}
      {t("encounter.enterOptionsAdvice")}
    {/if}
    {#if !isHammer && !nextGod}
      {t("encounter.futureOffersAdvice")}
    {/if}
  </p>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (A lista é rolável pelo teclado.) -->
  <div
    class="grid content-start gap-3"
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
          {@const highlighted = index === 0 && leading}
          <Card
            as="section"
            class={[
              "rounded-lg border bg-(--raised) pt-0",
              highlighted ? "border-(--highlight-line)" : "border-(--encounter-line)",
            ]}
            aria-labelledby={"priority-heading-" + (index + 1)}
          >
            <header
              class={[
                "flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border px-3 py-3",
                highlighted && "rounded-t-lg bg-(--highlight)",
              ]}
            >
              <h4
                class="text-base! leading-normal! font-bold!"
                id={"priority-heading-" + (index + 1)}
              >
                {t("encounter.priority")}
                {index + 1}
              </h4>
              {#if group.length > 1}<span class="text-sm text-muted-foreground"
                  >{group.length} {t("encounter.tiedOptions")}</span
                >{/if}
            </header>
            <div class="divide-y divide-border">
              {#each group as pick (pick.boon.id)}
                <PickCard
                  {model}
                  {pick}
                  {forecast}
                  {showFutureOffer}
                  target={chosenTarget}
                  {highlighted}
                />
              {/each}
            </div>
          </Card>
        {:else}
          <p class="empty">
            {t("encounter.noSuggestions")}
          </p>
        {/each}
      {/if}
    {/if}
  </div>
</Card>
