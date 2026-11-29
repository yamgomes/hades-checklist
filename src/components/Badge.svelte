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
    normal: "",
    legendary: "border-[#735946] bg-[#3c312b] text-(color:--gold)",
    duo: "border-[#4f6658] bg-[#283932] text-(color:--green)",
    hammer: "border-[#806344] bg-[#403029] text-(color:--gold)",
  };
</script>

<Badge variant="secondary" class={colors[type]}>{t(labels[type])}</Badge>
