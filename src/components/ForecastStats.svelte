<script lang="ts">
  import { percent } from "../catalog/display";
  import type { Forecast } from "../domain";

  let { forecast, showCore }: { forecast: Forecast; showCore?: boolean } =
    $props();
</script>

<strong>{percent.format(forecast.chance)}</strong> de ao menos uma inédita
disponível em {forecast.options}
{forecast.options === 1 ? "opção" : "opções"}
<span class="whitespace-nowrap"
  >· {forecast.fresh}/{forecast.eligible} no grupo sem trocas</span
>
{#if showCore ?? forecast.coreChance > 0}
  <span class="whitespace-nowrap"
    >· <strong>{percent.format(forecast.coreChance)}</strong> de core inédita</span
  >
{/if}
{#if forecast.specialChance}
  <span class="whitespace-nowrap"
    >· <strong>{percent.format(forecast.specialChance)}</strong> de Lendária/Dupla
    inédita</span
  >
{/if}
