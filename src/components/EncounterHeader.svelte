<script lang="ts">
  import { t } from "../i18n";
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

<header class="room-heading mb-3 border-b border-border pb-3">
  <Button
    variant="outline"
    size="lg"
    type="button"
    onclick={() => model.backToRoom()}
  >
    <Icon name="ArrowLeft" />
    {model.inShop
      ? t("encounterHeader.backToOffers")
      : t("encounterHeader.backToDoors")}
  </Button>
  {#if !model.inShop}
    <fieldset class="w-full min-w-0">
      <legend class="mb-1 text-sm"
        >{t("encounterHeader.encounterReward")}</legend
      >
      <RadioChoices
        name="encounter-source"
        choices={rewardIds}
        selected={model.selectedReward}
        label={(id) => reward(id)[0]}
        choose={(id) => model.enterEncounter(id)}
      >
        {#snippet option(id)}
          {@const [name, icon, accent] = reward(id)}
          <span class="inline-flex text-base text-god" style:--god={accent}>
            <Icon name={icon} />
          </span>
          <span>{name}</span>
        {/snippet}
      </RadioChoices>
    </fieldset>
  {/if}
</header>
{#if encounter}
  {@const [name, icon, accent] = reward(encounter)}
  <div
    class="reward-heading mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-god px-2 py-3"
    style:--god={accent}
  >
    <div class="flex items-center gap-3">
      <span
        class="codex-emblem grid size-10 flex-none place-items-center text-xl"
        aria-hidden="true"><Icon name={icon} /></span
      >
      <div>
        <p class="eyebrow">
          {model.inShop
            ? t("encounterHeader.purchasedReward")
            : t("encounterHeader.currentEncounter")}
        </p>
        <h2 class="mt-0.5 text-god" id="encounter-heading" tabindex="-1">
          {name}
        </h2>
      </div>
    </div>
    <Button
      variant="outline"
      type="button"
      id="open-offers"
      hidden={isHammer && !model.progress.weapon}
      onclick={() => {
        model.dialog = { kind: "offers" };
      }}>{t("encounterHeader.enterOptionsFromTheGame")}</Button
    >
  </div>
{/if}
<div
  class="mb-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2 text-sm"
  hidden={!isHammer}
>
  <label
    >{t("equipment.equippedWeapon")}
    <NativeSelect
      id="hammer-weapon"
      value={model.progress.weapon}
      onchange={(event) =>
        model.setSetting("weapon", event.currentTarget.value)}
    >
      <option value="">{t("encounterHeader.selectAWeapon")}</option>
      {#each weaponIds as id (id)}<option value={id}>{equipmentName(id)}</option
        >{/each}
    </NativeSelect>
  </label>
  <label
    >{t("equipment.weaponAspect")}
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
