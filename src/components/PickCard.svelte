<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { nameOf, targetChance } from "../../planner.ts";
  import { percent } from "../catalog/display";
  import type { Checklist } from "../checklist.svelte";
  import type { Forecast, Pick } from "../domain";
  import Badge from "./Badge.svelte";
  import ForecastStats from "./ForecastStats.svelte";
  import Icon from "./Icon.svelte";
  import Reason from "./Reason.svelte";

  let {
    model,
    pick,
    forecast,
    target,
    highlighted,
  }: {
    model: Checklist;
    pick: Pick;
    forecast?: Forecast;
    target: string;
    highlighted: boolean;
  } = $props();
  let {
    boon,
    fresh,
    unlocks = [],
    advances = [],
    loses,
    delays = [],
    blockedPaths = [],
    replaces,
    needsSwap = [],
    nextOffer,
    futureOffer,
  } = $derived(pick);
  let inRun = $derived(model.progress.run.includes(boon.id));
  let blocked = $derived([...loses, ...blockedPaths]);
  let approaching = $derived(
    advances.filter((entry) => !needsSwap.includes(entry)),
  );
  let blockerLabel = $derived(
    "Bloqueia " +
      blocked.length +
      (boon.type === "hammer"
        ? blocked.length === 1
          ? " melhoria"
          : " melhorias"
        : blocked.length === 1
          ? " bênção agora"
          : " bênçãos agora"),
  );
  let changed = $derived(
    forecast && nextOffer ? changedCore(forecast, nextOffer, target) : [],
  );

  function changedCore(before: Forecast, after: Forecast, target: string) {
    return [
      ...new Map(
        [...before.targets, ...after.targets].map(({ boon }) => [
          boon.id,
          boon,
        ]),
      ).values(),
    ].filter(
      (entry) =>
        entry.slot &&
        entry.id !== target &&
        percent.format(targetChance(before, entry.id)) !==
          percent.format(targetChance(after, entry.id)),
    );
  }
</script>

<article class="pick">
  <div class="grid min-w-0 gap-[.3rem]">
    <div class="pick-top">
      <h5>
        <Button
          variant="link"
          size="sm"
          class="title-button"
          type="button"
          onclick={() => {
            model.dialog = { kind: "detail", entry: boon };
          }}>{boon.name}</Button
        >
      </h5>
      <Badge type={boon.type} />
      <span
        class={["text-[.86rem]", fresh ? "text-gold" : "text-muted-foreground"]}
        >{fresh
          ? "Falta na coleção"
          : inRun
            ? "Já está na tentativa"
            : "Já coletada"}</span
      >
    </div>
    {#if replaces}<p class="text-[.86rem] text-gold">
        <Icon name="Repeat2" /> Substituiria “{replaces.name}” em {boon.slot}.
      </p>
    {:else if needsSwap.length}<p class="text-[.86rem] text-gold">
        <strong class="mr-[.18rem]">Ocupa {boon.slot}</strong>
      </p>{/if}
    {#if unlocks.length || approaching.length || blocked.length || delays.length || needsSwap.length}
      <ul class="reasons">
        <Reason label="Libera" entries={unlocks} />
        <Reason label="Aproxima" entries={approaching} />
        <Reason label={blockerLabel} entries={blocked} />
        <Reason
          label={"Atrasa " +
            delays.length +
            (delays.length === 1 ? " bênção" : " bênçãos")}
          entries={delays}
        />
        <Reason label="Pode exigir troca para buscar" entries={needsSwap} />
      </ul>
    {:else if !fresh}<p class="text-[.86rem] text-muted-foreground">
        Sem avanço na checklist com as recompensas ativas.
      </p>{/if}
    {#if futureOffer}
      <p class="pick-forecast">
        Média por oferta olímpica após escolher esta bênção
        <strong>{percent.format(futureOffer.chance)}</strong> de uma inédita
        {#if futureOffer.specialChance}
          · <strong>{percent.format(futureOffer.specialChance)}</strong> de uma Lendária
          ou Dupla inédita
        {/if}
      </p>
    {:else if forecast && nextOffer}
      <div class="pick-forecast">
        <p>
          <span class="text-muted-foreground">Se pegar esta</span>
          <ForecastStats
            forecast={nextOffer}
            showCore={forecast.coreChance > 0 || nextOffer.coreChance > 0}
          />
        </p>
        {#if target}<p>
            {nameOf(target)} · {percent.format(targetChance(forecast, target))} →
            <strong>{percent.format(targetChance(nextOffer, target))}</strong>
          </p>{/if}
        {#if changed.length}
          <details>
            <summary class="cursor-pointer text-primary"
              >Chances por bênção core</summary
            >
            <ul class="mt-1 list-disc pl-[1.15rem]">
              {#each changed as entry (entry.id)}
                <li class="mb-[.2rem]">
                  {entry.name} · {percent.format(
                    targetChance(forecast, entry.id),
                  )} →
                  <strong
                    >{percent.format(targetChance(nextOffer, entry.id))}</strong
                  >
                </li>
              {/each}
            </ul>
          </details>
        {/if}
      </div>
    {/if}
  </div>
  <Button
    variant={highlighted ? "default" : "outline"}
    class="self-center"
    type="button"
    data-pick={boon.id}
    onclick={() => model.pick(boon)}
    >{inRun ? "Confirmar escolha" : "Peguei esta"}</Button
  >
</article>

<style>
  .pick-forecast {
    font-size: 0.83rem;
  }
  .pick-forecast :global(strong) {
    color: var(--green);
  }
  .pick-forecast {
    padding-top: 0.35rem;
    border-top: 1px solid var(--line);
  }
  .pick {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    gap: 0.75rem;
    padding: 0.75rem 0.85rem;
  }
  .pick-top {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.55rem;
    align-items: center;
  }
  .pick-top h5 {
    margin: 0;
    font: 500 1.25rem var(--serif);
  }
  .pick-top :global(.title-button) {
    color: var(--text);
    font: inherit;
    text-align: left;
  }

  @media (max-width: 460px) {
    .pick {
      grid-template-columns: 1fr;
      gap: 0.45rem;
    }
    .pick :global(.pick-button) {
      justify-self: start;
    }
  }
</style>
