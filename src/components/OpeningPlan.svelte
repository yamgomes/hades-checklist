<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { untrack } from "svelte";
  import { setupOptions } from "../../data.js";
  import { recommendEquipment } from "../../planner.js";
  import type { AttemptSetup, Checklist } from "../checklist.svelte";
  import type { Weapon } from "../domain";
  import {
    aspectOptions,
    equipmentName,
    isWeapon,
    weaponIds,
  } from "../progress";
  import Icon from "./Icon.svelte";

  let { model, close }: { model: Checklist; close: () => void } = $props();
  const weaponLabels: Record<Weapon, string> = {
    Sword: "Espada",
    Spear: "Lança",
    Shield: "Escudo",
    Bow: "Arco",
    Fists: "Punhos",
    Rail: "Canhão",
  };
  const mirrorTalents = [
    ["presence", "Espelho · 1ª linha"],
    ["cast", "Espelho · 6ª linha"],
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
  let status = $state("");
  let suggestion = $derived(
    recommendEquipment({
      collected: model.collected,
      current: { ...current, presence: setup.presence, cast: setup.cast },
    }),
  );
  let suggestedAspect = $derived(
    suggestion?.weapon === setup.weapon ? suggestion?.aspect : undefined,
  );

  function chooseWeapon(value: string) {
    setup.weapon = isWeapon(value) ? value : "";
    if (!aspectOptions(setup.weapon).includes(setup.aspect)) {
      setup.aspect = setup.weapon ? "Zagreus" : "Other_Aspect";
    }
  }

  function aspectName(id: string) {
    return id === "Other_Aspect"
      ? "Não informado"
      : equipmentName(id).replace(/^Aspect of /, "");
  }

  function shortWeaponName(id: string) {
    return isWeapon(id) ? weaponLabels[id] : "Não definida";
  }

  function applySuggestion() {
    if (!suggestion) return;
    Object.assign(setup, suggestion);
    status = "Equipamento recomendado aplicado.";
  }
</script>

{#snippet recommendation(text: string)}
  <span class="plan-recommendation">
    <Icon name="Sparkles" />
    <span><span class="max-[460px]:max-h-[480px]:sr-only">Recomendado: </span>{text}</span>
  </span>
{/snippet}

{#snippet options(
  key: string,
  label: string,
  choices: readonly string[],
  selected: string,
  choose: (id: string) => void,
  name: (id: string) => string,
  recommended?: string,
  shortName?: (id: string) => string,
)}
  <div class="plan-row" class:mirror-talent={key === "presence" || key === "cast"} role="group" aria-labelledby={"plan-" + key}>
    <span class="plan-label" id={"plan-" + key}>{label}</span>
    <div class="plan-options">
      {#each choices as id (id)}
        {@const marked = id === recommended}
        {@const text = name(id)}
        <label
          class="choice-button plan-option"
          class:recommended={marked}
          title={shortName ? text : undefined}
        >
          <input
            type="radio"
            name={"plan-" + key}
            value={id}
            checked={id === selected}
            onchange={() => choose(id)}
          />
          {#if shortName}
            <span class="plan-option-full">{text}</span>
            <span class="plan-option-short">{shortName(id)}</span>
          {:else}{text}{/if}
          {#if marked}
            <span class="plan-mark" title="Recomendado">
              <Icon name="Sparkles" /><span class="sr-only">(recomendado)</span>
            </span>
          {/if}
        </label>
      {/each}
      {#if key === "aspect" && suggestion?.weapon && suggestion.weapon !== setup.weapon}
        {@render recommendation(aspectName(suggestion.aspect) + " (" + shortWeaponName(suggestion.weapon) + ")")}
      {/if}
    </div>
  </div>
{/snippet}

<form
  onchange={() => {
    status = "";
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
      "Arma",
      ["", ...weaponIds],
      setup.weapon,
      chooseWeapon,
      (id) => (id ? equipmentName(id) : "Não definida"),
      suggestion?.weapon,
      shortWeaponName,
    )}
    {@render options(
      "aspect",
      "Aspecto",
      aspectOptions(setup.weapon),
      setup.aspect,
      (id) => {
        setup.aspect = id;
      },
      aspectName,
      suggestedAspect,
    )}
    <div class="plan-row">
      <label class="plan-label" for="plan-keepsake">Keepsake</label>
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
      {@render options(key, label, setupOptions[key], setup[key], (id) => { setup[key] = id; }, equipmentName)}
    {/each}
  </div>
  <p class="plan-status text-muted-foreground" role="status">
    {suggestion ? status : "Nenhuma recomendação para esta configuração."}
  </p>
  <div class="plan-actions">
    <Button
      variant="outline"
      size="sm"
      type="button"
      disabled={!suggestion}
      onclick={applySuggestion}
    >
      <Icon name="Sparkles" /> Aplicar recomendado
    </Button>
    <Button type="submit" size="sm" class="ms-auto">Iniciar tentativa</Button>
  </div>
</form>

<style lang="postcss">
  @reference "../../style.css";

  .plan-setup { @apply rounded-lg border border-border bg-secondary px-2.5 py-0.5; }
  .plan-row { @apply grid items-center; grid-template-columns: 7.3rem minmax(0, 1fr); gap: .35rem .55rem; padding: .45rem 0; }
  .plan-row + .plan-row { border-top: 1px solid var(--line); }
  .plan-label { font-size: .83rem; font-weight: 650; }
  .plan-options { @apply flex flex-wrap items-center gap-1; }
  .plan-option.recommended:not(:hover, :has(input:checked)) { border-color: #806344; }
  .plan-option-short { display: none; }
  .plan-mark { display: inline-flex; color: var(--gold); }
  .plan-recommendation { @apply inline-flex items-center gap-1; color: var(--gold); font-size: .8rem; }
  .plan-setup :global([data-slot="native-select-wrapper"]) { width: min(13rem, 100%); }
  .plan-status { margin-top: .4rem; font-size: .82rem; }
  .plan-status:empty { margin-top: 0; }
  .plan-actions { @apply flex flex-wrap justify-between; gap: .4rem; margin-top: .6rem; }

  @media (max-width: 460px) {
    .plan-setup { @apply px-2; }
    .plan-row { grid-template-columns: minmax(0, 1fr); gap: .1rem; padding-block: .25rem; }
    .plan-option { padding: .15rem .3rem; }
    .plan-option-full { display: none; }
    .plan-option-short { display: inline; }
    .plan-setup :global([data-slot="native-select-wrapper"]) { width: min(9rem, 100%); }
  }

  @media (max-width: 460px) and (max-height: 480px) {
    .mirror-talent { grid-template-columns: 3.5rem minmax(0, 1fr); }
    .plan-row { padding-block: .12rem; }
    .plan-option { padding: .15rem .25rem; font-size: .78rem; line-height: 1.15; }
    .plan-options { gap: .2rem; }
    .plan-setup :global([data-slot="native-select-wrapper"]) { width: min(8rem, 100%); }
    .plan-actions { margin-top: .4rem; }
  }
</style>
