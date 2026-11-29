<script lang="ts">
  import { t } from "../i18n";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { byId, comparePurgePriority, rankPurges } from "../../planner.ts";
  import { byName, reward, summarize } from "../catalog/display";
  import type { Checklist } from "../checklist.svelte";
  import type { Collectible, Purge } from "../domain";
  import Icon from "./Icon.svelte";
  import RewardSearch from "./RewardSearch.svelte";

  let { model }: { model: Checklist } = $props();
  let ranked = $derived(model.inRoomPane ? rankPurges(model.context) : []);
  let sellable = $derived(new Set(ranked.map(({ boon }) => boon.id)));
  let shown = $derived(
    ranked.filter(({ boon }) => model.purgeOffers.includes(boon.id)),
  );
  let candidates = $derived(shown.length ? shown : ranked);
  let recommendation = $derived(candidates[0]);
  let leaders = $derived(
    recommendation
      ? candidates.filter(
          (item) =>
            recommendation && comparePurgePriority(item, recommendation) === 0,
        )
      : [],
  );
  let suggestions = $derived(
    new Map(leaders.map((item) => [item.boon.id, item])),
  );
  let active = $derived(
    model.progress.run
      .map((id) => byId[id])
      .filter((entry): entry is Collectible => Boolean(entry))
      .sort(byName),
  );
  function impact({ affected, activeDependencies }: Purge) {
    return (
      (affected.length
        ? t("build.purgeImpact", { names: summarize(affected) })
        : t("build.purgeSafe")) +
      (activeDependencies.length
        ? " " + t("build.purgeDependency", { names: summarize(activeDependencies) })
        : "")
    );
  }

  function positionTooltip(button: HTMLElement, id: string) {
    const tooltip = document.getElementById(id);
    if (!tooltip) return;
    const bounds = button.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 24);
    tooltip.style.left =
      Math.min(Math.max(12, bounds.left), window.innerWidth - width - 12) +
      "px";
    tooltip.style.top =
      bounds.bottom + 120 < window.innerHeight
        ? bounds.bottom + 6 + "px"
        : "auto";
    tooltip.style.bottom =
      tooltip.style.top === "auto"
        ? window.innerHeight - bounds.top + 6 + "px"
        : "auto";
  }

  function markPurge(id: string, checked: boolean) {
    model.purgeOffers = checked
      ? [...model.purgeOffers, id]
      : model.purgeOffers.filter((entry) => entry !== id);
  }
</script>

{#snippet sourceIcon(name: string, icon: string, accent: string)}
  <span class="reward-source" style:--god={accent} title={name}>
    <Icon name={icon} class="god-icon" />
  </span>
{/snippet}

<Card
  as="section"
  class="run-panel active-rewards"
  aria-labelledby="build-heading"
>
  <h2 id="build-heading" tabindex="-1">{t("app.activeRewards")}</h2>
  {#if ranked.length}
    <p id="purge-help" class="text-sm text-muted-foreground">
      {t("build.purgeInstructions")}
    </p>
    <p class="sr-only" role="status">
      {leaders.length
        ? t("build.suggestedSales", { names: leaders.map(({ boon }) => boon.name).join(", ") })
        : ""}
    </p>
  {/if}
  <div
    class="mt-2 mb-4 grid grid-cols-1 gap-x-[.6rem] gap-y-[.4rem] @min-[27rem]:grid-cols-2"
    class:show-purge={ranked.length > 0}
  >
    {#if model.hasSigil}
      <div class="active-reward">
        <span
          class="active-call flex items-center gap-2 rounded-lg border border-border bg-secondary px-2.5 py-1.5 text-sm"
        >
          {@render sourceIcon("Hades", "Skull", "var(--coral)")}
          <span>{t("build.hadesAidCall")}</span>
        </span>
      </div>
    {/if}
    {#each active as entry (entry.id)}
      {@const suggestion = suggestions.get(entry.id)}
      {@const sources = entry.type === "hammer" ? [reward("Hammer")] : entry.gods.map(reward)}
      <div class="active-reward" class:purge-suggestion={Boolean(suggestion)}>
        {#if sellable.has(entry.id)}
          <Checkbox
            class="purge-checkbox"
            aria-label={t("build.purgeOffer", { name: entry.name })}
            aria-describedby="purge-help"
            checked={model.purgeOffers.includes(entry.id)}
            onCheckedChange={(checked) => markPurge(entry.id, checked)}
          />
        {/if}
        <Button
          variant="outline"
          class="token"
          type="button"
          data-remove={entry.id}
          aria-label={t("build.removeReward", { name: entry.name })}
          onclick={() => model.toggleActive(entry)}
        >
          <span class="flex min-w-0 items-center gap-2">
            <span class="flex shrink-0 gap-1">
              {#each sources as [name, icon, accent] (icon)}
                {@render sourceIcon(name, icon, accent)}
              {/each}
            </span>
            <span class="min-w-0">{entry.name}</span>
          </span>
          <Icon name="X" class="remove-icon" />
        </Button>
        {#if suggestion}
          {@const message = impact(suggestion)}
          {@const id = "purge-impact-" + entry.id}
          <Button
            variant="outline"
            class="purge-info h-auto"
            type="button"
            aria-label={t("build.saleReason", { name: entry.name })}
            title={message}
            aria-describedby={id}
            popovertarget={id}
            onclick={(event) => positionTooltip(event.currentTarget, id)}
            ><Icon name="Coins" /></Button
          >
          <div class="purge-tooltip" popover="auto" role="tooltip" {id}>
            {message}
          </div>
        {/if}
      </div>
    {:else}
      {#if !model.hasSigil}
        <p class="col-span-full text-muted-foreground">
          {t("build.noRewardsRecordedInThisRun")}
        </p>
      {/if}
    {/each}
  </div>
  <RewardSearch {model} />
</Card>

<style lang="postcss">
  @reference "../../style.css";

  :global(.active-rewards) {
    container-type: inline-size;
  }

  .active-reward {
    display: grid;
    grid-template-columns: 0 minmax(0, 1fr) 0;
  }
  .show-purge .active-reward {
    grid-template-columns: 1.9rem minmax(0, 1fr) 2.25rem;
  }
  .active-reward :global(.token) {
    @apply h-auto px-2.5 py-1.5 whitespace-normal;
  }
  .active-reward :global(.token),
  .active-call {
    grid-column: 2;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .active-reward :global(.token) {
    @apply justify-between text-left;
  }
  .reward-source {
    @apply inline-flex shrink-0;
  }
  .active-reward :global(.remove-icon) {
    color: var(--coral);
  }
  .active-reward :global(.purge-checkbox) {
    grid-column: 1;
    @apply ml-1 size-5 self-center after:-inset-x-1;
  }
  .purge-suggestion :global(.token) {
    @apply rounded-l-lg rounded-r-none;
    border-color: #806344;
  }
  .active-reward :global(.purge-info) {
    grid-column: 3;
    @apply grid place-items-center rounded-l-none rounded-r-lg px-2 py-1;
    border: 1px solid #806344;
    border-left: 0;
    color: var(--gold);
    background: #403029;
  }
  .active-reward :global(.purge-info:hover),
  .active-reward :global(.purge-info:focus-visible) {
    background: #594434;
  }
  .purge-tooltip {
    @apply fixed inset-auto m-0 text-foreground;
    width: min(320px, calc(100vw - 24px));
    padding: 0.6rem 0.75rem;
    border: 1px solid #806344;
    border-radius: 0.55rem;
    background: #352832;
    box-shadow: 0 0.4rem 1rem #130c14b3;
    font-size: 0.86rem;
  }
</style>
