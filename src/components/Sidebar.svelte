<script lang="ts">
  import { Card } from "$lib/components/ui/card/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Progress as CollectionProgress } from "$lib/components/ui/progress/index.js";
  import { boons, hammerUpgrades } from "../../data.js";
  import { focus, type Checklist } from "../checklist.svelte";
  import type { Progress } from "../domain";
  import { exportProgress, parseBackup, reward, rewardIds } from "../progress";
  import Icon from "./Icon.svelte";

  let { model }: { model: Checklist } = $props();
  const entries = rewardIds.map(id => ({
    id, info: reward(id),
    list: id === "Hammer" ? hammerUpgrades : boons.filter(boon => boon.gods.includes(id))
  }));
  const total = boons.length;
  let collected = $derived(boons.filter(boon => model.collected.has(boon.id)).length);
  let fileInput: HTMLInputElement;
  let pending = $state<Progress>();
  let error = $state("");
  let reading = $state(false);

  async function preview(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    pending = undefined;
    error = "";
    reading = true;
    try { pending = parseBackup(await file.text()); }
    catch { error = "Não foi possível ler este backup. Selecione um JSON exportado pelo app."; }
    finally {
      reading = false;
      void focus(pending ? "confirm-backup" : "choose-backup");
    }
  }

  function closePreview() {
    pending = undefined;
    error = "";
    void focus("choose-backup");
  }

  function confirm() {
    if (!pending) return;
    if (model.importProgress(pending)) closePreview();
    else error = "Não foi possível gravar o backup. O progresso atual foi preservado.";
  }
</script>

<aside class="sidebar">
  <a class="brand" href="./" aria-label="Códice das Bênçãos, início">
    <span class="brand-mark" aria-hidden="true"><Icon name="BookOpen" /></span>
    <span><strong>CÓDICE</strong><small>HADES I</small></span>
  </a>
  <Card class="side-progress">
    <div class="eyebrow collection-heading">Sua coleção</div>
    <div class="progress-count" id="progress-count"><strong>{collected}</strong> <span>/ {total}</span> <span class="percent">{Math.round(collected / total * 100)}%</span></div>
    <CollectionProgress id="progress" max={total} value={collected} aria-label="Progresso da coleção" class="mt-2.5 h-1.5 max-sm:mt-1" />
  </Card>
  <div class="eyebrow god-heading" id="god-heading">Divindades e martelo</div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (A lista é rolável pelo teclado.) -->
  <nav id="gods" aria-labelledby="god-heading" tabindex="0">
    {#each entries as { id, info: [name, icon, accent], list } (id)}
      <Button type="button" variant="ghost" class="god-button" data-god={id} style={"--god: " + accent}
        aria-pressed={model.progress.catalogGod === id} onclick={() => model.selectCatalog(id)}>
        <Icon name={icon} class="god-icon" /><span>{name}</span>
        <span class="god-count">{list.filter(entry => model.collected.has(entry.id)).length}/{list.length}</span>
      </Button>
    {/each}
  </nav>
  <details class="backup-menu">
    <summary>Dados locais</summary>
    <p class="storage" id="storage">{model.storageAvailable ? "Progresso salvo no navegador" : "Armazenamento indisponível nesta sessão"}</p>
    <div class="backup-actions" aria-label="Backup do progresso" role="group">
      <Button variant="link" size="sm" type="button" id="export-progress" onclick={() => exportProgress(model.progress)}>Exportar progresso</Button>
      <Button variant="link" size="sm" type="button" id="choose-backup" disabled={reading} onclick={() => fileInput.click()}>Importar progresso</Button>
      <input type="file" id="backup-file" accept=".json,application/json" bind:this={fileInput} onchange={preview} hidden>
      <p id="backup-error" role="status" hidden={!error}>{error}</p>
      {#if pending}
        <div id="backup-preview">
          <p id="backup-summary">O arquivo contém {pending.collected.length} itens coletados e {pending.run.length} recompensas ativas. Substituir o progresso neste dispositivo?</p>
          <Button variant="link" size="sm" type="button" id="confirm-backup" onclick={confirm}>Substituir progresso</Button>
          <Button variant="link" size="sm" type="button" id="cancel-backup" onclick={closePreview}>Cancelar</Button>
        </div>
      {/if}
    </div>
  </details>
</aside>

<style>
  .sidebar { display: flex; flex-direction: column; gap: .8rem; min-height: 0; background: var(--sidebar); border-right: 1px solid var(--line); padding: 1rem .8rem; }
  .brand { display: flex; align-items: center; gap: .75rem; text-decoration: none; color: var(--text); margin: 0 .35rem; }
  .brand-mark { display: grid; place-items: center; width: 2.5rem; aspect-ratio: 1; color: var(--coral); background: #442a33; border: 1px solid #74444e; border-radius: .6rem; font-size: 1.5rem; }
  .brand strong { font-family: var(--serif); font-size: 1.2rem; font-weight: 700; letter-spacing: .14em; display: block; line-height: 1.15; }
  .brand small { color: var(--muted); letter-spacing: .22em; font-size: .75rem; }
  .sidebar :global(.side-progress) { padding: .65rem .75rem; border: 1px solid var(--line); border-radius: .75rem; background: #261d27; }
  .progress-count { display: flex; align-items: baseline; gap: .26rem; color: var(--muted); margin: .25rem 0; font-variant-numeric: tabular-nums; }
  .progress-count strong { color: var(--text); font: 1.9rem var(--serif); }
  .percent { margin-left: auto; font-size: .875rem; color: var(--coral); }
  .god-heading { margin: .35rem 0 -.55rem .35rem; }
  #gods { display: grid; gap: .18rem; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: .2rem; }
  #gods :global(.god-button) { display: grid; grid-template-columns: 1.55rem 1fr auto; align-items: center; gap: .55rem; text-align: left; width: 100%; padding: .38rem .55rem; border: 1px solid transparent; border-radius: .55rem; background: transparent; font-size: .94rem; }
  #gods :global(.god-button:hover), #gods :global(.god-button[aria-pressed="true"]) { background: #362631; border-color: #624651; }
  #gods :global(.god-button[aria-pressed="true"]) { box-shadow: inset 2px 0 var(--god); }
  #gods :global(.god-button .god-icon) { justify-self: center; }
  .god-count { color: var(--muted); font-size: .78rem; font-variant-numeric: tabular-nums; }
  .backup-menu { margin-top: auto; padding: .35rem .35rem 0; border-top: 1px solid var(--line); }
  .backup-menu summary { color: var(--muted); cursor: pointer; font-size: .85rem; }
  .storage { margin: .35rem .5rem 0; color: var(--muted); font-size: .8rem; }
  .backup-actions { display: flex; flex-wrap: wrap; gap: .3rem .75rem; margin: .35rem .5rem 0; }
  .backup-actions p { color: var(--muted); font-size: .8rem; }
  #backup-preview { flex-basis: 100%; }
  #backup-preview :global(button) { margin-right: .5rem; }
  #backup-error { color: var(--coral); }

  @media (max-width: 640px) {
    .sidebar { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: .25rem .55rem; max-height: 40dvh; padding: .4rem .55rem; border-right: 0; border-bottom: 1px solid var(--line); overflow: auto; overscroll-behavior: contain; }
    .brand { margin: 0; gap: .35rem; }
    .brand-mark { width: 1.75rem; font-size: 1.05rem; }
    .brand strong { font-size: .8rem; }
    .brand small { display: none; }
    .sidebar :global(.side-progress) { padding: .2rem .4rem; }
    .collection-heading, .god-heading { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
    .progress-count { margin: 0; font-size: .74rem; }
    .progress-count strong { font-size: 1.05rem; }
    #gods { grid-column: 1 / -1; grid-row: 2; grid-auto-flow: column; grid-auto-columns: max-content; overflow-y: hidden; }
    #gods :global(.god-button) { background: #2b222c; grid-template-columns: 1rem auto; gap: .25rem; padding: .2rem .38rem; font-size: .83rem; }
    #gods :global(.god-button .god-icon) { font-size: .86rem; }
    .god-count { display: none; }
    .backup-menu { margin: 0; padding: 0; border: 0; }
    .backup-menu[open] { grid-column: 1 / -1; grid-row: 3; }
  }
</style>
