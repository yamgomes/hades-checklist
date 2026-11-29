<script lang="ts">
  import type { Collectible } from "../domain";
  import { summarize } from "../catalog/display";
  let { label, entries }: { label: string; entries?: Collectible[] } = $props();
</script>

{#if entries?.length}<li><strong>{label}</strong> {summarize(entries)}</li>{/if}
