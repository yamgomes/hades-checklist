<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { nameOf, targetChance } from "../../planner.js";
  import type { Checklist } from "../checklist.svelte";
  import type { Forecast, Pick } from "../domain";
  import { percent } from "../progress";
  import Badge from "./Badge.svelte";
  import ForecastStats from "./ForecastStats.svelte";
  import Icon from "./Icon.svelte";
  import Reason from "./Reason.svelte";

  let { model, pick, forecast, target, highlighted }: {
    model: Checklist; pick: Pick; forecast?: Forecast; target: string; highlighted: boolean;
  } = $props();
  let { boon, fresh, unlocks = [], advances = [], loses, delays = [], blockedPaths = [], replaces, needsSwap = [], nextOffer, futureOffer } = $derived(pick);
  let inRun = $derived(model.progress.run.includes(boon.id));
  let blocked = $derived([...loses, ...blockedPaths]);
  let approaching = $derived(advances.filter(entry => !needsSwap.includes(entry)));
  let blockerLabel = $derived("Bloqueia " + blocked.length + (boon.type === "hammer"
    ? blocked.length === 1 ? " melhoria" : " melhorias"
    : blocked.length === 1 ? " bênção agora" : " bênçãos agora"));
  let changed = $derived(forecast && nextOffer ? changedCore(forecast, nextOffer, target) : []);

  function changedCore(before: Forecast, after: Forecast, target: string) {
    return [...new Map([...before.targets, ...after.targets].map(({ boon }) => [boon.id, boon])).values()].filter(entry =>
      entry.slot && entry.id !== target &&
      percent.format(targetChance(before, entry.id)) !== percent.format(targetChance(after, entry.id)));
  }
</script>

<article class="pick">
  <div class="pick-copy">
    <div class="pick-top">
      <h5><Button variant="link" size="sm" class="title-button" type="button" onclick={() => { model.dialog = { kind: "detail", entry: boon }; }}>{boon.name}</Button></h5>
      <Badge type={boon.type} />
      <span class="fresh" class:is-new={fresh}>{fresh ? "Falta na coleção" : inRun ? "Já está na tentativa" : "Já coletada"}</span>
    </div>
    {#if replaces}<p class="slot-impact"><Icon name="Repeat2" /> Substituiria “{replaces.name}” em {boon.slot}.</p>
    {:else if needsSwap.length}<p class="slot-impact"><strong>Ocupa {boon.slot}</strong></p>{/if}
    {#if unlocks.length || approaching.length || blocked.length || delays.length || needsSwap.length}
      <ul class="reasons">
        <Reason label="Libera" entries={unlocks} />
        <Reason label="Aproxima" entries={approaching} />
        <Reason label={blockerLabel} entries={blocked} />
        <Reason label={"Atrasa " + delays.length + (delays.length === 1 ? " bênção" : " bênçãos")} entries={delays} />
        <Reason label="Pode exigir troca para buscar" entries={needsSwap} />
      </ul>
    {:else if !fresh}<p class="fresh">Sem avanço na checklist com as recompensas ativas.</p>{/if}
    {#if futureOffer}
      <p class="pick-forecast">
        Média por oferta olímpica após escolher esta bênção
        <strong>{percent.format(futureOffer.chance)}</strong> de uma inédita
        {#if futureOffer.specialChance}
          · <strong>{percent.format(futureOffer.specialChance)}</strong> de uma Lendária ou Dupla inédita
        {/if}
      </p>
    {:else if forecast && nextOffer}
      <div class="pick-forecast">
        <p><span class="text-muted-foreground">Se pegar esta</span> <ForecastStats forecast={nextOffer} showCore={forecast.coreChance > 0 || nextOffer.coreChance > 0} /></p>
        {#if target}<p>{nameOf(target)} · {percent.format(targetChance(forecast, target))} → <strong>{percent.format(targetChance(nextOffer, target))}</strong></p>{/if}
        {#if changed.length}
          <details class="forecast-targets">
            <summary>Chances por bênção core</summary>
            <ul>
              {#each changed as entry (entry.id)}
                <li>{entry.name} · {percent.format(targetChance(forecast, entry.id))} → <strong>{percent.format(targetChance(nextOffer, entry.id))}</strong></li>
              {/each}
            </ul>
          </details>
        {/if}
      </div>
    {/if}
  </div>
  <Button variant={highlighted ? "default" : "outline"} class="pick-button" type="button" data-pick={boon.id} onclick={() => model.pick(boon)}>{inRun ? "Confirmar escolha" : "Peguei esta"}</Button>
</article>

<style>
  .pick-forecast { font-size: .83rem; }
  .pick-forecast :global(strong) { color: var(--green); }
  .pick-forecast { padding-top: .35rem; border-top: 1px solid var(--line); }
  .forecast-targets summary { color: var(--coral); cursor: pointer; }
  .forecast-targets ul { list-style: disc; margin: .25rem 0 0; padding-left: 1.15rem; }
  .forecast-targets li { margin-bottom: .2rem; }
  .pick { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: .75rem; padding: .75rem .85rem; }
  .pick-copy { display: grid; gap: .3rem; min-width: 0; }
  .pick-top { display: flex; flex-wrap: wrap; gap: .25rem .55rem; align-items: center; }
  .pick-top h5 { margin: 0; font: 500 1.25rem var(--serif); }
  .pick-top :global(.title-button) { color: var(--text); font: inherit; text-align: left; }
  .fresh { color: var(--muted); font-size: .86rem; }
  .is-new { color: var(--gold); }
  .slot-impact { color: var(--gold); font-size: .86rem; }
  .slot-impact strong { margin-right: .18rem; }
  .pick :global(.pick-button) { align-self: center; }

  @media (max-width: 460px) {
    .pick { grid-template-columns: 1fr; gap: .45rem; }
    .pick :global(.pick-button) { justify-self: start; }
  }
</style>
