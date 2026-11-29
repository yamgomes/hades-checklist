<script lang="ts">
  import { t, formatPercent } from "../i18n";
  import { Button } from "$lib/components/ui/button/index.js";
  import { nameOf, targetChance } from "../../planner.ts";
  import { slotName } from "../catalog/display";
  import type { Checklist } from "../checklist.svelte";
  import type { Forecast, Pick } from "../domain";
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
  let blocked = $derived([...loses, ...blockedPaths]);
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
        [...before.targets, ...after.targets].map(({ boon }) => [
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

<article class="pick">
  <div class="grid min-w-0 gap-[.3rem]">
    <div class="pick-top">
      <h5>
        <Button
          variant="link"
          size="sm"
          class="title-button"
          type="button"
          onclick={() => {
            model.dialog = { kind: "detail", entry: boon };
          }}>{boon.name}</Button
        >
      </h5>
      <Badge type={boon.type} />
      <span
        class={["text-[.86rem]", fresh ? "text-gold" : "text-muted-foreground"]}
        >{fresh
          ? t("pickCard.missingFromCollection")
          : inRun
            ? t("pickCard.alreadyInThisRun")
            : t("pickCard.alreadyCollected")}</span
      >
    </div>
    {#if replaces}<p class="text-[.86rem] text-gold">
        <Icon name="Repeat2" /> {t("pickCard.replacesBoon", { name: replaces.name, slot: slotName(boon.slot ?? "") })}
      </p>
    {:else if needsSwap.length}<p class="text-[.86rem] text-gold">
        <strong class="mr-[.18rem]">{t("pickCard.occupies")} {slotName(boon.slot ?? "")}</strong>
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
        <Reason label={t("pickCard.mayRequireSwappingToPursue")} entries={needsSwap} />
      </ul>
    {:else if !fresh}<p class="text-[.86rem] text-muted-foreground">
        {t("pickCard.theActiveRewardsDoNotAdvance")}
      </p>{/if}
    {#if showFutureOffer && futureOffer}
      <p class="pick-forecast">
        {t("pickCard.averagePerOlympianOfferAfterChoosing")}
        <strong>{formatPercent(futureOffer.chance)}</strong> {t("pickCard.chanceOfAMissingBoon")}
        {#if futureOffer.specialChance}
          · <strong>{formatPercent(futureOffer.specialChance)}</strong> {t("pickCard.chanceOfAMissingLegendaryOr")}
        {/if}
      </p>
    {:else if forecast && nextOffer}
      <div class="pick-forecast">
        <p>
          <span class="text-muted-foreground">{t("pickCard.ifYouPickThis")}</span>
          <ForecastStats
            forecast={nextOffer}
            showCore={forecast.coreChance > 0 || nextOffer.coreChance > 0}
          />
        </p>
        {#if target}<p>
            {nameOf(target)} · {formatPercent(targetChance(forecast, target))}
            <Icon name="ArrowRight" />
            <strong>{formatPercent(targetChance(nextOffer, target))}</strong>
          </p>{/if}
        {#if changed.length}
          <details>
            <summary class="cursor-pointer text-primary"
              >{t("pickCard.chancesByCoreBoon")}</summary
            >
            <ul class="mt-1 list-disc pl-[1.15rem]">
              {#each changed as entry (entry.id)}
                <li class="mb-[.2rem]">
                  {entry.name} · {formatPercent(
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

<style>
  .pick-forecast {
    font-size: 0.83rem;
  }
  .pick-forecast :global(strong) {
    color: var(--green);
  }
  .pick-forecast {
    padding-top: 0.35rem;
    border-top: 1px solid var(--line);
  }
  .pick {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    gap: 0.75rem;
    padding: 0.75rem 0.85rem;
  }
  .pick-top {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.55rem;
    align-items: center;
  }
  .pick-top h5 {
    margin: 0;
    font: 500 1.25rem var(--serif);
  }
  .pick-top :global(.title-button) {
    color: var(--text);
    font: inherit;
    text-align: left;
  }

  @media (max-width: 460px) {
    .pick {
      grid-template-columns: 1fr;
      gap: 0.45rem;
    }
    .pick :global(.pick-button) {
      justify-self: start;
    }
  }
</style>
