<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { untrack } from "svelte";
  import { blockedBySigil } from "../../planner.ts";
  import { matches } from "../catalog/display";
  import { boons, hammerUpgrades } from "../catalog/index.ts";
  import { focus, type Checklist } from "../checklist.svelte";
  import type { Collectible, Reward } from "../domain";
  import Badge from "./Badge.svelte";

  let {
    model,
    encounter,
    close,
  }: { model: Checklist; encounter: Reward; close: () => void } = $props();
  let draft = $state(untrack(() => [...model.offered]));
  let query = $state("");
  let list: HTMLDivElement;
  let hammer = $derived(encounter === "Hammer");
  let entries = $derived.by(() => {
    const pool: Collectible[] =
      encounter === "Hammer"
        ? hammerUpgrades.filter(
            (entry) => entry.weapon === model.progress.weapon,
          )
        : boons.filter((entry) => entry.gods.includes(encounter));
    const visible = pool.filter(
      (entry) => !blockedBySigil(entry, model.held) && matches(entry, query),
    );
    return model.progress.sortOffers
      ? visible.sort((a, b) =>
          a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
        )
      : visible;
  });

  function mark(id: string, checked: boolean) {
    draft = checked ? [...draft, id] : draft.filter((entry) => entry !== id);
  }

  function sort() {
    model.progress.sortOffers = !model.progress.sortOffers;
    model.save();
    list.scrollTop = 0;
  }

  function apply() {
    model.offered = [...draft];
    close();
  }
</script>

<p class="text-muted-foreground">
  Marque {hammer ? "as melhorias" : "as bênçãos"} oferecidas no jogo para comparar
  só essas opções.
</p>
<div class="mt-[.65rem] flex flex-wrap gap-2">
  <Input
    type="search"
    id="offer-search"
    class="flex-[1_1_10rem]"
    aria-label="Buscar nas opções"
    placeholder="Buscar pelo nome"
    bind:value={query}
  />
  <Button
    type="button"
    variant="outline"
    class="aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-primary"
    aria-pressed={model.progress.sortOffers}
    onclick={sort}>Ordem alfabética</Button
  >
</div>
<div
  class="mt-[.65rem] min-h-0 flex-1 overflow-auto overscroll-contain"
  bind:this={list}
>
  {#each entries as entry (entry.id)}
    <label class="option check-control" for={"offer-" + entry.id}>
      <Checkbox
        id={"offer-" + entry.id}
        data-offer={entry.id}
        checked={draft.includes(entry.id)}
        onCheckedChange={(checked) => mark(entry.id, checked)}
      />
      <span>{entry.name}</span><Badge type={entry.type} />
    </label>
  {:else}<p class="empty">Nenhum resultado.</p>{/each}
</div>
<div class="dialog-actions flex-none">
  <Button
    type="button"
    variant="outline"
    disabled={!draft.length}
    onclick={() => {
      draft = [];
      void focus("offer-search");
    }}>Desmarcar todas</Button
  >
  <Button type="button" onclick={apply}
    >{draft.length
      ? "Comparar " + draft.length + (draft.length === 1 ? " opção" : " opções")
      : "Usar sugestões"}</Button
  >
</div>
