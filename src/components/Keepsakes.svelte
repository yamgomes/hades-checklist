<script lang="ts">
  import { Card } from "$lib/components/ui/card/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { conditions, gods, keepsakeGods } from "../../data.js";
  import { focus, type Checklist } from "../checklist.svelte";
  import type { RankedKeepsake } from "../domain";
  import { startPlanning, type PanelResult } from "../planning";
  import PlanningStatus from "./PlanningStatus.svelte";
  import Reason from "./Reason.svelte";

  let { model }: { model: Checklist } = $props();
  const keepsakes = Object.keys(keepsakeGods);
  let current = $derived(model.progress.keepsake);
  let spent = $derived(new Set(model.progress.spentKeepsakes));
  let historyOpen = $state(false);
  let result = $state.raw<PanelResult<RankedKeepsake[]>>({ status: "loading" });

  $effect(() => {
    if (!model.inRun || model.pane !== "run-break") return;
    return startPlanning(model.planner, "keepsakes", { ...model.context, current, spent }, value => { result = value; });
  });

  function useGuarantee() {
    model.markKeepsake(current, true);
    historyOpen = true;
    void focus("spent-" + current);
  }
</script>

<Card as="section" class="run-panel keepsake-panel" aria-labelledby="keepsake-heading">
  <h2 id="keepsake-heading">Troca de Keepsake</h2>
  <p class="keepsake-current" id="keepsake-current" tabindex="-1">Equipado no app: {conditions[current] ?? "Outra ou nenhuma"}{spent.has(current) ? " · garantia já usada" : ""}</p>
  <Button variant="link" size="sm" type="button" id="use-current-guarantee" hidden={!keepsakeGods[current] || spent.has(current)}
    onclick={useGuarantee}>Marcar garantia como usada</Button>
  <h3 class="keepsake-swap-heading">Sugestões de troca</h3>
  <div id="keepsake-swaps" aria-busy={result.status === "loading"}>
    <PlanningStatus status={result.status} />
    {#if result.status === "ready"}
      {#each result.value.slice(0, 3) as { keepsake, god, best }, index (keepsake)}
        {#if best}
          <Card as="article" class={["keepsake-swap", { best: index === 0 }]}>
            <h4>{conditions[keepsake]} <span class="text-muted-foreground">· {gods[god][0]}</span></h4>
            <p class="text-muted-foreground">Equipe para atrair {gods[god][0]} e procure <strong>{best.boon.name}</strong>.</p>
            <ul class="reasons"><Reason label="Libera" entries={best.unlocks} /><Reason label="Aproxima" entries={best.advances} /></ul>
            <Button variant="outline" type="button" onclick={() => model.swapKeepsake(keepsake)}>Equipei {conditions[keepsake]}</Button>
          </Card>
        {/if}
      {:else}
        <p class="text-muted-foreground">Nenhuma troca disponível ajuda a avançar a checklist agora.</p>
      {/each}
    {/if}
  </div>
  <details class="keepsake-help">
    <summary>Regras da troca</summary>
    <p class="text-muted-foreground">Libere <b>Keepsake Collection, Regional</b> no House Contractor para usar o mostruário entre regiões. Cada Keepsake olímpico garante uma oferta elegível por tentativa. Um Keepsake retirado só pode ser reequipado na próxima tentativa.</p>
  </details>
  <details id="keepsake-history" bind:open={historyOpen}>
    <summary>Garantias já usadas ou Keepsakes retirados</summary>
    <p class="text-muted-foreground">Marque a garantia quando ela já tiver aparecido no jogo. As trocas registradas aqui marcam automaticamente o Keepsake anterior.</p>
    <div class="keepsake-history-list" id="keepsake-history-list">
      {#each keepsakes as id (id)}
        <label class="check-control" for={"spent-" + id}><Checkbox id={"spent-" + id} checked={spent.has(id)}
          onCheckedChange={checked => model.markKeepsake(id, checked)} /> {conditions[id]}</label>
      {/each}
    </div>
  </details>
</Card>
