<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { equipmentName, reward } from "../catalog/display";
  import { aspectOptions, rewardIds, weaponIds } from "../catalog/options";
  import type { Checklist } from "../checklist.svelte";
  import Icon from "./Icon.svelte";
  import RadioChoices from "./RadioChoices.svelte";

  let { model }: { model: Checklist } = $props();
  let encounter = $derived(model.encounter);
  let isHammer = $derived(encounter === "Hammer");
</script>

<header class="room-heading mb-[.65rem] border-b border-border pb-[.65rem]">
  <Button
    variant="link"
    size="sm"
    type="button"
    onclick={() => model.backToRoom()}
    >{model.inShop ? "Voltar às ofertas" : "Voltar às portas"}</Button
  >
  {#if !model.inShop}
    <fieldset class="w-full min-w-0">
      <legend class="mb-1 text-[.85rem]">Recompensa do encontro</legend>
      <RadioChoices
        name="encounter-source"
        choices={rewardIds}
        selected={model.selectedReward}
        label={(id) => reward(id)[0]}
        choose={(id) => model.enterEncounter(id)}
      />
    </fieldset>
  {/if}
</header>
{#if encounter}
  {@const [name, icon, accent] = reward(encounter)}
  <div
    class="mb-[.65rem] flex flex-wrap items-center justify-between gap-x-3 gap-y-[.45rem] border-b border-border pb-[.65rem]"
  >
    <div class="flex items-center gap-[.85rem]">
      <span class="god-emblem" aria-hidden="true" style:--god={accent}
        ><Icon name={icon} /></span
      >
      <div>
        <p class="eyebrow">
          {model.inShop ? "Recompensa comprada" : "Encontro atual"}
        </p>
        <h2 class="mt-[.17rem]" id="encounter-heading" tabindex="-1">{name}</h2>
      </div>
    </div>
    <Button
      variant="outline"
      type="button"
      id="open-offers"
      hidden={isHammer && !model.progress.weapon}
      onclick={() => {
        model.dialog = { kind: "offers" };
      }}>Informar opções da tela</Button
    >
  </div>
{/if}
<div
  class="mb-[.85rem] grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-[.6rem] text-[.88rem]"
  hidden={!isHammer}
>
  <label
    >Arma equipada
    <NativeSelect
      id="hammer-weapon"
      value={model.progress.weapon}
      onchange={(event) =>
        model.setSetting("weapon", event.currentTarget.value)}
    >
      <option value="">Selecione a arma</option>
      {#each weaponIds as id (id)}<option value={id}>{equipmentName(id)}</option
        >{/each}
    </NativeSelect>
  </label>
  <label
    >Weapon Aspect
    <NativeSelect
      value={model.progress.aspect}
      onchange={(event) =>
        model.setSetting("aspect", event.currentTarget.value)}
    >
      {#each aspectOptions(model.progress.weapon) as id (id)}<option value={id}
          >{equipmentName(id)}</option
        >{/each}
    </NativeSelect>
  </label>
</div>

<style lang="postcss">
  @reference "../../style.css";
  .god-emblem {
    @apply grid place-items-center aspect-square flex-none;
    width: 2.6rem;
    color: var(--god);
    border: 1px solid color-mix(in srgb, var(--god) 38%, transparent);
    border-radius: 0.65rem;
    background: color-mix(in srgb, var(--god) 12%, var(--panel));
    font-size: 1.25rem;
  }
</style>
