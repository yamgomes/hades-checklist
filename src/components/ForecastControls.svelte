<script lang="ts">
  import { t, formatPercent } from "../i18n";
  import { Button } from "$lib/components/ui/button/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { nameOf, targetChance } from "../../planner.ts";
  import { reward } from "../catalog/display";
  import { godIds } from "../catalog/options";
  import type { Boon, Forecast } from "../domain";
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

<details class="offer-forecast" bind:open={filter.open} hidden={isHammer}>
  <summary
    >{t("forecastControls.testASpecificGod")} <span class="text-muted-foreground"
      >{t("forecastControls.optional")}</span
    ></summary
  >
  <div class="forecast-controls">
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
      <span class="text-muted-foreground">{t("forecastControls.currentEstimate")}</span>
      <ForecastStats {forecast} />
      {#if chosenTarget}<br />{nameOf(chosenTarget)} ·
        <strong>{formatPercent(targetChance(forecast, chosenTarget))}</strong
        >{/if}
    {/if}
  </div>
  <div class="mt-[.45rem] text-[.83rem]" hidden={!filter.god}>
    <div class="settings">
      <label
        >{t("forecastControls.targetBoon")}
        <NativeSelect bind:value={filter.target} onchange={resetScroll}>
          <option value="">{t("forecastControls.anyMissingBoon")}</option>
          {#each targetOptions as boon (boon.id)}<option value={boon.id}
              >{boon.name}</option
            >{/each}
        </NativeSelect>
      </label>
      <label
        >{t("forecastControls.encounterType")}
        <NativeSelect bind:value={filter.kind} onchange={resetScroll}>
          <option value="">{t("forecastControls.standardEncounter")}</option><option value="trial"
            >{t("forecastControls.trialOfTheGods")}</option
          >
        </NativeSelect>
      </label>
    </div>
  </div>
</details>

<style lang="postcss">
  @reference "../../style.css";
  .offer-forecast {
    @apply mb-2.5 rounded-lg border border-border px-2.5 py-2;
    background: #2b222c;
  }
  .offer-forecast summary {
    color: var(--coral);
    cursor: pointer;
    font-size: 0.83rem;
  }
  .offer-forecast[open] summary {
    margin-bottom: 0.45rem;
  }
  .forecast-controls {
    @apply flex items-center flex-wrap;
    gap: 0.25rem 0.55rem;
    font-size: 0.83rem;
  }
  .forecast-controls > :global([data-slot="native-select-wrapper"]) {
    flex: 1 1 7.5rem;
    width: auto;
  }
  .offer-forecast :global(strong) {
    color: var(--green);
  }
</style>
