<script lang="ts">
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { nameOf, targetChance } from "../../planner.ts";
  import { godIds } from "../catalog/options";
  import { percent, reward } from "../catalog/display";
  import type { Boon, Forecast } from "../domain";
  import ForecastStats from "./ForecastStats.svelte";

  import type { ForecastSelection } from "../forecast-selection.svelte";

  let { filter, chosenTarget, targetOptions, forecast,
    isHammer, resetScroll, showHelp }: {
    filter: ForecastSelection;
    chosenTarget: string; targetOptions: Boon[]; forecast?: Forecast; isHammer: boolean;
    resetScroll: () => void; showHelp: () => void;
  } = $props();
</script>

<details class="offer-forecast" bind:open={filter.open} hidden={isHammer}>
    <summary
      >Testar uma divindade específica <span class="text-muted-foreground"
        >(opcional)</span
      ></summary
    >
    <div class="forecast-controls">
      <label for="forecast-god">Divindade para simular</label>
      <NativeSelect
        id="forecast-god"
        bind:value={filter.god}
        onchange={resetScroll}
      >
        <option value="">Selecione uma divindade</option>
        {#each godIds as god (god)}<option value={god}>{reward(god)[0]}</option
          >{/each}
      </NativeSelect>
      <Button
        variant="link"
        size="sm"
        type="button"
        onclick={showHelp}>Como é calculado</Button
      >
    </div>
    <div class="mt-1.5 text-sm" aria-live="polite">
      {#if forecast}
        <span class="text-muted-foreground">Estimativa atual</span>
        <ForecastStats {forecast} />
        {#if chosenTarget}<br />{nameOf(chosenTarget)} ·
          <strong>{percent.format(targetChance(forecast, chosenTarget))}</strong
          >{/if}
      {/if}
    </div>
    <div
      class="mt-[.45rem] text-[.83rem] [&_p]:mt-[.45rem]"
      hidden={!filter.god}
    >
      <div class="settings">
        <label
          >Bênção-alvo
          <NativeSelect
            bind:value={filter.target}
            onchange={resetScroll}
          >
            <option value="">Qualquer inédita</option>
            {#each targetOptions as boon (boon.id)}<option value={boon.id}
                >{boon.name}</option
              >{/each}
          </NativeSelect>
        </label>
        <label
          >Tipo de encontro
          <NativeSelect
            bind:value={filter.kind}
            onchange={resetScroll}
          >
            <option value="">Encontro normal</option><option value="trial"
              >Trial of the Gods</option
            >
          </NativeSelect>
        </label>
        <label
          >Bônus temporários de raridade
          <NativeSelect
            bind:value={filter.bonus}
            onchange={resetScroll}
          >
            <option value="0">Nenhum</option><option value="10"
              >+10 p.p. · 1 bônus ativo</option
            >
            <option value="20">+20 p.p. · 2 bônus ativos</option><option
              value="30">+30 p.p. · 3 bônus ativos</option
            >
          </NativeSelect>
        </label>
      </div>
      <p class="text-muted-foreground">
        Conte Yarn of Ariadne, Refreshing Nectar e Favor de Caos já ativo que
        valham para a próxima oferta. Ajuste o Espelho e o Pacto em Configuração
        da tentativa.
      </p>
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
