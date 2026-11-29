<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { targetChance } from "../../planner.ts";
  import { entryName, localizedNameOf, slotName } from "../catalog/display";
  import type { Checklist } from "../checklist.svelte";
  import type { Forecast, Pick } from "../domain";
  import { formatPercent, t } from "../i18n";
  import Badge from "./Badge.svelte";
  import ForecastStats from "./ForecastStats.svelte";
  import Icon from "./Icon.svelte";
  import Reason from "./Reason.svelte";

  let {
    model,
    pick,
    forecast,
    showFutureOffer,
    target,
    highlighted,
  }: {
    model: Checklist;
    pick: Pick;
    forecast?: Forecast;
    showFutureOffer: boolean;
    target: string;
    highlighted: boolean;
  } = $props();
  let {
    boon,
    fresh,
    unlocks = [],
    advances = [],
    loses,
    delays = [],
    blockedPaths = [],
    replaces,
    needsSwap = [],
    nextOffer,
    futureOffer,
  } = $derived(pick);
  let inRun = $derived(model.progress.run.includes(boon.id));
  let blocked = $derived([
    ...loses,
    ...blockedPaths,
  ]);
  let approaching = $derived(
    advances.filter((entry) => !needsSwap.includes(entry)),
  );
  let blockerLabel = $derived(
    t("pickCard.blocksRewards", { kind: boon.type, count: blocked.length }),
  );
  let changed = $derived(
    forecast && nextOffer ? changedCore(forecast, nextOffer, target) : [],
  );

  function changedCore(before: Forecast, after: Forecast, target: string) {
    return [
      ...new Map(
        [
          ...before.targets,
          ...after.targets,
        ].map(({ boon }) => [
          boon.id,
          boon,
        ]),
      ).values(),
    ].filter(
      (entry) =>
        entry.slot &&
        entry.id !== target &&
        formatPercent(targetChance(before, entry.id)) !==
          formatPercent(targetChance(after, entry.id)),
    );
  }
</script>

<article
  class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 px-3 py-3 [@media(max-width:460px)]:grid-cols-1 [@media(max-width:460px)]:gap-2"
>
  <div class="grid min-w-0 gap-1">
    <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
      <h5 class="m-0 font-heading text-xl leading-normal font-medium">
        <Button
          variant="link"
          size="sm"
          class="text-left [font:inherit] text-foreground"
          type="button"
          onclick={() => {
            model.dialog = { kind: "detail", entry: boon };
          }}>{entryName(boon)}</Button
        >
      </h5>
      <Badge type={boon.type} />
      <span class={["text-sm", fresh ? "text-gold" : "text-muted-foreground"]}
        >{fresh
          ? t("pickCard.missingFromCollection")
          : inRun
            ? t("pickCard.alreadyInThisRun")
            : t("pickCard.alreadyCollected")}</span
      >
    </div>
    {#if replaces}<p class="text-sm text-gold">
        <Icon name="Repeat2" />
        {t("pickCard.replacesBoon", {
          name: entryName(replaces),
          slot: slotName(boon.slot ?? ""),
        })}
      </p>
    {:else if needsSwap.length}<p class="text-sm text-gold">
        <strong class="mr-0.5"
          >{t("pickCard.occupies")} {slotName(boon.slot ?? "")}</strong
        >
      </p>{/if}
    {#if unlocks.length || approaching.length || blocked.length || delays.length || needsSwap.length}
      <ul class="reasons">
        <Reason label={t("keepsakes.unlocks")} entries={unlocks} />
        <Reason label={t("keepsakes.bringsCloser")} entries={approaching} />
        <Reason label={blockerLabel} entries={blocked} />
        <Reason
          label={t("pickCard.delaysBoons", { count: delays.length })}
          entries={delays}
        />
        <Reason
          label={t("pickCard.mayRequireSwappingToPursue")}
          entries={needsSwap}
        />
      </ul>
    {:else if !fresh}<p class="text-sm text-muted-foreground">
        {t("pickCard.theActiveRewardsDoNotAdvance")}
      </p>{/if}
    {#if showFutureOffer && futureOffer}
      <p class="border-t border-border pt-1 text-sm [&_strong]:text-(--green)">
        {t("pickCard.averagePerOlympianOfferAfterChoosing")}
        <strong>{formatPercent(futureOffer.chance)}</strong>
        {t("pickCard.chanceOfAMissingBoon")}
        {#if futureOffer.specialChance}
          - <strong>{formatPercent(futureOffer.specialChance)}</strong>
          {t("pickCard.chanceOfAMissingLegendaryOr")}
        {/if}
      </p>
    {:else if forecast && nextOffer}
      <div
        class="border-t border-border pt-1 text-sm [&_strong]:text-(--green)"
      >
        <p>
          <span class="text-muted-foreground"
            >{t("pickCard.ifYouPickThis")}</span
          >
          <ForecastStats
            forecast={nextOffer}
            showCore={forecast.coreChance > 0 || nextOffer.coreChance > 0}
          />
        </p>
        {#if target}<p>
            {localizedNameOf(target)} - {formatPercent(
              targetChance(forecast, target),
            )}
            <Icon name="ArrowRight" />
            <strong>{formatPercent(targetChance(nextOffer, target))}</strong>
          </p>{/if}
        {#if changed.length}
          <details>
            <summary class="cursor-pointer text-primary"
              >{t("pickCard.chancesByCoreBoon")}</summary
            >
            <ul class="mt-1 list-disc pl-5">
              {#each changed as entry (entry.id)}
                <li class="mb-1">
                  {entryName(entry)} - {formatPercent(
                    targetChance(forecast, entry.id),
                  )}
                  <Icon name="ArrowRight" />
                  <strong
                    >{formatPercent(targetChance(nextOffer, entry.id))}</strong
                  >
                </li>
              {/each}
            </ul>
          </details>
        {/if}
      </div>
    {/if}
  </div>
  <Button
    variant={highlighted ? "default" : "outline"}
    class="self-center"
    type="button"
    data-pick={boon.id}
    onclick={() => model.pick(boon)}
    >{inRun ? t("pickCard.confirmChoice") : t("pickCard.iPickedThis")}</Button
  >
</article>
