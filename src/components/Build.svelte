<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { byId, comparePurgePriority, rankPurges } from "../../planner.ts";
  import { byName, entryName, reward, summarize } from "../catalog/display";
  import type { Checklist } from "../checklist.svelte";
  import type { Collectible, Purge } from "../domain";
  import { t } from "../i18n";
  import Icon from "./Icon.svelte";
  import RewardSearch from "./RewardSearch.svelte";

  let { model }: { model: Checklist } = $props();
  let ranked = $derived(model.inRoomPane ? rankPurges(model.context) : []);
  let rewardColumns = $derived(
    ranked.length > 0
      ? "grid-cols-[1.9rem_minmax(0,1fr)_2.25rem]"
      : "grid-cols-[0_minmax(0,1fr)_0]",
  );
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
    new Map(
      leaders.map((item) => [
        item.boon.id,
        item,
      ]),
    ),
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
        ? " " +
          t("build.purgeDependency", { names: summarize(activeDependencies) })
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
      ? [
          ...model.purgeOffers,
          id,
        ]
      : model.purgeOffers.filter((entry) => entry !== id);
  }
</script>

{#snippet sourceIcon(name: string, icon: string, accent: string)}
  <span class="inline-flex shrink-0" style:--god={accent} title={name}>
    <Icon name={icon} class="god-icon" />
  </span>
{/snippet}

<Card as="section" class="run-panel @container" aria-labelledby="build-heading">
  <h2 id="build-heading" tabindex="-1">{t("app.activeRewards")}</h2>
  {#if ranked.length}
    <p id="purge-help" class="text-sm text-muted-foreground">
      {t("build.purgeInstructions")}
    </p>
    <p class="sr-only" role="status">
      {leaders.length
        ? t("build.suggestedSales", {
            names: leaders.map(({ boon }) => entryName(boon)).join(", "),
          })
        : ""}
    </p>
  {/if}
  <div
    class="mt-2 mb-4 grid grid-cols-1 gap-x-2 gap-y-2 @min-[27rem]:grid-cols-2"
  >
    {#if model.hasSigil}
      <div class={["grid", rewardColumns]}>
        <span
          class="col-start-2 flex min-w-0 [overflow-wrap:anywhere] items-center gap-2 rounded-lg border border-border bg-secondary px-2.5 py-1.5 text-sm"
        >
          {@render sourceIcon("Hades", "Skull", "var(--coral)")}
          <span>{t("build.hadesAidCall")}</span>
        </span>
      </div>
    {/if}
    {#each active as entry (entry.id)}
      {@const suggestion = suggestions.get(entry.id)}
      {@const sources =
        entry.type === "hammer" ? [reward("Hammer")] : entry.gods.map(reward)}
      <div class={["grid", rewardColumns]}>
        {#if sellable.has(entry.id)}
          <Checkbox
            class="col-start-1 ml-1 size-5 self-center after:-inset-x-1"
            aria-label={t("build.purgeOffer", { name: entryName(entry) })}
            aria-describedby="purge-help"
            checked={model.purgeOffers.includes(entry.id)}
            onCheckedChange={(checked) => markPurge(entry.id, checked)}
          />
        {/if}
        <Button
          variant="outline"
          class={[
            "col-start-2 h-auto min-w-0 justify-between px-2.5 py-1.5 text-left whitespace-normal [overflow-wrap:anywhere]",
            suggestion && "rounded-l-lg rounded-r-none border-(--hammer-line)!",
          ]}
          type="button"
          data-remove={entry.id}
          aria-label={t("build.removeReward", { name: entryName(entry) })}
          onclick={() => model.toggleActive(entry)}
        >
          <span class="flex min-w-0 items-center gap-2">
            <span class="flex shrink-0 gap-1">
              {#each sources as [name, icon, accent] (icon)}
                {@render sourceIcon(name, icon, accent)}
              {/each}
            </span>
            <span class="min-w-0">{entryName(entry)}</span>
          </span>
          <Icon name="X" class="text-primary" />
        </Button>
        {#if suggestion}
          {@const message = impact(suggestion)}
          {@const id = "purge-impact-" + entry.id}
          <Button
            variant="outline"
            class="col-start-3 grid h-auto place-items-center rounded-l-none rounded-r-lg border border-l-0 border-(--hammer-line)! bg-(--hammer)! px-2 py-1 text-gold [&:hover]:bg-(--hammer-hover)! focus-visible:bg-(--hammer-hover)!"
            type="button"
            aria-label={t("build.saleReason", { name: entryName(entry) })}
            title={message}
            aria-describedby={id}
            popovertarget={id}
            onclick={(event) => positionTooltip(event.currentTarget, id)}
            ><Icon name="Coins" /></Button
          >
          <div
            class="fixed inset-auto m-0 w-[min(320px,calc(100vw-24px))] rounded-lg border border-(--hammer-line) bg-(--suggestion) px-3 py-2 text-sm text-foreground shadow-[0_.4rem_1rem_#130c14b3]"
            popover="auto"
            role="tooltip"
            {id}
          >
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
