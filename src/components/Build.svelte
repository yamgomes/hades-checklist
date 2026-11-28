<script lang="ts">
  import { Card } from "$lib/components/ui/card/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { boons, hammerUpgrades } from "../../data.js";
  import { byId, comparePurgePriority, rankPurges } from "../../planner.js";
  import type { Checklist } from "../checklist.svelte";
  import type { Collectible, Purge, Setting } from "../domain";
  import { aspectOptions, byName, equipmentName, godNames, matches, settings, summarize } from "../progress";
  import Badge from "./Badge.svelte";
  import Icon from "./Icon.svelte";

  let { model }: { model: Checklist } = $props();
  let ranked = $derived(model.inRoomPane ? rankPurges(model.context) : []);
  let shown = $derived(ranked.filter(({ boon }) => model.purgeOffers.includes(boon.id)));
  let candidates = $derived(shown.length ? shown : ranked);
  let recommendation = $derived(candidates[0]);
  let leaders = $derived(recommendation ? candidates.filter(item => recommendation && comparePurgePriority(item, recommendation) === 0) : []);
  let suggestions = $derived(new Map(leaders.map(item => [item.boon.id, item])));
  let active = $derived(model.progress.run.map(id => byId[id]).filter((entry): entry is Collectible => Boolean(entry)).sort(byName));
  let entries = $derived([...boons, ...hammerUpgrades.filter(entry => entry.weapon === model.progress.weapon)]);
  let results = $derived(model.runSearch.trim()
    ? entries.filter(entry => !model.progress.run.includes(entry.id) && matches(entry, model.runSearch)).slice(0, 12) : []);

  $effect(() => {
    if (model.inRoomPane && !recommendation) model.purgeOpen = false;
  });

  function impact({ affected, activeDependencies }: Purge) {
    return (affected.length ? "Dificulta conseguir " + summarize(affected) + "."
      : "Preserva os pré-requisitos das bênçãos que faltam na checklist.") +
      (activeDependencies.length ? " É pré-requisito de " + summarize(activeDependencies) + " na tentativa." : "");
  }

  function positionTooltip(button: HTMLElement, id: string) {
    const tooltip = document.getElementById(id);
    if (!tooltip) return;
    const bounds = button.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 24);
    tooltip.style.left = Math.min(Math.max(12, bounds.left), window.innerWidth - width - 12) + "px";
    tooltip.style.top = bounds.bottom + 120 < window.innerHeight ? (bounds.bottom + 6) + "px" : "auto";
    tooltip.style.bottom = tooltip.style.top === "auto" ? (window.innerHeight - bounds.top + 6) + "px" : "auto";
  }

  function markPurge(id: string, checked: boolean) {
    model.purgeOffers = checked ? [...model.purgeOffers, id] : model.purgeOffers.filter(entry => entry !== id);
  }

  function optionLabel(key: Setting, option: string) {
    if (key === "godsLegacy" || key === "darkForesight" || key === "approvalProcess") return option === "0" ? "0 · Inativo" : option;
    if (key === "weapon" && !option) return "Selecione a arma";
    return equipmentName(option);
  }
</script>

<Card as="section" class="run-panel" aria-labelledby="build-heading">
  <h2 id="build-heading" tabindex="-1">Recompensas ativas</h2>
  <div class="active-list" id="active-list">
    {#each active as entry (entry.id)}
      {@const suggestion = suggestions.get(entry.id)}
      <div class="active-reward" class:purge-suggestion={Boolean(suggestion)}>
        <Button variant="outline" class="token" type="button" data-remove={entry.id} aria-label={"Retirar " + entry.name + " da tentativa"}
          onclick={() => model.toggleActive(entry)}>{entry.name} <Icon name="X" /></Button>
        {#if suggestion}
          {@const message = impact(suggestion)}
          {@const id = "purge-impact-" + entry.id}
          <Button variant="outline" class="purge-info h-auto" type="button" aria-label={"Justificativa de venda para " + entry.name}
            title={message} aria-describedby={id} popovertarget={id}
            onclick={event => positionTooltip(event.currentTarget, id)}><Icon name="Coins" /></Button>
          <div class="purge-tooltip" popover="auto" role="tooltip" {id}>{message}</div>
        {/if}
      </div>
    {:else}
      <p class="text-muted-foreground">Nenhuma recompensa registrada nesta tentativa.</p>
    {/each}
  </div>
  <div class="purge-panel" id="purge-panel" hidden={!recommendation}>
    <h3>Pool of Purging <small>Underworld Customs</small></h3>
    <p class="text-muted-foreground" id="purge-reason" role="status">{recommendation
      ? (leaders.length > 1 ? leaders.length + " sugestões empatadas" : "Venda sugerida") +
        (shown.length ? " · entre as opções marcadas" : " · se disponível na Pool") : ""}</p>
    <details id="purge-options" bind:open={model.purgeOpen}>
      <summary>Informar opções da Pool</summary>
      <div class="purge-options-list" id="purge-options-list" role="group" aria-label="Bênçãos oferecidas pela Pool of Purging">
        {#each ranked.map(item => item.boon).sort(byName) as boon (boon.id)}
          <label for={"purge-" + boon.id}><Checkbox id={"purge-" + boon.id} checked={model.purgeOffers.includes(boon.id)}
            onCheckedChange={checked => markPurge(boon.id, checked)} />{boon.name}</label>
        {/each}
      </div>
    </details>
  </div>
  <label class="add-label" for="run-search">Adicionar bênção ou melhoria do martelo</label>
  <Input type="search" id="run-search" placeholder="Buscar pelo nome" bind:value={model.runSearch} />
  <div class="option-list" id="run-results">
    {#each results as entry (entry.id)}
      <Button variant="outline" class="option token" type="button" data-run-toggle={entry.id} onclick={() => model.toggleActive(entry)}>
        <span>{entry.name}<small>{godNames(entry)}</small></span><Badge type={entry.type} />
      </Button>
    {:else}
      {#if model.runSearch.trim()}<p class="empty">Nenhuma recompensa disponível com esse nome.</p>{/if}
    {/each}
  </div>
</Card>
<details class="run-panel" id="run-setup" bind:open={model.settingsOpen}>
  <summary>Configuração da tentativa</summary>
  <div id="run-settings">
    {#each settings as group (group.heading)}
      <div class="setting-group">
        <h3>{group.heading}</h3>
        <p class="setting-place">{group.place}</p>
        {#if group.instructions}<p class="setting-help">{group.instructions}</p>{/if}
        <div class="settings">
          {#each group.fields as { key, label, options, help } (key)}
            <div>
              <label for={"setting-" + key}>{label}</label>
              <NativeSelect id={"setting-" + key} value={model.progress[key]} aria-describedby={"setting-help-" + key}
                onchange={event => model.setSetting(key, event.currentTarget.value)}>
                {#each key === "aspect" ? aspectOptions(model.progress.weapon) : options as option (option)}
                  <option value={option}>{optionLabel(key, option)}</option>
                {/each}
              </NativeSelect>
              <p class="setting-help" id={"setting-help-" + key}>{help}</p>
            </div>
          {/each}
        </div>
      </div>
    {/each}
  </div>
</details>
