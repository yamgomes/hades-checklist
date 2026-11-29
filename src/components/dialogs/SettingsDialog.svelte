<script lang="ts">
  import { t } from "../../i18n";
  import type { Checklist } from "../../checklist.svelte";
  import AttemptSettings from "../AttemptSettings.svelte";
  import DialogFrame from "./DialogFrame.svelte";

  let { model }: { model: Checklist } = $props();
</script>

<DialogFrame
  title={t("run.settings")}
  dismissOutside
  returnFocus="run-settings"
  class="data-[state=open]:flex data-[state=open]:flex-col data-[state=open]:overflow-hidden"
  headerClass="mb-3 shrink-0"
  bodyClass="min-h-0 overflow-y-auto overscroll-contain [scrollbar-gutter:stable]"
>
  <AttemptSettings {model} />
</DialogFrame>
