<script lang="ts">
  import { t, formatPercent } from "../i18n";
  import type { Forecast } from "../domain";

  let { forecast, showCore }: { forecast: Forecast; showCore?: boolean } =
    $props();
</script>

<strong>{formatPercent(forecast.chance)}</strong> {t("forecastStats.missingBoonChance", { count: forecast.options })}
<span class="whitespace-nowrap"
  >· {forecast.fresh}/{forecast.eligible} {t("forecastStats.inThePoolWithoutSwaps")}</span
>
{#if showCore ?? forecast.coreChance > 0}
  <span class="whitespace-nowrap"
    >· <strong>{formatPercent(forecast.coreChance)}</strong> {t("forecastStats.chanceOfAMissingCoreBoon")}</span
  >
{/if}
{#if forecast.specialChance}
  <span class="whitespace-nowrap"
    >· <strong>{formatPercent(forecast.specialChance)}</strong> {t("forecastStats.chanceOfAMissingLegendaryOr")}</span
  >
{/if}
