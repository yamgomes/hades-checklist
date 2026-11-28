<script lang="ts">
  import type { Forecast } from "../domain";
  import { percent } from "../progress";

  let { forecast, showCore }: { forecast: Forecast; showCore?: boolean } = $props();
</script>

<strong>{percent.format(forecast.chance)}</strong> de ao menos uma inédita disponível em {forecast.options} {forecast.options === 1 ? "opção" : "opções"}
<span class="forecast-pool">· {forecast.fresh}/{forecast.eligible} no grupo sem trocas</span>
{#if showCore ?? forecast.coreChance > 0}
  <span class="forecast-core">· <strong>{percent.format(forecast.coreChance)}</strong> de core inédita</span>
{/if}
{#if forecast.specialChance}
  <span class="forecast-core">· <strong>{percent.format(forecast.specialChance)}</strong> de Lendária/Dupla inédita</span>
{/if}

<style>
  .forecast-pool, .forecast-core { white-space: nowrap; }
</style>
