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
    <div class="eyebrow">Sua coleção</div>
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
      <Button variant="link" size="sm" class="text-button" type="button" id="export-progress" onclick={() => exportProgress(model.progress)}>Exportar progresso</Button>
      <Button variant="link" size="sm" class="text-button" type="button" id="choose-backup" disabled={reading} onclick={() => fileInput.click()}>Importar progresso</Button>
      <input type="file" id="backup-file" accept=".json,application/json" bind:this={fileInput} onchange={preview} hidden>
      <p id="backup-error" role="status" hidden={!error}>{error}</p>
      {#if pending}
        <div id="backup-preview">
          <p id="backup-summary">O arquivo contém {pending.collected.length} itens coletados e {pending.run.length} recompensas ativas. Substituir o progresso neste dispositivo?</p>
          <Button variant="link" size="sm" class="text-button" type="button" id="confirm-backup" onclick={confirm}>Substituir progresso</Button>
          <Button variant="link" size="sm" class="text-button" type="button" id="cancel-backup" onclick={closePreview}>Cancelar</Button>
        </div>
      {/if}
    </div>
  </details>
</aside>
