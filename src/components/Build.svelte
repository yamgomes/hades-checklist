<script lang="ts">
  import { Card } from "$lib/components/ui/card/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { boons, hammerUpgrades, sigilOfTheDead } from "../../data.js";
  import { blockedBySigil, byId, comparePurgePriority, rankPurges } from "../../planner.js";
  import type { Checklist } from "../checklist.svelte";
  import type { Collectible, Purge } from "../domain";
  import { byName, godNames, matches, summarize } from "../progress";
  import Badge from "./Badge.svelte";
  import Icon from "./Icon.svelte";

  let { model }: { model: Checklist } = $props();
  let ranked = $derived(model.inRoomPane ? rankPurges(model.context) : []);
  let sellable = $derived(new Set(ranked.map(({ boon }) => boon.id)));
  let shown = $derived(ranked.filter(({ boon }) => model.purgeOffers.includes(boon.id)));
  let candidates = $derived(shown.length ? shown : ranked);
  let recommendation = $derived(candidates[0]);
  let leaders = $derived(recommendation ? candidates.filter(item => recommendation && comparePurgePriority(item, recommendation) === 0) : []);
  let suggestions = $derived(new Map(leaders.map(item => [item.boon.id, item])));
  let active = $derived(model.progress.run.map(id => byId[id]).filter((entry): entry is Collectible => Boolean(entry)).sort(byName));
  let entries = $derived([...boons, ...hammerUpgrades.filter(entry => entry.weapon === model.progress.weapon)]);
  let results = $derived(model.runSearch.trim()
    ? entries.filter(entry => !model.progress.run.includes(entry.id) && !blockedBySigil(entry, model.held) &&
      matches(entry, model.runSearch)).slice(0, 12) : []);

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
</script>

<Card as="section" class="run-panel" aria-labelledby="build-heading">
  <h2 id="build-heading" tabindex="-1">Recompensas ativas</h2>
  {#if ranked.length}
    <p id="purge-help" class="text-sm text-muted-foreground">
      Marque as bênçãos oferecidas na Pool of Purging para receber sugestões de venda entre elas. O ícone de moedas indica a sugestão.
    </p>
    <p class="sr-only" role="status">
      {leaders.length ? "Sugestão de venda: " + leaders.map(({ boon }) => boon.name).join(", ") : ""}
    </p>
  {/if}
  <div class="active-list">
    {#if model.hasSigil}
      <span class="rounded-lg border border-border bg-secondary px-2.5 py-1.5 text-sm">Hades’ Aid · Chamado</span>
    {/if}
    {#each active as entry (entry.id)}
      {@const suggestion = suggestions.get(entry.id)}
      <div class="active-reward" class:purge-suggestion={Boolean(suggestion)}>
        {#if sellable.has(entry.id)}
          <Checkbox
            class="purge-checkbox"
            aria-label={entry.name + " oferecida na Pool of Purging"}
            aria-describedby="purge-help"
            checked={model.purgeOffers.includes(entry.id)}
            onCheckedChange={checked => markPurge(entry.id, checked)}
          />
        {/if}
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
      {#if !model.hasSigil}
        <p class="text-muted-foreground">Nenhuma recompensa registrada nesta tentativa.</p>
      {/if}
    {/each}
  </div>
  <label class="text-sm" for="run-search">Adicionar bênção ou melhoria do martelo</label>
  <Input type="search" id="run-search" class="mt-1" placeholder="Buscar pelo nome" bind:value={model.runSearch} />
  <div class="option-list run-results">
    {#each results as entry (entry.id)}
      <Button variant="outline" class="option token" type="button" data-run-toggle={entry.id} onclick={() => model.toggleActive(entry)}>
        <span>{entry.name}<small>{godNames(entry)}</small></span><Badge type={entry.type} />
      </Button>
    {:else}
      {#if model.runSearch.trim()}<p class="empty">Nenhuma recompensa disponível com esse nome.</p>{/if}
    {/each}
  </div>
</Card>
<style lang="postcss">
  @reference "../../style.css";

  .run-results :global(button.option) { @apply mb-1 flex items-center justify-between; }
  .active-list { @apply flex flex-wrap; gap: .4rem; margin: .5rem 0 1rem; }
  .active-reward :global(.token), .run-results :global(.token) { @apply h-auto px-2.5 py-1.5 whitespace-normal; }
  .active-reward :global(.token .icon) { color: var(--coral); margin-left: .2rem; }
  :global(.token) small { @apply block text-muted-foreground font-normal; margin-top: .1rem; font-size: .8rem; }
  .active-reward { @apply inline-flex max-w-full items-stretch; }
  .active-reward :global(.purge-checkbox) { @apply mr-2 ml-1 size-5 self-center after:-inset-x-1; }
  .active-reward :global(.token) { @apply min-w-0 shrink; }
  .purge-suggestion :global(.token) { @apply rounded-l-lg rounded-r-none text-left; border-color: #806344; }
  .active-reward :global(.purge-info) { @apply grid min-w-9 flex-none place-items-center rounded-l-none rounded-r-lg px-2 py-1; border: 1px solid #806344; border-left: 0; color: var(--gold); background: #403029; }
  .active-reward :global(.purge-info:hover), .active-reward :global(.purge-info:focus-visible) { background: #594434; }
  .purge-tooltip { @apply fixed inset-auto m-0 text-foreground; width: min(320px, calc(100vw - 24px)); padding: .6rem .75rem; border: 1px solid #806344; border-radius: .55rem; background: #352832; box-shadow: 0 .4rem 1rem #130c14b3; font-size: .86rem; }
</style>
