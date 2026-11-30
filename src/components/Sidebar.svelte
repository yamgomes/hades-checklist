<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { Progress as CollectionProgress } from "$lib/components/ui/progress/index.js";
  import { reward, totalEntries } from "../catalog/display";
  import { boons, hammerUpgrades } from "../catalog/index.ts";
  import { rewardIds } from "../catalog/options";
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
        "var(--primary)",
      ],
      list: boons,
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
  class="flex min-h-0 flex-col gap-3 border-r border-border bg-(--sidebar) px-3 py-4 [@media(max-width:640px)]:grid [@media(max-width:640px)]:max-h-[40dvh] [@media(max-width:640px)]:grid-cols-[auto_1fr] [@media(max-width:640px)]:items-center [@media(max-width:640px)]:gap-x-2 [@media(max-width:640px)]:gap-y-1 [@media(max-width:640px)]:overflow-auto [@media(max-width:640px)]:overscroll-contain [@media(max-width:640px)]:border-r-0 [@media(max-width:640px)]:border-b [@media(max-width:640px)]:px-2 [@media(max-width:640px)]:py-2"
>
  <a
    class="mx-1 flex items-center gap-3 text-foreground no-underline [@media(max-width:640px)]:mx-0 [@media(max-width:640px)]:gap-1"
    href="./"
    aria-label={t("sidebar.boonCodexHome")}
  >
    <span
      class="grid aspect-square w-10 place-items-center rounded-lg border border-(--brand-line) bg-(--brand) text-2xl text-primary [@media(max-width:640px)]:w-7 [@media(max-width:640px)]:text-base"
      aria-hidden="true"><Icon name="BookOpen" /></span
    >
    <span
      ><strong
        class="block font-brand text-xl leading-[1.15] font-normal tracking-[.14em] [@media(max-width:640px)]:text-xs"
        >{t("sidebar.codex")}</strong
      ><small
        class="text-xs tracking-[.22em] text-muted-foreground [@media(max-width:640px)]:hidden"
        >HADES I</small
      ></span
    >
  </a>
  <Card
    class="rounded-xl border border-border bg-(--collection) px-3 py-3 [@media(max-width:640px)]:px-2 [@media(max-width:640px)]:py-1"
  >
    <div class="eyebrow [@media(max-width:640px)]:sr-only">
      {t("sidebar.yourCollection")}
    </div>
    <div
      class="my-1 flex items-baseline gap-1 text-muted-foreground tabular-nums [@media(max-width:640px)]:my-0 [@media(max-width:640px)]:text-xs"
    >
      <strong
        class="text-3xl leading-normal text-foreground [@media(max-width:640px)]:text-base"
        >{collected}</strong
      > <span>/ {totalEntries}</span>
      <span class="ml-auto text-sm text-primary">{collectionPercent}%</span>
    </div>
    <CollectionProgress
      max={totalEntries}
      value={collected}
      aria-label={t("sidebar.collectionProgress")}
      class="mt-2.5 h-1.5 max-sm:mt-1"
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
      <Button
        type="button"
        variant="ghost"
        class="grid w-full grid-cols-[1.5rem_1fr_auto] items-center gap-2 rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-left text-sm font-medium [&:hover]:border-(--selected-line) [&:hover]:bg-(--selected)! aria-pressed:border-(--selected-line) aria-pressed:bg-(--selected)! aria-pressed:shadow-[inset_2px_0_var(--god)] [@media(max-width:640px)]:grid-cols-[1rem_auto] [@media(max-width:640px)]:gap-1 [@media(max-width:640px)]:bg-(--raised) [@media(max-width:640px)]:px-1.5 [@media(max-width:640px)]:py-1"
        data-god={id}
        style={"--god: " + accent}
        aria-pressed={model.progress.catalogGod === id}
        onclick={() => model.selectCatalog(id)}
      >
        <Icon
          name={icon}
          class="god-icon justify-self-center [@media(max-width:640px)]:text-sm!"
        /><span>{name}</span>
        <span
          class="text-xs tabular-nums text-muted-foreground [@media(max-width:640px)]:hidden"
          >{list.filter((entry) => model.collected.has(entry.id))
            .length}/{list.length}</span
        >
      </Button>
    {/each}
  </nav>
</aside>
