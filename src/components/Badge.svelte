<script lang="ts">
  import { t } from "../i18n";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import type { Collectible } from "../domain";

  let { type }: { type: Collectible["type"] } = $props();
  const labels = {
    normal: "boonType.common",
    legendary: "boonType.legendary",
    duo: "boonType.duo",
    hammer: "boonType.hammer",
  } as const;
  const colors = {
    normal: "border-common-line bg-common text-common-ink",
    legendary: "border-legendary-line bg-legendary text-gold",
    duo: "border-duo-line bg-duo text-success",
    hammer: "border-hammer-line bg-hammer text-hammer-ink",
  };
</script>

<Badge variant="secondary" class={["rounded-sm", colors[type]]}
  >{t(labels[type])}</Badge
>
