<script lang="ts">
  import { t } from "../i18n";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { tick } from "svelte";
  import { godNames, matches, reward, slotName } from "../catalog/display";
  import { boons, hammerUpgrades, weapons } from "../catalog/index.ts";
  import { weaponIds } from "../catalog/options";
  import { focus, type Checklist } from "../checklist.svelte";
  import type { Collectible, Weapon } from "../domain";
  import Badge from "./Badge.svelte";

  let { model }: { model: Checklist } = $props();
  let query = $state("");
  let all = $state(false);
  let category = $state("");
  let weapon = $state<Weapon | "">("");
  let status = $state("");
  let listElement: HTMLDivElement;
  let god = $derived(model.progress.catalogGod);
  let hammer = $derived(god === "Hammer");
  let wasHammer: boolean | undefined;
  let scoped = $derived(
    hammer
      ? hammerUpgrades.filter((entry) => !weapon || entry.weapon === weapon)
      : boons.filter(
          (entry) =>
            (all || (god !== "Hammer" && entry.gods.includes(god))) &&
            (!category || category === entry.type),
        ),
  );
  let visible = $derived(
    scoped.filter(
      (entry) =>
        (!status || (status === "done") === model.collected.has(entry.id)) &&
        matches(entry, query),
    ),
  );
  let counted = $derived(hammer ? scoped : visible);
  let count = $derived(
    counted.filter((entry) => model.collected.has(entry.id)).length,
  );
  let scope = $derived(
    hammer
      ? weapon
        ? weapons[weapon].name
        : t("catalog.allWeapons")
      : all
        ? t("catalog.allGods")
        : reward(god)[0],
  );
  const groups = weaponIds.map((id) => ({
    id,
    entries: hammerUpgrades.filter((entry) => entry.weapon === id),
  }));

  $effect(() => {
    // A divindade selecionada reinicia a rolagem. A troca de categoria reinicia busca e progresso.
    const nextHammer = god === "Hammer";
    if (wasHammer !== undefined && nextHammer !== wasHammer) {
      query = "";
      status = "";
    }
    wasHammer = nextHammer;
    listElement.scrollTop = 0;
  });

  async function collect(id: string, checked: boolean) {
    model.setCollected(id, checked);
    await tick();
    const control = listElement.querySelector<HTMLButtonElement>(
      '[data-collected="' + CSS.escape(id) + '"]',
    );
    if (control) control.focus();
    else void focus("status");
  }
</script>

{#snippet row(entry: Collectible)}
  <div class="boon-row" class:collected={model.collected.has(entry.id)}>
    <label class="check-control boon-label" for={"collected-" + entry.id}>
      <Checkbox
        id={"collected-" + entry.id}
        data-collected={entry.id}
        checked={model.collected.has(entry.id)}
        onCheckedChange={(checked) => collect(entry.id, checked)}
      />
      <span>
        <strong>{entry.name}</strong>
        <small
          >{godNames(entry)}{entry.slot ? " · " + slotName(entry.slot) : ""}</small
        >
      </span>
    </label>
    <Badge type={entry.type} />
    <Button
      type="button"
      variant="link"
      size="sm"
      class="detail-button"
      aria-label={t("catalog.entryDetails", { name: entry.name })}
      onclick={() => {
        model.dialog = { kind: "detail", entry };
      }}>{t("catalog.details")}</Button
    >
  </div>
{/snippet}

<div class="workspace catalog-screen" hidden={model.inRun}>
  <Card as="section" class="catalog" aria-labelledby="catalog-heading">
    <div
      class="flex flex-wrap items-center justify-between gap-x-[.65rem] gap-y-[.3rem]"
    >
      <div>
        <h2 id="catalog-heading" class="mt-0.5" tabindex="-1">{god}</h2>
      </div>
      <label class="check-control" for="all-gods" hidden={hammer}
        ><Checkbox id="all-gods" bind:checked={all} /> {t("catalog.allGods")}</label
      >
    </div>
    <div class="mt-[.65rem] mb-1 grid grid-cols-2 gap-[.4rem]">
      <Input
        type="search"
        class="col-span-full"
        aria-label={hammer ? t("catalog.searchHammerUpgrades") : t("catalog.searchBoons")}
        placeholder={hammer
          ? t("catalog.searchUpgradesByName")
          : t("catalog.searchBoonsByName")}
        bind:value={query}
      />
      <NativeSelect
        aria-label={t("catalog.boonType")}
        hidden={hammer}
        bind:value={category}
      >
        <option value="">{t("catalog.allBoons")}</option>
        <option value="normal">{t("catalog.common")}</option>
        <option value="legendary">{t("catalog.legendary")}</option>
        <option value="duo">{t("catalog.duo")}</option>
      </NativeSelect>
      <NativeSelect
        id="status"
        aria-label={t("catalog.filterByProgress")}
        bind:value={status}
      >
        <option value="">{t("catalog.anyProgress")}</option>
        <option value="missing">{t("catalog.missing")}</option>
        <option value="done">{t("catalog.collected")}</option>
      </NativeSelect>
      <NativeSelect
        aria-label={t("catalog.filterUpgradesByWeapon")}
        hidden={!hammer}
        bind:value={weapon}
      >
        <option value="">{t("catalog.allWeapons")}</option>
        {#each weaponIds as id (id)}
          <option value={id}>{weapons[id].name}</option>
        {/each}
      </NativeSelect>
    </div>
    <p class="mt-1 mb-2 text-sm text-muted-foreground">
      {scope} · {t("catalog.collectionCount", { count, total: counted.length })}
    </p>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (A lista é rolável pelo teclado.) -->
    <div
      class="catalog-list"
      role="region"
      aria-labelledby="catalog-heading"
      tabindex="0"
      bind:this={listElement}
    >
      {#if !visible.length}
        <p class="empty">
          {t("catalog.noMatches", { kind: hammer ? "hammer" : "boon" })}
        </p>
      {:else if hammer}
        {#each groups as { id, entries } (id)}
          {@const upgrades = visible.filter(
            (entry) => entry.type === "hammer" && entry.weapon === id,
          )}
          {#if upgrades.length}
            <section class="weapon-checklist" aria-labelledby={"weapon-" + id}>
              <div
                class="mb-[.45rem] flex flex-wrap items-baseline justify-between gap-[.45rem] [&_span]:text-[.85rem] [&_span]:tabular-nums"
              >
                <h3 id={"weapon-" + id}>{weapons[id].name}</h3>
                <span class="text-muted-foreground"
                  >{entries.filter((entry) => model.collected.has(entry.id))
                    .length}/{entries.length} {t("catalog.collectedCountLabel")}</span
                >
              </div>
              <div>
                {#each upgrades as entry (entry.id)}{@render row(entry)}{/each}
              </div>
            </section>
          {/if}
        {/each}
      {:else}
        {#each visible as entry (entry.id)}{@render row(entry)}{/each}
      {/if}
    </div>
  </Card>
</div>

<style lang="postcss">
  @reference "../../style.css";

  .catalog-screen :global(.catalog) {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    padding: clamp(0.65rem, 1.2vw, 1rem);
    border: 1px solid var(--line);
  }
  .catalog-screen :global(.catalog > :not(.catalog-list)) {
    flex-shrink: 0;
  }
  .catalog-list {
    @apply min-h-0 overflow-auto overscroll-contain p-1;
    scrollbar-gutter: stable;
  }
  .boon-row {
    @apply grid items-center;
    grid-template-columns: minmax(0, 1fr) auto auto;
    gap: clamp(0.45rem, 1.9vw, 1.3rem);
    background: var(--panel);
    border: 1px solid var(--line);
    border-bottom: 0;
    padding: 0.65rem 0.85rem;
  }
  .boon-row:first-child {
    border-radius: 0.65rem 0.65rem 0 0;
  }
  .boon-row:last-child {
    border-bottom: 1px solid var(--line);
    border-radius: 0 0 0.65rem 0.65rem;
  }
  .boon-row:only-child {
    border-radius: 0.65rem;
  }
  .boon-row.collected {
    background: #242625;
  }
  .weapon-checklist + .weapon-checklist {
    margin-top: 1.25rem;
  }
  .boon-label strong,
  .boon-label small {
    display: block;
  }
  .boon-label small {
    font-size: 0.82rem;
    color: var(--muted);
  }

  @media (max-height: 560px) {
    .catalog-screen :global(.catalog) {
      @apply overflow-auto overscroll-contain;
    }
    .catalog-list {
      @apply shrink-0 overflow-visible;
    }
  }
</style>
