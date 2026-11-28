<script lang="ts">
  import { Card } from "$lib/components/ui/card/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { boons } from "../../data.js";
  import { blockedBySigil, groupPicksByPriority, nameOf, targetChance } from "../../planner.js";
  import { focus, type Checklist } from "../checklist.svelte";
  import type { God, TaskResult } from "../domain";
  import { startPlanning, type PanelResult } from "../planning";
  import { aspectOptions, byName, equipmentName, godIds, percent, reward, rewardIds, weaponIds } from "../progress";
  import ForecastStats from "./ForecastStats.svelte";
  import Icon from "./Icon.svelte";
  import PickCard from "./PickCard.svelte";
  import PlanningStatus from "./PlanningStatus.svelte";

  let { model, enabled, visible }: { model: Checklist; enabled: boolean; visible: boolean } = $props();
  let forecastOpen = $state(false);
  let forecastGod = $state<God | "">("");
  let target = $state("");
  let kind = $state("");
  let bonus = $state("0");
  let encounter = $derived(model.encounter);
  let isHammer = $derived(encounter === "Hammer");
  let nextGod = $derived(forecastOpen && encounter && !isHammer ? forecastGod || undefined : undefined);
  let targetOptions = $derived.by(() => {
    const god = forecastGod;
    return god ? boons.filter(boon => boon.gods.includes(god) && !model.collected.has(boon.id) &&
      !blockedBySigil(boon, model.held)).sort(byName) : [];
  });
  let chosenTarget = $derived(nextGod && targetOptions.some(boon => boon.id === target) ? target : "");
  let result = $state.raw<PanelResult<TaskResult<"encounter">>>({ status: "loading" });
  let ranked = $derived(result.status === "ready" ? result.value.ranked : []);
  let forecast = $derived(result.status === "ready" ? result.value.forecast : undefined);
  let groups = $derived(groupPicksByPriority(ranked));
  let first = $derived(ranked[0]);
  let leading = $derived(first !== undefined && (isHammer
    ? first.fresh || ranked.some(pick => pick.loses.length > first.loses.length)
    : (first.score ?? 0) > 0));
  let list: HTMLDivElement;

  $effect(() => {
    if (!visible || isHammer) {
      forecastOpen = false;
      forecastGod = "";
      target = "";
      kind = "";
      bonus = "0";
    }
  });

  $effect(() => {
    if (target && !targetOptions.some(boon => boon.id === target)) target = "";
  });

  $effect(() => {
    if (!enabled || !encounter || (isHammer && !model.progress.weapon)) return;
    return startPlanning(model.planner, "encounter", {
      ...model.context, god: encounter, forecastGod: nextGod, offered: [...model.offered], target: chosenTarget,
      modifiers: { ...model.modifiers, trial: kind === "trial", rarityBonus: Number(bonus) }
    }, value => { result = value; });
  });

  function clearOffers() {
    model.offered = [];
    void focus("open-offers");
  }
</script>

<Card as="section" class="encounter" aria-labelledby="encounter-heading" hidden={!visible}>
  <header class="room-heading encounter-navigation">
    <Button variant="link" size="sm" type="button" onclick={() => model.backToRoom()}>{model.inShop ? "Voltar às ofertas" : "Voltar às portas"}</Button>
    {#if !model.inShop}
      <fieldset class="encounter-sources">
        <legend>Recompensa do encontro</legend>
        <div class="mt-1 flex flex-wrap gap-1">
          {#each rewardIds as id (id)}
            <label class="choice-button">
              <input
                id={"encounter-source-" + id}
                type="radio"
                name="encounter-source"
                value={id}
                checked={model.selectedReward === id}
                onchange={() => model.enterEncounter(id)}
              />
              {reward(id)[0]}
            </label>
          {/each}
        </div>
      </fieldset>
    {/if}
  </header>
  {#if encounter}
    {@const [name, icon, accent] = reward(encounter)}
    <div class="encounter-heading">
      <div class="encounter-id">
        <span class="god-emblem" aria-hidden="true" style:--god={accent}><Icon name={icon} /></span>
        <div><p class="eyebrow">{model.inShop ? "Recompensa comprada" : "Encontro atual"}</p><h2 id="encounter-heading" tabindex="-1">{name}</h2></div>
      </div>
      <Button variant="outline" type="button" id="open-offers" hidden={isHammer && !model.progress.weapon}
        onclick={() => { model.dialog = { kind: "offers" }; }}>Informar opções da tela</Button>
    </div>
  {/if}
  <div class="hammer-setup" hidden={!isHammer}>
    <label>Arma equipada
      <NativeSelect id="hammer-weapon" value={model.progress.weapon} onchange={event => model.setSetting("weapon", event.currentTarget.value)}>
        <option value="">Selecione a arma</option>
        {#each weaponIds as id (id)}<option value={id}>{equipmentName(id)}</option>{/each}
      </NativeSelect>
    </label>
    <label>Weapon Aspect
      <NativeSelect value={model.progress.aspect} onchange={event => model.setSetting("aspect", event.currentTarget.value)}>
        {#each aspectOptions(model.progress.weapon) as id (id)}<option value={id}>{equipmentName(id)}</option>{/each}
      </NativeSelect>
    </label>
  </div>
  <details class="offer-forecast" bind:open={forecastOpen} hidden={isHammer}>
    <summary>Testar uma divindade específica <span class="text-muted-foreground">(opcional)</span></summary>
    <div class="forecast-controls">
      <label for="forecast-god">Divindade para simular</label>
      <NativeSelect id="forecast-god" bind:value={forecastGod} onchange={() => { list.scrollTop = 0; }}>
        <option value="">Selecione uma divindade</option>
        {#each godIds as god (god)}<option value={god}>{reward(god)[0]}</option>{/each}
      </NativeSelect>
      <Button variant="link" size="sm" type="button" onclick={() => { model.dialog = { kind: "forecast" }; }}>Como é calculado</Button>
    </div>
    <div class="mt-1.5 text-sm" aria-live="polite">
      {#if forecast}
        <span class="text-muted-foreground">Estimativa atual</span> <ForecastStats {forecast} />
        {#if chosenTarget}<br>{nameOf(chosenTarget)} · <strong>{percent.format(targetChance(forecast, chosenTarget))}</strong>{/if}
      {/if}
    </div>
    <div class="forecast-settings" hidden={!forecastGod}>
      <div class="settings">
        <label>Bênção-alvo
          <NativeSelect bind:value={target} onchange={() => { list.scrollTop = 0; }}>
            <option value="">Qualquer inédita</option>
            {#each targetOptions as boon (boon.id)}<option value={boon.id}>{boon.name}</option>{/each}
          </NativeSelect>
        </label>
        <label>Tipo de encontro
          <NativeSelect bind:value={kind} onchange={() => { list.scrollTop = 0; }}>
            <option value="">Encontro normal</option><option value="trial">Trial of the Gods</option>
          </NativeSelect>
        </label>
        <label>Bônus temporários de raridade
          <NativeSelect bind:value={bonus} onchange={() => { list.scrollTop = 0; }}>
            <option value="0">Nenhum</option><option value="10">+10 p.p. · 1 bônus ativo</option>
            <option value="20">+20 p.p. · 2 bônus ativos</option><option value="30">+30 p.p. · 3 bônus ativos</option>
          </NativeSelect>
        </label>
      </div>
      <p class="text-muted-foreground">Conte Yarn of Ariadne, Refreshing Nectar e Favor de Caos já ativo que valham para a próxima oferta. Ajuste o Espelho e o Pacto em Configuração da tentativa.</p>
    </div>
  </details>
  <div class="recommendation-heading">
    <h3 id="rank-heading">Lista de prioridade</h3>
    <Button variant="link" size="sm" type="button" hidden={!model.offered.length} onclick={clearOffers}>Limpar opções</Button>
  </div>
  <p class="mt-1 mb-2 text-sm text-muted-foreground">{isHammer
    ? model.progress.weapon ? "Priorize melhorias faltantes que preservam outras opções para esta tentativa."
      : "Selecione sua arma para consultar as melhorias do martelo."
    : model.offered.length ? "Compare o avanço na coleção, os pré-requisitos e o efeito de cada escolha nos espaços ocupados."
      : "Informe as opções do jogo para restringir a comparação."}
    {#if !isHammer && !nextGod}
      A prioridade já considera como cada escolha afeta futuras ofertas olímpicas.
    {/if}
  </p>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (A lista é rolável pelo teclado.) -->
  <div class="recommendations" role="region" aria-labelledby="rank-heading" tabindex="0" bind:this={list}
    aria-busy={(!isHammer || Boolean(model.progress.weapon)) && result.status === "loading"}>
    {#if !isHammer || model.progress.weapon}
      <PlanningStatus status={result.status} />
      {#if result.status === "ready"}
        {#each groups as group, index}
          <Card as="section" class={["priority-group", { leading: index === 0 && leading }]} aria-labelledby={"priority-heading-" + (index + 1)}>
            <header class="priority-group-heading">
              <h4 id={"priority-heading-" + (index + 1)}>Prioridade {index + 1}</h4>
              {#if group.length > 1}<span class="text-muted-foreground">{group.length} opções empatadas</span>{/if}
            </header>
            <div class="priority-entries">
              {#each group as pick (pick.boon.id)}
                <PickCard {model} {pick} {forecast} target={chosenTarget} highlighted={index === 0 && leading} />
              {/each}
            </div>
          </Card>
        {:else}
          <p class="empty">Nenhuma sugestão com a configuração registrada. Você pode informar as opções que aparecem no jogo.</p>
        {/each}
      {/if}
    {/if}
  </div>
</Card>

<style lang="postcss">
  @reference "../../style.css";

  :global(.encounter) { @apply min-w-0 border border-border; padding: clamp(.65rem, 1.2vw, 1rem); }
  .encounter-heading, .recommendation-heading { @apply flex items-center justify-between gap-4; }
  .encounter-heading { flex-wrap: wrap; gap: .45rem .75rem; padding-bottom: .65rem; margin-bottom: .65rem; border-bottom: 1px solid var(--line); }
  .encounter-id { @apply flex items-center; gap: .85rem; }
  .encounter-id h2 { margin-top: .17rem; }
  .god-emblem { @apply grid place-items-center aspect-square flex-none; width: 2.6rem; color: var(--god); border: 1px solid color-mix(in srgb, var(--god) 38%, transparent); border-radius: .65rem; background: color-mix(in srgb, var(--god) 12%, var(--panel)); font-size: 1.25rem; }
  .offer-forecast { @apply mb-2.5 rounded-lg border border-border px-2.5 py-2; background: #2b222c; }
  .offer-forecast summary { color: var(--coral); cursor: pointer; font-size: .83rem; }
  .offer-forecast[open] summary { margin-bottom: .45rem; }
  .forecast-controls { @apply flex items-center flex-wrap; gap: .25rem .55rem; font-size: .83rem; }
  .forecast-controls > :global([data-slot="native-select-wrapper"]) { flex: 1 1 7.5rem; width: auto; }
  .offer-forecast :global(strong) { color: var(--green); }
  .forecast-settings { margin-top: .45rem; font-size: .83rem; }
  .forecast-settings p { margin-top: .45rem; }
  .recommendations { @apply grid gap-3; align-content: start; }
  .recommendations :global(.priority-group) { background: #2b222c; border: 1px solid #4f3b4b; border-radius: .7rem; }
  .recommendations :global(.priority-group.leading) { border-color: #aa6f70; }
  .priority-group-heading { @apply flex items-baseline flex-wrap; gap: .35rem .7rem; padding: .65rem .85rem; border-bottom: 1px solid var(--line); }
  .recommendations :global(.priority-group.leading .priority-group-heading) { background: #3d2932; border-radius: .65rem .65rem 0 0; }
  .priority-group-heading h4 { font: 650 1rem "Segoe UI", system-ui, sans-serif; }
  .priority-group-heading span { font-size: .85rem; }
  .priority-entries > :global(.pick + .pick) { border-top: 1px solid var(--line); }
  .hammer-setup { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr)); gap: .6rem; margin-bottom: .85rem; }
  .hammer-setup label { font-size: .88rem; }
  .encounter-navigation { border-bottom: 1px solid var(--line); margin-bottom: .65rem; padding-bottom: .65rem; }
  .encounter-sources { @apply w-full min-w-0; }
  .encounter-sources legend { font-size: .85rem; }
</style>
