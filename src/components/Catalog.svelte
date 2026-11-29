<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { tick } from "svelte";
  import {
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
  import RadioChoices from "./RadioChoices.svelte";

  let { model }: { model: Checklist } = $props();
  let query = $state("");
  let all = $state(false);
  let category = $state("");
  let weapon = $state<Weapon | "">("");
  let missingOnly = $state(false);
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
        (!missingOnly || !model.collected.has(entry.id)) &&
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
        ? equipmentName(weapon)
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
      missingOnly = false;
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
    else void focus("catalog-missing");
  }
</script>

{#snippet row(entry: Collectible)}
  <div
    class={[
      "grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-[clamp(.45rem,1.9vw,1.3rem)] border border-b-0 border-border px-3 py-3 first:rounded-t-lg last:rounded-b-lg last:border-b",
      model.collected.has(entry.id) ? "bg-[#242625]" : "bg-card",
    ]}
  >
    <label
      class="check-control [&_strong]:block [&_small]:block [&_small]:text-sm [&_small]:text-muted-foreground"
      for={"collected-" + entry.id}
    >
      <Checkbox
        id={"collected-" + entry.id}
        data-collected={entry.id}
        checked={model.collected.has(entry.id)}
        onCheckedChange={(checked) => collect(entry.id, checked)}
      />
      <span>
        <strong>{entryName(entry)}</strong>
        <small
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
    class="flex min-h-0 min-w-0 flex-1 flex-col border border-border p-[clamp(.65rem,1.2vw,1rem)] [&>:not([role=region])]:shrink-0 [@media(max-height:560px)]:overflow-auto [@media(max-height:560px)]:overscroll-contain"
    aria-labelledby="catalog-heading"
  >
    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <div>
        <h2 id="catalog-heading" class="mt-0.5" tabindex="-1">{god}</h2>
      </div>
      <label class="check-control" for="all-gods" hidden={hammer}
        ><Checkbox id="all-gods" bind:checked={all} />
        {t("catalog.allGods")}</label
      >
    </div>
    <div class="mt-3 mb-1 grid grid-cols-2 gap-2">
      <Input
        type="search"
        class="col-span-full"
        aria-label={hammer
          ? t("catalog.searchHammerUpgrades")
          : t("catalog.searchBoons")}
        placeholder={hammer
          ? t("catalog.searchUpgradesByName")
          : t("catalog.searchBoonsByName")}
        bind:value={query}
      />
      {#if hammer}
        <fieldset class="col-span-full min-w-0">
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
        <NativeSelect aria-label={t("catalog.boonType")} bind:value={category}>
          <option value="">{t("catalog.allBoons")}</option>
          <option value="normal">{t("catalog.common")}</option>
          <option value="legendary">{t("catalog.legendary")}</option>
          <option value="duo">{t("catalog.duo")}</option>
        </NativeSelect>
      {/if}
      <label class="check-control justify-self-start" for="catalog-missing">
        <Checkbox id="catalog-missing" bind:checked={missingOnly} />
        {t("catalog.missing")}
      </label>
    </div>
    <p class="mt-1 mb-2 text-sm text-muted-foreground">
      {scope} - {t("catalog.collectionCount", { count, total: counted.length })}
    </p>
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
          {t("catalog.noMatches", { kind: hammer ? "hammer" : "boon" })}
        </p>
      {:else if hammer}
        {#each groups as { id, entries } (id)}
          {@const upgrades = visible.filter(
            (entry) => entry.type === "hammer" && entry.weapon === id,
          )}
          {#if upgrades.length}
            <section class="[&+section]:mt-5" aria-labelledby={"weapon-" + id}>
              <div
                class="mb-2 flex flex-wrap items-baseline justify-between gap-2 [&_span]:text-sm [&_span]:tabular-nums"
              >
                <h3 id={"weapon-" + id}>{equipmentName(id)}</h3>
                <span class="text-muted-foreground"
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
