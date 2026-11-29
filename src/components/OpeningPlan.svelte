<script lang="ts">
  import { t, type MessageKey } from "../i18n";
  import { Button } from "$lib/components/ui/button/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { untrack } from "svelte";
  import { recommendEquipment } from "../../planner.ts";
  import type { AttemptSetup } from "../attempt-snapshot";
  import { equipmentName } from "../catalog/display";
  import { setupOptions } from "../catalog/index.ts";
  import { aspectOptions, isWeapon, weaponIds } from "../catalog/options";
  import type { Checklist } from "../checklist.svelte";
  import type { Weapon } from "../domain";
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
    ["presence", "openingPlan.mirror1stRow"],
    ["cast", "openingPlan.mirror6thRow"],
  ] as const;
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
      current: { ...current, presence: setup.presence, cast: setup.cast },
    }),
  );
  let suggestedAspect = $derived(
    setup.weapon
      ? suggestion?.weapon === setup.weapon && suggestion.aspect !== "Other_Aspect"
        ? suggestion.aspect
        : recommendEquipment({
            collected: model.collected,
            current: setup,
            onlyWeapon: setup.weapon,
          })?.aspect
      : undefined,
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
      : equipmentName(id).replace(/^(Aspect of |Aspecto de )/, "");
  }

  function shortWeaponName(id: string) {
    return isWeapon(id) ? t(weaponLabels[id]) : t("common.notSet");
  }

  function applySuggestion() {
    if (!suggestion) return;
    Object.assign(setup, suggestion);
    status = "openingPlan.applied";
  }
</script>

{#snippet recommendation(text: string)}
  <span class="inline-flex items-center gap-1 text-[.8rem] text-gold">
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
  recommended?: string,
  shortName?: (id: string) => string,
)}
  <div
    class="plan-row"
    class:mirror-talent={key === "presence" || key === "cast"}
    role="group"
    aria-labelledby={"plan-" + key}
  >
    <span class="text-[.83rem] font-[650]" id={"plan-" + key}>{t(label)}</span>
    <RadioChoices
      name={"plan-" + key}
      {choices}
      {selected}
      {choose}
      label={name}
    >
      {#snippet option(id)}
        {#if shortName}
          <span class="plan-option-full">{name(id)}</span>
          <span class="plan-option-short" title={name(id)}>{shortName(id)}</span
          >
        {:else}{name(id)}{/if}
        {#if id === recommended}
          <span class="plan-mark" title={t("openingPlan.recommendationTooltip")}>
            <Icon name="Sparkles" /><span class="sr-only">{t("openingPlan.recommendationScreenReader")}</span>
          </span>
        {/if}
      {/snippet}
      {#snippet after()}
        {#if key === "aspect" && setup.weapon && !suggestedAspect && suggestion}
          <span class="text-[.8rem] text-muted-foreground">
            {t("openingPlan.everythingIsUnlockedForThisWeapon")}
          </span>
        {:else if key === "aspect" && !setup.weapon && suggestion?.weapon}
          {@render recommendation(
            aspectName(suggestion.aspect) +
              " (" +
              shortWeaponName(suggestion.weapon) +
              ")",
          )}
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
  <div class="plan-setup">
    {@render options(
      "weapon",
      "equipment.weapon",
      ["", ...weaponIds],
      setup.weapon,
      chooseWeapon,
      (id) => (id ? equipmentName(id) : t("common.notSet")),
      suggestion?.weapon,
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
      suggestedAspect,
    )}
    <div class="plan-row">
      <label class="text-[.83rem] font-[650]" for="plan-keepsake"
        >{t("equipment.keepsake")}</label
      >
      <div class="plan-options">
        <NativeSelect id="plan-keepsake" bind:value={setup.keepsake}>
          {#each setupOptions.keepsake as id (id)}
            <option value={id}>{equipmentName(id)}</option>
          {/each}
        </NativeSelect>
        {#if suggestion}
          {@render recommendation(equipmentName(suggestion.keepsake))}
        {/if}
      </div>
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
  <p
    class="mt-[.4rem] text-[.82rem] empty:mt-0 text-muted-foreground"
    role="status"
  >
    {suggestion ? (status ? t(status) : "") : t("openingPlan.everythingIsUnlockedWithThisSetup")}
  </p>
  <div class="plan-actions">
    <Button
      variant="outline"
      size="sm"
      type="button"
      disabled={!suggestion}
      onclick={applySuggestion}
    >
      <Icon name="Sparkles" /> {t("openingPlan.applyRecommendation")}
    </Button>
    <Button type="submit" size="sm" class="ms-auto">{t("openingPlan.startRun")}</Button>
  </div>
</form>

<style lang="postcss">
  @reference "../../style.css";

  .plan-setup {
    @apply rounded-lg border border-border bg-secondary px-2.5 py-0.5;
  }
  .plan-row {
    @apply grid items-center;
    grid-template-columns: 7.3rem minmax(0, 1fr);
    gap: 0.35rem 0.55rem;
    padding: 0.45rem 0;
  }
  .plan-row + .plan-row {
    border-top: 1px solid var(--line);
  }
  .plan-options {
    @apply flex flex-wrap items-center gap-1;
  }
  .plan-row
    :global(.choice-button):has(.plan-mark):not(
      :hover,
      :has(:global(input:checked))
    ) {
    border-color: #806344;
  }
  .plan-option-short {
    display: none;
  }
  .plan-mark {
    display: inline-flex;
    color: var(--gold);
  }
  .plan-setup :global([data-slot="native-select-wrapper"]) {
    width: min(13rem, 100%);
  }
  .plan-actions {
    @apply flex flex-wrap justify-between;
    gap: 0.4rem;
    margin-top: 0.6rem;
  }

  @media (max-width: 460px) {
    .plan-setup {
      @apply px-2;
    }
    .plan-row {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.1rem;
      padding-block: 0.25rem;
    }
    .plan-row :global(.choice-button) {
      padding: 0.15rem 0.3rem;
    }
    .plan-option-full {
      display: none;
    }
    .plan-option-short {
      display: inline;
    }
    .plan-setup :global([data-slot="native-select-wrapper"]) {
      width: min(9rem, 100%);
    }
  }

  @media (max-width: 460px) and (max-height: 480px) {
    .mirror-talent {
      grid-template-columns: 3.5rem minmax(0, 1fr);
    }
    .plan-row {
      padding-block: 0.12rem;
    }
    .plan-row :global(.choice-button) {
      padding: 0.15rem 0.25rem;
      font-size: 0.78rem;
      line-height: 1.15;
    }
    .plan-options {
      gap: 0.2rem;
    }
    .plan-setup :global([data-slot="native-select-wrapper"]) {
      width: min(8rem, 100%);
    }
    .plan-actions {
      margin-top: 0.4rem;
    }
  }
</style>
