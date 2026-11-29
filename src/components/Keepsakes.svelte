<script lang="ts">
  import { t } from "../i18n";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { compareSigil } from "../../planner.ts";
  import { equipmentName, reward, summarize } from "../catalog/display";
  import {
    keepsakeGods,
    sigilOfTheDead,
  } from "../catalog/index.ts";
  import { trackedKeepsakes } from "../catalog/options";
  import { focus, type Checklist } from "../checklist.svelte";
  import type { RankedKeepsake } from "../domain";
  import { runPanes } from "../navigation";
  import { startPlanning, type PanelResult } from "../planning";
  import PlanningStatus from "./PlanningStatus.svelte";
  import Reason from "./Reason.svelte";

  let { model }: { model: Checklist } = $props();
  const keepsakes = Object.keys(trackedKeepsakes);
  let current = $derived(model.progress.keepsake);
  let spent = $derived(new Set(model.progress.spentKeepsakes));
  let sigil = $derived(
    model.inRun &&
      model.pane === runPanes.regionBreak.id &&
      !model.hasSigil &&
      !model.sigilUnavailable
      ? compareSigil({ ...model.context, current })
      : undefined,
  );
  let historyOpen = $state(false);
  let result = $state.raw<PanelResult<RankedKeepsake[]>>({ status: "loading" });

  $effect(() => {
    if (!model.inRun || model.pane !== runPanes.regionBreak.id) return;
    return startPlanning(
      model.planner,
      "keepsakes",
      { ...model.context, current, spent },
      (value) => {
        result = value;
      },
    );
  });

  function useGuarantee() {
    model.markKeepsake(current, true);
    historyOpen = true;
    void focus("spent-" + current);
  }
</script>

<Card
  as="section"
  class="run-panel keepsake-panel"
  aria-labelledby="keepsake-heading"
>
  <h2 id="keepsake-heading">{t("keepsakes.swapKeepsake")}</h2>
  <p class="text-gold" id="keepsake-current" tabindex="-1">
    {t("keepsakes.equippedInTheApp")} {equipmentName(current)}{keepsakeGods[
      current
    ] && spent.has(current)
      ? " " + t("keepsakes.guaranteeAlreadyUsed")
      : ""}
  </p>
  <Button
    variant="link"
    size="sm"
    type="button"
    hidden={!keepsakeGods[current] || spent.has(current)}
    onclick={useGuarantee}>{t("keepsakes.markGuaranteeAsUsed")}</Button
  >
  <h3 class="mt-[.85rem] text-[.95rem]">{t("keepsakes.suggestedSwaps")}</h3>
  <div class="keepsake-swaps" aria-busy={result.status === "loading"}>
    <PlanningStatus status={result.status} />
    {#if result.status === "ready"}
      {#each result.value.slice(0, 3) as { keepsake, god, best }, index (keepsake)}
        {#if best}
          <Card as="article" class={["keepsake-swap", { best: index === 0 }]}>
            <h4>
              {equipmentName(keepsake)}
              <span class="text-muted-foreground">· {reward(god)[0]}</span>
            </h4>
            <p class="text-muted-foreground">
              {t("keepsakes.equipToAttract")} {reward(god)[0]} {t("keepsakes.andLookFor")}
              <strong>{best.boon.name}</strong>.
            </p>
            <ul class="reasons empty:hidden!">
              <Reason label={t("keepsakes.unlocks")} entries={best.unlocks} /><Reason
                label={t("keepsakes.bringsCloser")}
                entries={best.advances}
              />
            </ul>
            <Button
              variant="outline"
              size="sm"
              class="mt-1.5"
              onclick={() => model.swapKeepsake(keepsake)}
              >{t("keepsakes.equipped")} {equipmentName(keepsake)}</Button
            >
          </Card>
        {/if}
      {:else}
        <p class="text-muted-foreground">
          {t("keepsakes.noHelpfulSwap")}
        </p>
      {/each}
    {/if}
  </div>
  <section class="mt-3 space-y-1 text-sm" aria-labelledby="sigil-heading">
    <h3 id="sigil-heading">Hades’ Aid</h3>
    <p class="text-muted-foreground">
      {t("keepsakes.sigilRules")}
    </p>
    {#if !model.hasSigil}
      {#if model.sigilUnavailable}
        <p class="text-muted-foreground">{model.sigilUnavailable}</p>
      {:else if sigil}
        {#if sigil.unlocks.length}<p>
            {t("keepsakes.nowEligible")} {summarize(sigil.unlocks)}.
          </p>{/if}
        {#if sigil.blocked.length}<p>
            {t("keepsakes.unavailableWithThisSetup")} {summarize(sigil.blocked)}.
          </p>{/if}
      {/if}
      <Button
        variant="outline"
        size="sm"
        disabled={Boolean(model.sigilUnavailable)}
        onclick={() => model.swapKeepsake(sigilOfTheDead)}
      >
        {t("keepsakes.equippedSigilOfTheDead")}
      </Button>
    {/if}
  </section>
  <details class="keepsake-help">
    <summary>{t("keepsakes.swapRules")}</summary>
    <p class="text-muted-foreground">
      {t("keepsakes.unlock")} <b>Keepsake Collection, Regional</b> {t("keepsakes.displayInstructions")}
    </p>
  </details>
  <details class="keepsake-help" bind:open={historyOpen}>
    <summary>{t("keepsakes.usedGuaranteesOrRemovedKeepsakes")}</summary>
    <p class="my-1 text-sm text-muted-foreground">
      {t("keepsakes.markGuaranteeInstructions")}
    </p>
    <div class="mt-[.55rem] grid gap-[.4rem] text-[.86rem]">
      {#each keepsakes as id (id)}
        <label class="check-control" for={"spent-" + id}
          ><Checkbox
            id={"spent-" + id}
            checked={spent.has(id)}
            onCheckedChange={(checked) => model.markKeepsake(id, checked)}
          />
          {equipmentName(id)}</label
        >
      {/each}
    </div>
  </details>
</Card>

<style lang="postcss">
  @reference "../../style.css";

  .keepsake-swaps {
    @apply mt-2.5 grid gap-2;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  }
  :global(.keepsake-panel) > p {
    font-size: 0.88rem;
    margin-top: 0.55rem;
  }
  .keepsake-swaps :global(.keepsake-swap) {
    @apply rounded-lg border border-border bg-secondary p-2.5;
  }
  .keepsake-swaps :global(.keepsake-swap.best) {
    border-color: #aa6f70;
  }
  :global(.keepsake-swap) h4 {
    font-size: 1rem;
  }
  :global(.keepsake-swap) p {
    @apply my-1 text-sm;
  }
  .keepsake-help {
    @apply mt-3;
  }
  .keepsake-help summary {
    @apply text-sm font-semibold;
    font-family: inherit;
  }
</style>
