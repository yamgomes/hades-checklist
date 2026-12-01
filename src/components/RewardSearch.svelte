<script lang="ts">
  import * as Command from "$lib/components/ui/command/index.js";
  import { blockedBySigil } from "../../planner.ts";
  import { entryName, godNames, matches } from "../catalog/display";
  import { boons, hammerUpgrades } from "../catalog/index.ts";
  import type { Checklist } from "../checklist.svelte";
  import { t } from "../i18n";
  import Badge from "./Badge.svelte";

  let { model }: { model: Checklist } = $props();
  let label = $derived(t("rewardSearch.addABoonOrHammerUpgrade"));
  let entries = $derived([
    ...boons,
    ...hammerUpgrades.filter((entry) => entry.weapon === model.progress.weapon),
  ]);
  let results = $derived(
    model.runSearch.trim()
      ? entries
          .filter(
            (entry) =>
              (model.progress.run.includes(entry.id) ||
                !blockedBySigil(entry, model.held)) &&
              matches(entry, model.runSearch),
          )
          .slice(0, 12)
      : [],
  );
</script>

<label for="run-search" class="text-sm">{label}</label>
<Command.Root
  {label}
  shouldFilter={false}
  class="mt-1 size-auto w-full bg-transparent p-0.5"
>
  <Command.Input
    id="run-search"
    placeholder={t("offers.searchByName")}
    bind:value={model.runSearch}
  />
  <Command.List
    aria-label={t("rewardSearch.results")}
    class="max-h-60"
  >
    <Command.Viewport>
      {#each results as entry (entry.id)}
        {@const active = model.progress.run.includes(entry.id)}
        <Command.Item
          value={entry.id}
          disabled={active}
          data-run-toggle={entry.id}
          class="justify-between data-selected:bg-accent"
          onSelect={() => model.toggleActive(entry)}
        >
          <span
            >{entryName(entry)}<small class="block text-muted-foreground"
              >{godNames(entry)}</small
            ></span
          >
          {#if active}
            <span class="text-xs text-muted-foreground"
              >{t("pickCard.alreadyInThisRun")}</span
            >
          {:else}
            <Badge type={entry.type} />
          {/if}
        </Command.Item>
      {:else}
        {#if model.runSearch.trim()}
          <Command.Empty forceMount
            >{t("rewardSearch.noAvailableRewardsMatchThatName")}</Command.Empty
          >
        {/if}
      {/each}
    </Command.Viewport>
  </Command.List>
</Command.Root>
