<script lang="ts">
  import { Badge } from "$lib/components/ui/badge/index.js";
  import type { Collectible } from "../domain";

  let { type }: { type: Collectible["type"] } = $props();
  const labels = { normal: "Comum", legendary: "Lendária", duo: "Dupla", hammer: "Martelo" };
</script>

<Badge variant="secondary" class={type}>{labels[type]}</Badge>
