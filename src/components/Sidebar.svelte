<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { Progress as CollectionProgress } from "$lib/components/ui/progress/index.js";
  import { allUnlocks, reward, totalEntries } from "../catalog/display";
  import { boons, hammerUpgrades } from "../catalog/index.ts";
  import { isGod, rewardIds } from "../catalog/options";
  import type { Checklist } from "../checklist.svelte";
  import type { CatalogSelection, Collectible, RewardInfo } from "../domain";
  import { t } from "../i18n";
  import Icon from "./Icon.svelte";

  let { model }: { model: Checklist } = $props();
  let entries = $derived<
    { id: CatalogSelection; info: RewardInfo; list: Collectible[] }[]
  >([
    {
      id: "All",
      info: [
        t("sidebar.all"),
        "BookOpen",
        "var(--gold)",
      ],
      list: allUnlocks,
    },
    ...rewardIds.map((id) => ({
      id,
      info: reward(id),
      list:
        id === "Hammer"
          ? hammerUpgrades
          : boons.filter((boon) => boon.gods.includes(id)),
    })),
  ]);
  let collected = $derived(model.collected.size);
  let collectionPercent = $derived(
    collected === totalEntries
      ? 100
      : Math.min(99, Math.round((collected / totalEntries) * 100)),
  );
</script>

<aside
  class="flex min-h-0 flex-col gap-3 border-r border-border bg-sidebar px-3 py-4 [@media(max-width:640px)]:grid [@media(max-width:640px)]:max-h-[40dvh] [@media(max-width:640px)]:grid-cols-[auto_1fr] [@media(max-width:640px)]:items-center [@media(max-width:640px)]:gap-x-2 [@media(max-width:640px)]:gap-y-1 [@media(max-width:640px)]:overflow-auto [@media(max-width:640px)]:overscroll-contain [@media(max-width:640px)]:border-r-0 [@media(max-width:640px)]:border-b [@media(max-width:640px)]:px-2 [@media(max-width:640px)]:py-2"
>
  <a
    class="mx-1 flex items-center gap-3 text-foreground no-underline [@media(max-width:640px)]:mx-0 [@media(max-width:640px)]:gap-1"
    href="./"
    aria-label={t("sidebar.boonCodexHome")}
  >
    <span
      class="codex-emblem grid size-10 shrink-0 place-items-center text-2xl max-sm:size-7 max-sm:text-base"
      aria-hidden="true"><Icon name="BookOpen" /></span
    >
    <span
      ><strong
        class="block font-brand text-2xl leading-none font-normal tracking-wider text-gold max-sm:text-sm"
        >{t("sidebar.codex")}</strong
      ><small
        class="text-xs tracking-widest text-muted-foreground max-sm:hidden"
        >HADES I</small
      ></span
    >
  </a>
  <Card class="underworld-panel bg-collection p-3 max-sm:px-2 max-sm:py-1">
    <div class="eyebrow [@media(max-width:640px)]:sr-only">
      {t("sidebar.yourCollection")}
    </div>
    <div
      class="my-1 flex items-baseline gap-1 text-muted-foreground tabular-nums [@media(max-width:640px)]:my-0 [@media(max-width:640px)]:text-xs"
    >
      <strong
        class="font-heading text-3xl leading-none text-gold max-sm:text-base"
        >{collected}</strong
      > <span>/ {totalEntries}</span>
      <span class="ml-auto text-sm text-primary">{collectionPercent}%</span>
    </div>
    <CollectionProgress
      max={totalEntries}
      value={collected}
      aria-label={t("sidebar.collectionProgress")}
      class="mt-2 h-1.5 rounded-none max-sm:mt-1"
    />
  </Card>
  <div
    class="eyebrow mt-1 -mb-2 ml-1 [@media(max-width:640px)]:sr-only"
    id="god-heading"
  >
    {t("sidebar.godsAndHammer")}
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (A lista é rolável pelo teclado.) -->
  <nav
    class="grid min-h-0 gap-0.5 overflow-auto overscroll-contain p-1 [@media(max-width:640px)]:col-span-full [@media(max-width:640px)]:row-start-2 [@media(max-width:640px)]:auto-cols-max [@media(max-width:640px)]:grid-flow-col [@media(max-width:640px)]:overflow-y-hidden"
    aria-labelledby="god-heading"
    tabindex="0"
  >
    {#each entries as { id, info: [name, icon, accent], list } (id)}
      {@const count = list.filter((entry) => model.collected.has(entry.id)).length}
      {@const complete = isGod(id) && list.length > 0 && count === list.length}
      <Button
        type="button"
        variant="ghost"
        class="grid w-full grid-cols-[1.5rem_1fr_auto] items-center gap-2 px-2 text-left hover:border-god aria-pressed:border-god aria-pressed:bg-god/20 [@media(max-width:640px)]:flex [@media(max-width:640px)]:gap-1 [@media(max-width:640px)]:px-1.5"
        data-god={id}
        style={"--god: " + accent}
        aria-pressed={model.progress.catalogGod === id}
        onclick={() => model.selectCatalog(id)}
      >
        <span
          class="codex-emblem grid size-6 place-items-center text-sm max-sm:size-5"
        >
          <Icon name={icon} />
        </span>
        <span>{name}</span>
        <span class={[
          "inline-flex items-center gap-1",
          !complete && "[@media(max-width:640px)]:hidden",
        ]}>
          {#if complete}
            <span
              class="inline-flex text-success"
              title={t("sidebar.allBoonsCollected")}
            >
              <Icon name="Check" />
              <span class="sr-only">{t("sidebar.allBoonsCollected")}</span>
            </span>
          {/if}
          <span
            class="text-xs tabular-nums text-muted-foreground [@media(max-width:640px)]:hidden"
            >{count}/{list.length}</span
          >
        </span>
      </Button>
    {/each}
  </nav>
</aside>
