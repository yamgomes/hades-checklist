<script lang="ts">
  import type { Checklist } from "../../checklist.svelte";
  import type { Collectible } from "../../domain";
  import BoonDetails from "../BoonDetails.svelte";
  import DialogFrame from "./DialogFrame.svelte";

  let { model, entry }: { model: Checklist; entry: Collectible } = $props();
</script>

<DialogFrame title={entry.name}>
  <BoonDetails {model} {entry} />
</DialogFrame>
