<script lang="ts">
  import { t } from "../../i18n";
  import type { Checklist } from "../../checklist.svelte";
  import OpeningPlan from "../OpeningPlan.svelte";
  import DialogFrame from "./DialogFrame.svelte";

  let { model }: { model: Checklist } = $props();
  let returnFocus = $state<string>();

  function finishPlan() {
    returnFocus = "reset-status";
    model.dialog = null;
  }
</script>

<DialogFrame
  title={t("planDialog.planANewRun")}
  {returnFocus}
  class="w-[min(58rem,calc(100%-1rem))] max-h-[calc(100dvh-1rem)] p-[clamp(.65rem,2vw,1rem)] max-[460px]:p-2 max-[460px]:[&_h2]:text-lg [@media(max-width:460px)_and_(max-height:480px)]:w-[calc(100%-.5rem)] [@media(max-width:460px)_and_(max-height:480px)]:max-h-[calc(100dvh-.5rem)]"
  headerClass="mb-2.5 max-[460px]:mb-2 [@media(max-width:460px)_and_(max-height:480px)]:mb-1"
>
  <OpeningPlan {model} close={finishPlan} />
</DialogFrame>
