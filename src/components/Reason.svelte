<script lang="ts">
  import { summarize } from "../catalog/display";
  import type { Collectible } from "../domain";
  let { label, entries }: { label: string; entries?: Collectible[] } = $props();
</script>

{#if entries?.length}<li><strong>{label}</strong> {summarize(entries)}</li>{/if}
