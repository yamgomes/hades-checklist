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
  <div class="plan-row" role="group" aria-labelledby={"plan-" + key}>
    <span class="plan-label" id={"plan-" + key}>{label}</span>
    <div class="plan-options">
      {#each choices as id (id)}
        {@const marked = id === recommended}
        {@const text = name(id)}
        <label
          class="plan-option"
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
            <span class="plan-option-full">{text}</span><span
              class="plan-option-short">{shortName(id)}</span
            >
          {:else}{text}{/if}
          {#if marked}
            <span class="plan-mark" title="Recomendado"
              ><Icon name="Sparkles" /><span class="sr-only">
                (recomendado)</span
              ></span
            >
          {/if}
        </label>
      {/each}
      {#if key === "aspect" && suggestion?.weapon && suggestion.weapon !== setup.weapon}
        <span class="plan-recommendation"
          ><Icon name="Sparkles" />
          <span
            ><span class="max-[460px]:max-h-[480px]:sr-only"
              >Recomendado:
            </span>{aspectName(suggestion.aspect)} ({shortWeaponName(
              suggestion.weapon,
            )})</span
          ></span
        >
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
          {#each setupOptions.keepsake as id (id)}<option value={id}
              >{equipmentName(id)}</option
            >{/each}
        </NativeSelect>
        {#if suggestion}
          <span class="plan-recommendation"
            ><Icon name="Sparkles" />
            <span
              ><span class="max-[460px]:max-h-[480px]:sr-only"
                >Recomendado:
              </span>{equipmentName(suggestion.keepsake)}</span
            ></span
          >
        {/if}
      </div>
    </div>
    {@render options(
      "presence",
      "Espelho · 1ª linha",
      setupOptions.presence,
      setup.presence,
      (id) => {
        setup.presence = id;
      },
      equipmentName,
    )}
    {@render options(
      "cast",
      "Espelho · 6ª linha",
      setupOptions.cast,
      setup.cast,
      (id) => {
        setup.cast = id;
      },
      equipmentName,
    )}
  </div>
  <p class="plan-status text-muted-foreground" role="status">
    {suggestion ? status : "Nenhuma recomendação para esta configuração."}
  </p>
  <div class="plan-actions">
    <Button
      variant="outline"
      type="button"
      id="recommend-equipment"
      disabled={!suggestion}
      onclick={applySuggestion}
    >
      <Icon name="Sparkles" /> Aplicar recomendado
    </Button>
    <Button type="submit" id="confirm-new-run"
      >Iniciar tentativa</Button
    >
  </div>
</form>
