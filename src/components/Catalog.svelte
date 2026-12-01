<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { tick } from "svelte";
  import {
    allUnlocks,
    byName,
    entryName,
    equipmentName,
    godNames,
    matches,
    reward,
    slotName,
  } from "../catalog/display";
  import { boons, hammerUpgrades } from "../catalog/index.ts";
  import { weaponIds } from "../catalog/options";
  import { focus, type Checklist } from "../checklist.svelte";
  import type { Collectible, Weapon } from "../domain";
  import { t } from "../i18n";
  import Badge from "./Badge.svelte";
  import Icon from "./Icon.svelte";
  import RadioChoices from "./RadioChoices.svelte";

  let { model }: { model: Checklist } = $props();
  let query = $state("");
  let category = $state("");
  let weapon = $state<Weapon | "">("");
  let missingOnly = $state(false);
  let listElement: HTMLDivElement;
  let god = $derived(model.progress.catalogGod);
  let all = $derived(god === "All");
  let heading = $derived(
    god === "All"
      ? ([
          t("catalog.allUnlocks"),
          "BookOpen",
          "var(--gold)",
        ] as const)
      : reward(god),
  );
  let hammer = $derived(god === "Hammer");
  let wasHammer: boolean | undefined;
  let scoped = $derived.by(() => {
    const selection = god;
    if (selection === "All") return allUnlocks;
    if (selection === "Hammer") {
      return hammerUpgrades.filter(
        (entry) => !weapon || entry.weapon === weapon,
      );
    }
    return boons.filter((entry) => entry.gods.includes(selection));
  });
  let visible = $derived.by(() => {
    const entries = scoped.filter(
      (entry) =>
        (hammer || !category || category === entry.type) &&
        (!missingOnly || !model.collected.has(entry.id)) &&
        matches(entry, query),
    );
    return hammer ? entries : entries.sort(byName);
  });
  let counted = $derived(all || hammer ? scoped : visible);
  let count = $derived(
    counted.filter((entry) => model.collected.has(entry.id)).length,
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
      missingOnly = false;
    }
    wasHammer = nextHammer;
    listElement.scrollTop = 0;
  });

  $effect(() => {
    if (!all && category === "hammer") category = "";
  });

  async function collect(id: string, checked: boolean) {
    model.setCollected(id, checked);
    await tick();
    const control = listElement.querySelector<HTMLButtonElement>(
      '[data-collected="' + CSS.escape(id) + '"]',
    );
    if (control) control.focus();
    else void focus("catalog-missing");
  }
</script>

{#snippet row(entry: Collectible)}
  {@const sources = (
    entry.type === "hammer" ? (["Hammer"] as const) : entry.gods
  ).map(reward)}
  {@const accent = sources[0]?.[2] ?? "var(--gold)"}
  <div
    class="boon-colors grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 border-b border-l-2 border-border border-l-god px-3 py-2.5 max-sm:gap-2 max-sm:px-2"
    style:--god={accent}
    style:--second-god={sources[1]?.[2] ?? accent}
  >
    <label class="check-control max-sm:gap-1.5" for={"collected-" + entry.id}>
      <Checkbox
        id={"collected-" + entry.id}
        data-collected={entry.id}
        checked={model.collected.has(entry.id)}
        class="aria-checked:border-success aria-checked:bg-duo aria-checked:text-success dark:aria-checked:bg-duo"
        onCheckedChange={(checked) => collect(entry.id, checked)}
      />
      <span class="flex shrink-0 gap-0.5">
        {#each sources as [, icon, color] (icon)}
          <span
            class="codex-emblem grid size-7 place-items-center text-sm max-sm:size-5 max-sm:text-xs"
            style:--god={color}
          >
            <Icon name={icon} />
          </span>
        {/each}
      </span>
      <span class="min-w-0 wrap-break-word">
        <strong class="block leading-tight">{entryName(entry)}</strong>
        <small class="block text-sm text-muted-foreground"
          >{godNames(entry)}{entry.slot
            ? " - " + slotName(entry.slot)
            : ""}</small
        >
      </span>
    </label>
    <Badge type={entry.type} />
    <Button
      type="button"
      variant="link"
      size="sm"
      class="text-gold"
      aria-label={t("catalog.entryDetails", { name: entryName(entry) })}
      onclick={() => {
        model.dialog = { kind: "detail", entry };
      }}>{t("catalog.details")}</Button
    >
  </div>
{/snippet}

<div class="workspace" hidden={model.inRun}>
  <Card
    as="section"
    class="underworld-panel flex min-h-0 min-w-0 flex-1 flex-col p-4 max-sm:p-2 [@media(max-height:560px)]:overflow-auto [@media(max-height:560px)]:overscroll-contain"
    aria-labelledby="catalog-heading"
  >
    <div
      class="reward-heading flex shrink-0 items-center gap-3 border-b border-god p-3 max-sm:gap-2 max-sm:p-2"
      style:--god={heading[2]}
    >
      <span
        class="codex-emblem grid size-12 shrink-0 place-items-center text-2xl max-sm:size-9 max-sm:text-lg"
        ><Icon name={heading[1]} /></span
      >
      <div class="min-w-0">
        <h2 id="catalog-heading" class="font-bold text-god" tabindex="-1">
          {heading[0]}
        </h2>
        <p class="mt-0.5 text-sm text-muted-foreground">
          {#if hammer && weapon}{equipmentName(weapon)} ·
          {/if}{t("catalog.collectionCount", { count, total: counted.length })}
        </p>
      </div>
    </div>
    <div class="my-3 grid shrink-0 grid-cols-2 items-center gap-2 lg:flex">
      <Input
        type="search"
        class="col-span-full bg-background lg:flex-1"
        aria-label={hammer
          ? t("catalog.searchHammerUpgrades")
          : all
            ? t("catalog.searchUnlocks")
            : t("catalog.searchBoons")}
        placeholder={hammer
          ? t("catalog.searchUpgradesByName")
          : all
            ? t("catalog.searchUnlocksByName")
            : t("catalog.searchBoonsByName")}
        bind:value={query}
      />
      {#if hammer}
        <fieldset class="col-span-full min-w-0 lg:flex-2">
          <legend class="mb-1 text-sm">{t("equipment.weapon")}</legend>
          <RadioChoices
            name="catalog-weapon"
            choices={["", ...weaponIds]}
            selected={weapon}
            choose={(id) => {
              weapon = id;
            }}
            label={(id) => (id ? equipmentName(id) : t("catalog.allWeapons"))}
          />
        </fieldset>
      {:else}
        <NativeSelect
          class="lg:w-auto"
          aria-label={t(all ? "catalog.unlockType" : "catalog.boonType")}
          bind:value={category}
        >
          <option value=""
            >{t(all ? "catalog.allUnlocks" : "catalog.allBoons")}</option
          >
          <option value="normal">{t("catalog.common")}</option>
          <option value="legendary">{t("catalog.legendary")}</option>
          <option value="duo">{t("catalog.duo")}</option>
          {#if all}
            <option value="hammer">{t("boonType.hammer")}</option>
          {/if}
        </NativeSelect>
      {/if}
      <label
        class="check-control justify-self-start lg:shrink-0"
        for="catalog-missing"
      >
        <Checkbox id="catalog-missing" bind:checked={missingOnly} />
        {t("catalog.missing")}
      </label>
    </div>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (A lista é rolável pelo teclado.) -->
    <div
      class="min-h-0 overflow-auto overscroll-contain p-1 scrollbar-gutter-stable [@media(max-height:560px)]:shrink-0 [@media(max-height:560px)]:overflow-visible"
      role="region"
      aria-labelledby="catalog-heading"
      tabindex="0"
      bind:this={listElement}
    >
      {#if !visible.length}
        <p class="empty">
          {t("catalog.noMatches", {
            kind: hammer ? "hammer" : all ? "unlock" : "boon",
          })}
        </p>
      {:else if hammer}
        {#each groups as { id, entries } (id)}
          {@const upgrades = visible.filter(
            (entry) => entry.type === "hammer" && entry.weapon === id,
          )}
          {#if upgrades.length}
            <section class="[&+section]:mt-5" aria-labelledby={"weapon-" + id}>
              <div
                class="mb-2 flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-1"
              >
                <h3 id={"weapon-" + id} class="font-heading text-gold">
                  {equipmentName(id)}
                </h3>
                <span class="text-sm text-muted-foreground tabular-nums"
                  >{entries.filter((entry) => model.collected.has(entry.id))
                    .length}/{entries.length}
                  {t("catalog.collectedCountLabel")}</span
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
