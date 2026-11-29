<script lang="ts">
  import { t } from "../../i18n";
  import type { Checklist } from "../../checklist.svelte";
  import type { Reward } from "../../domain";
  import { reward } from "../../catalog/display";
  import Offers from "../Offers.svelte";
  import DialogFrame from "./DialogFrame.svelte";

  let { model, encounter }: { model: Checklist; encounter: Reward } = $props();
  let title = $derived(
    t("offersDialog.title", { kind: encounter, name: reward(encounter)[0] }),
  );
</script>

<DialogFrame
  {title}
  initialFocus="offer-search"
  class="data-open:flex data-open:h-dvh data-open:max-h-dvh data-open:flex-col"
  headerClass="mb-3 shrink-0"
  bodyClass="flex min-h-0 flex-1 flex-col"
>
  <Offers
    {model}
    {encounter}
    close={() => {
      model.dialog = null;
    }}
  />
</DialogFrame>
