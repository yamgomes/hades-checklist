<script lang="ts">
  import { Card } from "$lib/components/ui/card/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { boons } from "../../data.js";
  import { groupPicksByPriority, nameOf, targetChance } from "../../planner.js";
  import { focus, type Checklist } from "../checklist.svelte";
  import type { God, Reward, TaskResult } from "../domain";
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
    return god ? boons.filter(boon => boon.gods.includes(god) && !model.collected.has(boon.id)).sort(byName) : [];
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

<Card as="section" class="encounter" id="encounter" aria-labelledby="encounter-heading" hidden={!visible}>
  <header class="room-heading encounter-navigation">
    <Button variant="link" size="sm" id="back-room" type="button" onclick={() => model.backToRoom()}>{model.inShop ? "Voltar às ofertas" : "Voltar às portas"}</Button>
    <label id="encounter-source-control" hidden={model.inShop}>
      Recompensa do encontro
      <NativeSelect id="encounter-source" value={model.selectedReward}
        onchange={event => model.enterEncounter(event.currentTarget.value as Reward)}>
        {#each rewardIds as id (id)}<option value={id}>{reward(id)[0]}</option>{/each}
      </NativeSelect>
    </label>
  </header>
  {#if encounter}
    {@const [name, icon, accent] = reward(encounter)}
    <div class="encounter-heading">
      <div class="encounter-id">
        <span class="god-emblem" id="encounter-icon" aria-hidden="true" style:--god={accent}><Icon name={icon} /></span>
        <div><p class="eyebrow" id="encounter-context">{model.inShop ? "Recompensa comprada" : "Encontro atual"}</p><h2 id="encounter-heading" tabindex="-1">{name}</h2></div>
      </div>
      <Button variant="outline" type="button" id="open-offers" hidden={isHammer && !model.progress.weapon}
        onclick={() => { model.dialog = { kind: "offers" }; }}>Informar opções da tela</Button>
    </div>
  {/if}
  <div class="hammer-setup" id="hammer-setup" hidden={!isHammer}>
    <label>Arma equipada
      <NativeSelect id="hammer-weapon" value={model.progress.weapon} onchange={event => model.setSetting("weapon", event.currentTarget.value)}>
        <option value="">Selecione a arma</option>
        {#each weaponIds as id (id)}<option value={id}>{equipmentName(id)}</option>{/each}
      </NativeSelect>
    </label>
    <label>Weapon Aspect
      <NativeSelect id="hammer-aspect" value={model.progress.aspect} onchange={event => model.setSetting("aspect", event.currentTarget.value)}>
        {#each aspectOptions(model.progress.weapon) as id (id)}<option value={id}>{equipmentName(id)}</option>{/each}
      </NativeSelect>
    </label>
  </div>
  <details class="offer-forecast" id="offer-forecast" bind:open={forecastOpen} hidden={isHammer}>
    <summary>Simular uma oferta futura <span class="text-muted-foreground">(opcional)</span></summary>
    <div class="forecast-controls">
      <label for="forecast-god">Divindade para simular</label>
      <NativeSelect id="forecast-god" bind:value={forecastGod} onchange={() => { list.scrollTop = 0; }}>
        <option value="">Selecione uma divindade</option>
        {#each godIds as god (god)}<option value={god}>{reward(god)[0]}</option>{/each}
      </NativeSelect>
      <Button variant="link" size="sm" type="button" id="forecast-help" onclick={() => { model.dialog = { kind: "forecast" }; }}>Como é calculado</Button>
    </div>
    <div id="forecast-summary" aria-live="polite">
      {#if forecast}
        <span class="text-muted-foreground">Estimativa atual</span> <ForecastStats {forecast} />
        {#if chosenTarget}<br>{nameOf(chosenTarget)} · <strong>{percent.format(targetChance(forecast, chosenTarget))}</strong>{/if}
      {/if}
    </div>
    <div class="forecast-settings" hidden={!forecastGod}>
      <div class="settings">
        <label>Bênção-alvo
          <NativeSelect id="forecast-target" bind:value={target} onchange={() => { list.scrollTop = 0; }}>
            <option value="">Qualquer inédita</option>
            {#each targetOptions as boon (boon.id)}<option value={boon.id}>{boon.name}</option>{/each}
          </NativeSelect>
        </label>
        <label>Tipo de encontro
          <NativeSelect id="forecast-type" bind:value={kind} onchange={() => { list.scrollTop = 0; }}>
            <option value="">Encontro normal</option><option value="trial">Trial of the Gods</option>
          </NativeSelect>
        </label>
        <label>Bônus temporários de raridade
          <NativeSelect id="forecast-bonus" bind:value={bonus} onchange={() => { list.scrollTop = 0; }}>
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
    <Button variant="link" size="sm" type="button" id="clear-offers" hidden={!model.offered.length} onclick={clearOffers}>Limpar opções</Button>
  </div>
  <p class="text-muted-foreground" id="rank-hint">{isHammer
    ? model.progress.weapon ? "Priorize melhorias faltantes que preservam outras opções para esta tentativa."
      : "Selecione sua arma para consultar as melhorias do martelo."
    : model.offered.length ? "Compare o avanço na coleção, os pré-requisitos e o efeito de cada escolha nos espaços ocupados."
      : "Informe as opções do jogo para restringir a comparação."}</p>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (A lista é rolável pelo teclado.) -->
  <div class="recommendations" id="recommendations" role="region" aria-labelledby="rank-heading" tabindex="0" bind:this={list}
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
