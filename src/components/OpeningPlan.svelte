<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { untrack } from "svelte";
  import { isWeaponComplete, recommendEquipment } from "../../planner.ts";
  import type { AttemptSetup } from "../attempt-snapshot";
  import {
    equipmentName,
    keepsakeColor,
    shortAspectName,
  } from "../catalog/display";
  import { keepsakeIcons, setupOptions, sigilOfTheDead } from "../catalog/index.ts";
  import { aspectOptions, isWeapon, weaponIds } from "../catalog/options";
  import type { Checklist } from "../checklist.svelte";
  import type { Weapon } from "../domain";
  import { getLanguage, t, type MessageKey } from "../i18n";
  import Icon from "./Icon.svelte";
  import RadioChoices from "./RadioChoices.svelte";

  let { model, close }: { model: Checklist; close: () => void } = $props();
  const weaponLabels: Record<Weapon, MessageKey> = {
    Sword: "weapon.sword",
    Spear: "weapon.spear",
    Shield: "weapon.shield",
    Bow: "weapon.bow",
    Fists: "weapon.fists",
    Rail: "weapon.rail",
  };
  const mirrorTalents = [
    [
      "presence",
      "openingPlan.mirror1stRow",
    ],
    [
      "cast",
      "openingPlan.mirror6thRow",
    ],
  ] as const;
  // Keepsake cabinet order, read left to right across each row.
  const keepsakeChoices = [
    "",
    "Thunder_Signet",
    "Conch_Shell",
    "Owl_Pendant",
    "Eternal_Rose",
    "Blood_Filled_Vial",
    "Adamant_Arrowhead",
    "Overflowing_Cup",
    "Lambent_Plume",
    "Frostbitten_Horn",
    "Cosmic_Egg",
    sigilOfTheDead,
  ];
  const current: AttemptSetup = untrack(() => {
    const { weapon, aspect, presence, cast, keepsake } = model.progress;
    return {
      weapon,
      aspect: weapon ? aspect : "Other_Aspect",
      presence,
      cast,
      keepsake,
    };
  });
  let setup = $state({ ...current });
  let status = $state<MessageKey>();
  let suggestion = $derived(
    recommendEquipment({
      collected: model.collected,
      language: getLanguage(),
      current: { ...current, presence: setup.presence, cast: setup.cast },
    }),
  );
  let recommendedSetups = $derived(
    suggestion
      ? [
          suggestion,
          ...suggestion.tiedSetups,
        ]
      : [],
  );
  let recommendedWeapons = $derived([
    ...new Set(
      recommendedSetups.flatMap(({ weapon }) => (weapon ? [weapon] : [])),
    ),
  ]);
  let weaponSuggestion = $derived(
    setup.weapon && !recommendedWeapons.includes(setup.weapon)
      ? recommendEquipment({
          collected: model.collected,
          language: getLanguage(),
          current: { ...setup, aspect: current.aspect },
          onlyWeapon: setup.weapon,
        })
      : undefined,
  );
  let recommendedAspects = $derived(
    (weaponSuggestion
      ? [
          weaponSuggestion,
          ...weaponSuggestion.tiedSetups,
        ]
      : recommendedSetups
    )
      .filter(({ weapon }) => weapon === setup.weapon)
      .flatMap(({ aspect }) => (aspect ? [aspect] : [])),
  );
  let completedWeapons = $derived(
    new Set(
      weaponIds.filter((weapon) => isWeaponComplete(weapon, model.collected)),
    ),
  );

  function chooseWeapon(value: string) {
    setup.weapon = isWeapon(value) ? value : "";
    if (!aspectOptions(setup.weapon).includes(setup.aspect)) {
      setup.aspect = setup.weapon ? "Zagreus" : "Other_Aspect";
    }
  }

  function aspectName(id: string) {
    return id === "Other_Aspect"
      ? t("openingPlan.notRecorded")
      : shortAspectName(id);
  }

  function shortWeaponName(id: string) {
    return isWeapon(id) ? t(weaponLabels[id]) : t("common.notSet");
  }

  function applySuggestion() {
    if (!suggestion) return;
    const recommended =
      recommendedSetups.find(
        ({ weapon, aspect }) =>
          weapon === setup.weapon && aspect === setup.aspect,
      ) ??
      recommendedSetups.find(({ weapon }) => weapon === setup.weapon) ??
      suggestion;
    if (recommended.weapon) {
      setup.weapon = recommended.weapon;
      setup.aspect =
        recommended.aspect ??
        (aspectOptions(setup.weapon).includes(setup.aspect)
          ? setup.aspect
          : "Other_Aspect");
    }
    setup.keepsake = suggestion.keepsake;
    status = "openingPlan.applied";
  }
</script>

{#snippet recommendation(text: string)}
  <span class="inline-flex items-center gap-1 text-xs text-gold">
    <Icon name="Sparkles" />
    <span
      ><span class="max-[460px]:max-h-[480px]:sr-only"
        >{t("openingPlan.recommendationPrefix")}
      </span>{text}</span
    >
  </span>
{/snippet}

{#snippet options(
  key: string,
  label: MessageKey,
  choices: readonly string[],
  selected: string,
  choose: (id: string) => void,
  name: (id: string) => string,
  recommended?: readonly string[],
  shortName?: (id: string) => string,
)}
  <div
    class="plan-row"
    data-mirror-talent={key === "presence" || key === "cast"}
    role="group"
    aria-labelledby={"plan-" + key}
  >
    <span class="text-sm font-[650]" id={"plan-" + key}>{t(label)}</span>
    <RadioChoices
      name={"plan-" + key}
      {choices}
      {selected}
      {choose}
      label={name}
    >
      {#snippet option(id)}
        {#if shortName}
          <span class="[@media(max-width:460px)]:hidden">{name(id)}</span>
          <span class="hidden [@media(max-width:460px)]:inline" title={name(id)}
            >{shortName(id)}</span
          >
        {:else}{name(id)}{/if}
        {#if recommended?.includes(id)}
          <span
            class="inline-flex text-gold"
            data-recommended
            title={t("openingPlan.recommendationTooltip")}
          >
            <Icon name="Sparkles" /><span class="sr-only"
              >{t("openingPlan.recommendationScreenReader")}</span
            >
          </span>
        {/if}
        {#if key === "weapon" && isWeapon(id) && completedWeapons.has(id)}
          <span
            class="inline-flex text-success"
            title={t("openingPlan.everythingIsUnlockedForThisWeapon")}
          >
            <Icon name="Check" /><span class="sr-only"
              >{t("openingPlan.everythingIsUnlockedForThisWeapon")}</span
            >
          </span>
        {/if}
      {/snippet}
      {#snippet after()}
        {#if key === "aspect" && !setup.weapon}
          {@const labels = recommendedSetups.flatMap(({ weapon, aspect }) =>
            weapon && aspect
              ? [aspectName(aspect) + " (" + shortWeaponName(weapon) + ")"]
              : [],
          )}
          {#if labels.length}
            {@render recommendation(labels.join(", "))}
          {/if}
        {/if}
      {/snippet}
    </RadioChoices>
  </div>
{/snippet}

<form
  onchange={() => {
    status = undefined;
  }}
  onsubmit={(event) => {
    event.preventDefault();
    model.newRun(setup);
    close();
  }}
>
  <div
    class="rounded-lg border border-border bg-secondary px-2.5 py-0.5 max-[460px]:px-2"
  >
    {@render options(
      "weapon",
      "equipment.weapon",
      ["", ...weaponIds],
      setup.weapon,
      chooseWeapon,
      (id) => (id ? equipmentName(id) : t("common.notSet")),
      recommendedWeapons,
      shortWeaponName,
    )}
    {@render options(
      "aspect",
      "equipment.aspect",
      aspectOptions(setup.weapon),
      setup.aspect,
      (id) => {
        setup.aspect = id;
      },
      aspectName,
      recommendedAspects,
    )}
    <div
      class="plan-row keepsake-row"
      role="radiogroup"
      aria-labelledby="plan-keepsake"
    >
      <span id="plan-keepsake" class="text-sm font-[650]"
        >{t("equipment.keepsake")}</span
      >
      <RadioChoices
        name="plan-keepsake"
        choices={keepsakeChoices}
        selected={setup.keepsake}
        choose={(id) => (setup.keepsake = id)}
        label={equipmentName}
        class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,5.5rem),1fr))] items-stretch"
      >
        {#snippet option(id)}
          {@const accent = keepsakeColor(id)}
          <span
            class="inline-flex"
            class:text-god={!!accent}
            style:--god={accent}
          >
            <Icon name={keepsakeIcons[id] ?? "X"} class="size-8!" />
          </span>
          <span>{equipmentName(id)}</span>
          {#if suggestion?.keepsake === id}
            <span
              class="absolute inset-e-1 top-1 inline-flex text-xs text-gold"
              data-recommended
              title={t("openingPlan.recommendationTooltip")}
            >
              <Icon name="Sparkles" /><span class="sr-only"
                >{t("openingPlan.recommendationScreenReader")}</span
              >
            </span>
          {/if}
        {/snippet}
      </RadioChoices>
    </div>
    {#each mirrorTalents as [key, label] (key)}
      {@render options(
        key,
        label,
        setupOptions[key],
        setup[key],
        (id) => {
          setup[key] = id;
        },
        equipmentName,
      )}
    {/each}
  </div>
  <p class="mt-2 text-sm empty:mt-0 text-muted-foreground" role="status">
    {suggestion
      ? status
        ? t(status)
        : ""
      : t("openingPlan.everythingIsUnlockedWithThisSetup")}
  </p>
  <div class="mt-2 flex flex-wrap justify-between gap-2">
    <Button
      variant="outline"
      size="sm"
      type="button"
      disabled={!suggestion}
      onclick={applySuggestion}
    >
      <Icon name="Sparkles" />
      {t("openingPlan.applyRecommendation")}
    </Button>
    <Button type="submit" size="sm" class="ms-auto"
      >{t("openingPlan.startRun")}</Button
    >
  </div>
</form>

<style lang="postcss">
  @reference "../../style.css";

  .plan-row {
    @apply grid items-center;
    grid-template-columns: 7.3rem minmax(0, 1fr);
    gap: 0.35rem 0.55rem;
    padding: 0.45rem 0;
  }
  .plan-row + .plan-row {
    border-top: 1px solid var(--line);
  }
  .keepsake-row {
    @apply items-start;
  }
  .keepsake-row :global([data-slot="radio-choice"]) {
    @apply flex-col justify-start gap-1 px-1 py-1.5 text-center text-xs leading-tight;
  }
  .plan-row
    :global([data-slot="radio-choice"]):has([data-recommended]):not(
      :hover,
      :has(:global(input:checked))
    ) {
    border-color: var(--hammer-line);
  }

  @media (max-width: 460px) {
    .plan-row {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.1rem;
      padding-block: 0.25rem;
    }
    .plan-row :global([data-slot="radio-choice"]) {
      padding: 0.15rem 0.3rem;
    }
  }

  @media (max-width: 460px) and (max-height: 480px) {
    .plan-row[data-mirror-talent="true"] {
      grid-template-columns: 3.5rem minmax(0, 1fr);
    }
    .plan-row {
      padding-block: 0.12rem;
    }
    .plan-row :global([data-slot="radio-choice"]) {
      padding: 0.15rem 0.25rem;
      font-size: 0.78rem;
      line-height: 1.15;
    }
  }
</style>
