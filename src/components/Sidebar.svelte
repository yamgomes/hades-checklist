<script lang="ts">
  import { t } from "../i18n";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { Progress as CollectionProgress } from "$lib/components/ui/progress/index.js";
  import { reward } from "../catalog/display";
  import { boons, hammerUpgrades } from "../catalog/index.ts";
  import { rewardIds } from "../catalog/options";
  import type { Checklist } from "../checklist.svelte";
  import Icon from "./Icon.svelte";

  let { model }: { model: Checklist } = $props();
  let entries = $derived(rewardIds.map((id) => ({
    id,
    info: reward(id),
    list:
      id === "Hammer"
        ? hammerUpgrades
        : boons.filter((boon) => boon.gods.includes(id)),
  })));
  const total = boons.length;
  let collected = $derived(
    boons.filter((boon) => model.collected.has(boon.id)).length,
  );
</script>

<aside class="sidebar">
  <a class="brand" href="./" aria-label={t("sidebar.boonCodexHome")}>
    <span class="brand-mark" aria-hidden="true"><Icon name="BookOpen" /></span>
    <span><strong>{t("sidebar.codex")}</strong><small>HADES I</small></span>
  </a>
  <Card class="side-progress">
    <div class="eyebrow collection-heading">{t("sidebar.yourCollection")}</div>
    <div class="progress-count">
      <strong>{collected}</strong> <span>/ {total}</span>
      <span class="ml-auto text-[.875rem] text-primary"
        >{Math.round((collected / total) * 100)}%</span
      >
    </div>
    <CollectionProgress
      max={total}
      value={collected}
      aria-label={t("sidebar.collectionProgress")}
      class="mt-2.5 h-1.5 max-sm:mt-1"
    />
  </Card>
  <div class="eyebrow god-heading" id="god-heading">{t("sidebar.godsAndHammer")}</div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (A lista é rolável pelo teclado.) -->
  <nav class="god-list" aria-labelledby="god-heading" tabindex="0">
    {#each entries as { id, info: [name, icon, accent], list } (id)}
      <Button
        type="button"
        variant="ghost"
        class="god-button"
        data-god={id}
        style={"--god: " + accent}
        aria-pressed={model.progress.catalogGod === id}
        onclick={() => model.selectCatalog(id)}
      >
        <Icon name={icon} class="god-icon" /><span>{id === "Hammer" ? "Daedalus" : name}</span>
        <span
          class="text-xs tabular-nums text-muted-foreground [@media(max-width:640px)]:hidden"
          >{list.filter((entry) => model.collected.has(entry.id))
            .length}/{list.length}</span
        >
      </Button>
    {/each}
  </nav>
</aside>

<style lang="postcss">
  @reference "../../style.css";

  .sidebar {
    @apply flex flex-col min-h-0;
    gap: 0.8rem;
    background: var(--sidebar);
    border-right: 1px solid var(--line);
    padding: 1rem 0.8rem;
  }
  .brand {
    @apply flex items-center gap-3 no-underline text-foreground;
    margin: 0 0.35rem;
  }
  .brand-mark {
    @apply grid place-items-center aspect-square text-primary;
    width: 2.5rem;
    background: #442a33;
    border: 1px solid #74444e;
    border-radius: 0.6rem;
    font-size: 1.5rem;
  }
  .brand strong {
    @apply font-bold block;
    font-family: var(--serif);
    font-size: 1.2rem;
    letter-spacing: 0.14em;
    line-height: 1.15;
  }
  .brand small {
    color: var(--muted);
    letter-spacing: 0.22em;
    font-size: 0.75rem;
  }
  .sidebar :global(.side-progress) {
    padding: 0.65rem 0.75rem;
    border: 1px solid var(--line);
    border-radius: 0.75rem;
    background: #261d27;
  }
  .progress-count {
    @apply flex items-baseline text-muted-foreground tabular-nums;
    gap: 0.26rem;
    margin: 0.25rem 0;
  }
  .progress-count strong {
    color: var(--text);
    font: 1.9rem var(--serif);
  }
  .god-heading {
    margin: 0.35rem 0 -0.55rem 0.35rem;
  }
  .god-list {
    @apply grid min-h-0 gap-0.5 overflow-auto overscroll-contain p-1;
  }
  .god-list :global(.god-button) {
    @apply grid w-full items-center gap-2 rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-left text-sm;
    grid-template-columns: 1.5rem 1fr auto;
  }
  .god-list :global(.god-button:hover),
  .god-list :global(.god-button[aria-pressed="true"]) {
    background: #362631;
    border-color: #624651;
  }
  .god-list :global(.god-button[aria-pressed="true"]) {
    box-shadow: inset 2px 0 var(--god);
  }
  .god-list :global(.god-button .god-icon) {
    justify-self: center;
  }
  @media (max-width: 640px) {
    .sidebar {
      @apply grid items-center overflow-auto overscroll-contain;
      grid-template-columns: auto 1fr;
      gap: 0.25rem 0.55rem;
      max-height: 40dvh;
      padding: 0.4rem 0.55rem;
      border-right: 0;
      border-bottom: 1px solid var(--line);
    }
    .brand {
      margin: 0;
      gap: 0.35rem;
    }
    .brand-mark {
      width: 1.75rem;
      font-size: 1.05rem;
    }
    .brand strong {
      font-size: 0.8rem;
    }
    .brand small {
      display: none;
    }
    .sidebar :global(.side-progress) {
      padding: 0.2rem 0.4rem;
    }
    .collection-heading,
    .god-heading {
      position: absolute;
      clip-path: inset(50%);
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
    .progress-count {
      margin: 0;
      font-size: 0.74rem;
    }
    .progress-count strong {
      font-size: 1.05rem;
    }
    .god-list {
      @apply col-span-full row-start-2 auto-cols-max grid-flow-col overflow-y-hidden;
    }
    .god-list :global(.god-button) {
      @apply gap-1 px-1.5 py-1;
      background: #2b222c;
      grid-template-columns: 1rem auto;
    }
    .god-list :global(.god-button .god-icon) {
      @apply text-sm;
    }

  }
</style>
