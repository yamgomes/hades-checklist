<script lang="ts">
  import { tick } from "svelte";
  import { boons, hammerUpgrades, weapons } from "../../data.js";
  import { focus, type Checklist } from "../checklist.svelte";
  import type { Collectible, Weapon } from "../domain";
  import { godNames, matches, reward, weaponIds } from "../progress";
  import Badge from "./Badge.svelte";

  let { model }: { model: Checklist } = $props();
  let query = $state("");
  let all = $state(false);
  let category = $state("");
  let weapon = $state<Weapon | "">("");
  let status = $state("");
  let listElement: HTMLDivElement;
  let god = $derived(model.progress.catalogGod);
  let hammer = $derived(god === "Hammer");
  let wasHammer: boolean | undefined;
  let scoped = $derived(
    hammer
      ? hammerUpgrades.filter((entry) => !weapon || entry.weapon === weapon)
      : boons.filter(
          (entry) =>
            (all || (god !== "Hammer" && entry.gods.includes(god))) &&
            (!category || category === entry.type),
        ),
  );
  let visible = $derived(
    scoped.filter(
      (entry) =>
        (!status || (status === "done") === model.collected.has(entry.id)) &&
        matches(entry, query),
    ),
  );
  let counted = $derived(hammer ? scoped : visible);
  let count = $derived(
    counted.filter((entry) => model.collected.has(entry.id)).length,
  );
  let scope = $derived(
    hammer
      ? weapon
        ? weapons[weapon].name
        : "Todas as armas"
      : all
        ? "Todas as divindades"
        : reward(god)[0],
  );
  const slots = {
    Attack: "Ataque",
    Special: "Especial",
    Cast: "Arremesso",
    Dash: "Esquiva",
    Call: "Chamado",
  };
  const groups = weaponIds.map((id) => ({
    id,
    entries: hammerUpgrades.filter((entry) => entry.weapon === id),
  }));

  $effect(() => {
    // A divindade selecionada reinicia a rolagem. A troca de categoria reinicia busca e progresso.
    const nextHammer = god === "Hammer";
    if (wasHammer !== undefined && nextHammer !== wasHammer) {
      query = "";
      status = "";
    }
    wasHammer = nextHammer;
    listElement.scrollTop = 0;
  });

  async function collect(id: string, checked: boolean) {
    model.setCollected(id, checked);
    await tick();
    const control = listElement.querySelector<HTMLInputElement>(
      '[data-collected="' + CSS.escape(id) + '"]',
    );
    if (control) control.focus();
    else void focus("status");
  }
</script>

{#snippet row(entry: Collectible)}
  <div class="boon-row" class:collected={model.collected.has(entry.id)}>
    <label class="check-control boon-label">
      <input
        type="checkbox"
        data-collected={entry.id}
        checked={model.collected.has(entry.id)}
        onchange={(event) => collect(entry.id, event.currentTarget.checked)}
      />
      <span
        ><strong>{entry.name}</strong><small
          >{godNames(entry)}{entry.slot ? " · " + slots[entry.slot] : ""}</small
        ></span
      >
    </label>
    <Badge type={entry.type} />
    <button
      type="button"
      class="text-button detail-button"
      aria-label={"Detalhes de " + entry.name}
      onclick={() => {
        model.dialog = { kind: "detail", entry };
      }}>Detalhes</button
    >
  </div>
{/snippet}

<div id="home-view" hidden={model.inRun}>
  <section class="catalog" id="catalog" aria-labelledby="catalog-heading">
    <div class="catalog-heading">
      <div><h2 id="catalog-heading" tabindex="-1">{god}</h2></div>
      <label class="check-control" id="god-filter" hidden={hammer}
        ><input type="checkbox" id="all-gods" bind:checked={all} /> Todas as divindades</label
      >
    </div>
    <div class="catalog-controls">
      <input
        type="search"
        id="search"
        aria-label={hammer ? "Buscar melhoria do martelo" : "Buscar bênção"}
        placeholder={hammer
          ? "Buscar melhoria pelo nome"
          : "Buscar bênção pelo nome"}
        bind:value={query}
      />
      <select
        id="category"
        aria-label="Tipo de bênção"
        hidden={hammer}
        bind:value={category}
      >
        <option value="">Todas as bênçãos</option><option value="normal"
          >Comuns</option
        ><option value="legendary">Lendárias</option><option value="duo"
          >Duplas</option
        >
      </select>
      <select
        id="status"
        aria-label="Filtrar por progresso"
        bind:value={status}
      >
        <option value="">Qualquer progresso</option><option value="missing"
          >Faltantes</option
        ><option value="done">Coletadas</option>
      </select>
      <select
        id="catalog-weapon"
        aria-label="Filtrar melhorias por arma"
        hidden={!hammer}
        bind:value={weapon}
      >
        <option value="">Todas as armas</option>
        {#each weaponIds as id (id)}<option value={id}
            >{weapons[id].name}</option
          >{/each}
      </select>
    </div>
    <p class="muted" id="catalog-count">
      {scope} · {count} de {counted.length} coletadas
    </p>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (A lista é rolável pelo teclado.) -->
    <div
      id="catalog-list"
      role="region"
      aria-labelledby="catalog-heading"
      tabindex="0"
      bind:this={listElement}
    >
      {#if !visible.length}
        <p class="empty">
          Nenhuma {hammer ? "melhoria" : "bênção"} corresponde a esses filtros.
        </p>
      {:else if hammer}
        {#each groups as { id, entries } (id)}
          {@const upgrades = visible.filter(
            (entry) => entry.type === "hammer" && entry.weapon === id,
          )}
          {#if upgrades.length}
            <section class="weapon-checklist" aria-labelledby={"weapon-" + id}>
              <div class="weapon-checklist-heading">
                <h3 id={"weapon-" + id}>{weapons[id].name}</h3>
                <span class="muted"
                  >{entries.filter((entry) => model.collected.has(entry.id))
                    .length}/{entries.length} coletadas</span
                >
              </div>
              <div>
                {#each upgrades as entry (entry.id)}{@render row(entry)}{/each}
              </div>
            </section>
          {/if}
        {/each}
      {:else}
        {#each visible as entry (entry.id)}{@render row(entry)}{/each}
      {/if}
    </div>
  </section>
</div>
