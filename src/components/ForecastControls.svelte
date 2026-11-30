<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { targetChance } from "../../planner.ts";
  import { entryName, localizedNameOf, reward } from "../catalog/display";
  import { godIds } from "../catalog/options";
  import type { Boon, Forecast } from "../domain";
  import { formatPercent, t } from "../i18n";
  import ForecastStats from "./ForecastStats.svelte";

  import type { ForecastSelection } from "../forecast-selection.svelte";

  let {
    filter,
    chosenTarget,
    targetOptions,
    forecast,
    isHammer,
    resetScroll,
    showHelp,
  }: {
    filter: ForecastSelection;
    chosenTarget: string;
    targetOptions: Boon[];
    forecast?: Forecast;
    isHammer: boolean;
    resetScroll: () => void;
    showHelp: () => void;
  } = $props();
</script>

<details
  class="mb-2.5 rounded-lg border border-border bg-(--raised) px-2.5 py-2 open:[&>summary]:mb-2 [&_strong]:[color:var(--green)]"
  bind:open={filter.open}
  hidden={isHammer}
>
  <summary class="cursor-pointer text-sm text-primary"
    >{t("forecastControls.testASpecificGod")}
    <span class="text-muted-foreground">{t("forecastControls.optional")}</span
    ></summary
  >
  <div
    class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm [&>[data-slot=native-select-wrapper]]:w-auto [&>[data-slot=native-select-wrapper]]:flex-[1_1_7.5rem]"
  >
    <label for="forecast-god">{t("forecastControls.godToSimulate")}</label>
    <NativeSelect
      id="forecast-god"
      bind:value={filter.god}
      onchange={resetScroll}
    >
      <option value="">{t("forecastControls.selectAGod")}</option>
      {#each godIds as god (god)}<option value={god}>{reward(god)[0]}</option
        >{/each}
    </NativeSelect>
    <Button variant="link" size="sm" type="button" onclick={showHelp}
      >{t("forecastControls.openExplanation")}</Button
    >
  </div>
  <div class="mt-1.5 text-sm" aria-live="polite">
    {#if forecast}
      <span class="text-muted-foreground"
        >{t("forecastControls.currentEstimate")}</span
      >
      <ForecastStats {forecast} />
      {#if chosenTarget}<br />{localizedNameOf(chosenTarget)} -
        <strong>{formatPercent(targetChance(forecast, chosenTarget))}</strong
        >{/if}
    {/if}
  </div>
  <div class="mt-2 text-sm" hidden={!filter.god}>
    <div class="settings">
      <label
        >{t("forecastControls.targetBoon")}
        <NativeSelect bind:value={filter.target} onchange={resetScroll}>
          <option value="">{t("forecastControls.anyMissingBoon")}</option>
          {#each targetOptions as boon (boon.id)}<option value={boon.id}
              >{entryName(boon)}</option
            >{/each}
        </NativeSelect>
      </label>
      <label
        >{t("forecastControls.encounterType")}
        <NativeSelect bind:value={filter.kind} onchange={resetScroll}>
          <option value="">{t("forecastControls.standardEncounter")}</option
          ><option value="trial">{t("forecastControls.trialOfTheGods")}</option>
        </NativeSelect>
      </label>
    </div>
  </div>
</details>
