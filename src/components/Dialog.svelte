<script lang="ts">
  import * as Dialog from "$lib/components/ui/dialog/index.js";
  import type { Checklist, DialogContent } from "../checklist.svelte";
  import BackupDialog from "./dialogs/BackupDialog.svelte";
  import DetailDialog from "./dialogs/DetailDialog.svelte";
  import ForecastDialog from "./dialogs/ForecastDialog.svelte";
  import OffersDialog from "./dialogs/OffersDialog.svelte";
  import PlanDialog from "./dialogs/PlanDialog.svelte";
  import SettingsDialog from "./dialogs/SettingsDialog.svelte";
  import UnlockHistoryDialog from "./dialogs/UnlockHistoryDialog.svelte";

  let { model }: { model: Checklist } = $props();
  // Keep the active dialog mounted until its close and focus handlers finish.
  let content = $state.raw<DialogContent | null>(null);
  $effect.pre(() => {
    if (model.dialog) content = model.dialog;
  });
</script>

<Dialog.Root
  open={Boolean(model.dialog)}
  onOpenChange={(open) => {
    if (!open) model.dialog = null;
  }}
  onOpenChangeComplete={(open) => {
    if (!open && !model.dialog) content = null;
  }}
>
  {#if content?.kind === "detail"}
    <DetailDialog {model} entry={content.entry} />
  {:else if content?.kind === "offers" && model.encounter}
    <OffersDialog {model} encounter={model.encounter} />
  {:else if content?.kind === "plan"}
    <PlanDialog {model} />
  {:else if content?.kind === "settings"}
    <SettingsDialog {model} />
  {:else if content?.kind === "backup"}
    <BackupDialog {model} />
  {:else if content?.kind === "history"}
    <UnlockHistoryDialog {model} />
  {:else if content?.kind === "forecast"}
    <ForecastDialog />
  {/if}
</Dialog.Root>
