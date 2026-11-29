<script lang="ts">
  import { t, type MessageKey } from "../../i18n";
  import { Button } from "$lib/components/ui/button/index.js";
  import { focus, type Checklist } from "../../checklist.svelte";
  import type { Progress } from "../../domain";
  import { exportProgress, parseBackup } from "../../progress";
  import DialogFrame from "./DialogFrame.svelte";

  let { model }: { model: Checklist } = $props();
  let fileInput: HTMLInputElement;
  let pending = $state<Progress>();
  let error = $state<MessageKey>();
  let reading = $state(false);

  $effect(() => {
    if (model.dialog?.kind === "backup") return;
    pending = undefined;
    error = undefined;
    reading = false;
  });

  async function preview(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    const dialog = model.dialog;
    if (!file || dialog?.kind !== "backup") return;
    pending = undefined;
    error = undefined;
    reading = true;
    try {
      const backup = parseBackup(await file.text());
      if (model.dialog === dialog) pending = backup;
    } catch {
      if (model.dialog === dialog) error = "backup.readError";
    } finally {
      if (model.dialog === dialog) {
        reading = false;
        void focus(pending ? "confirm-backup" : "choose-backup");
      }
    }
  }

  function closePreview() {
    pending = undefined;
    error = undefined;
    void focus("choose-backup");
  }

  function confirm() {
    if (!pending) return;
    if (model.importProgress(pending)) model.dialog = null;
    else error = "backup.writeError";
  }
</script>

<DialogFrame title={t("sidebar.localData")} returnFocus="open-backup">
  <p class="text-xs text-muted-foreground">
    {model.storageAvailable
      ? t("sidebar.progressSavedInThisBrowser")
      : t("sidebar.storageUnavailableInThisSession")}
  </p>
  <div
    class="mt-3 flex flex-wrap gap-2"
    aria-label={t("sidebar.progressBackup")}
    role="group"
  >
    <Button
      variant="outline"
      size="sm"
      type="button"
      onclick={() => exportProgress(model.progress)}
      >{t("sidebar.exportProgress")}</Button
    >
    <Button
      variant="outline"
      size="sm"
      type="button"
      id="choose-backup"
      disabled={reading}
      onclick={() => fileInput.click()}>{t("sidebar.importProgress")}</Button
    >
    <input
      type="file"
      accept=".json,application/json"
      bind:this={fileInput}
      onchange={preview}
      hidden
    />
    <p class="basis-full text-sm text-primary" role="status" hidden={!error}>
      {error ? t(error) : ""}
    </p>
    {#if pending}
      <div class="basis-full space-y-2 [&>button]:mr-2">
        <p class="text-sm text-muted-foreground">
          {t("backup.confirmReplace", {
            items: pending.collected.length,
            rewards: pending.run.length,
          })}
        </p>
        <Button
          variant="outline"
          size="sm"
          type="button"
          id="confirm-backup"
          onclick={confirm}>{t("sidebar.replaceProgress")}</Button
        >
        <Button variant="outline" size="sm" type="button" onclick={closePreview}
          >{t("common.cancel")}</Button
        >
      </div>
    {/if}
  </div>
</DialogFrame>
