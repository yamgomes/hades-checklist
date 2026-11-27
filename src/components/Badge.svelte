<script lang="ts">
  import type { Collectible } from "../domain";

  let { type }: { type: Collectible["type"] } = $props();
  const labels = { normal: "Comum", legendary: "Lendária", duo: "Dupla", hammer: "Martelo" };
</script>

<span class={["badge", type]}>{labels[type]}</span>
