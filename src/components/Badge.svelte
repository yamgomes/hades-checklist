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
    legendary: "border-(--legendary-line) bg-(--legendary) text-(color:--gold)",
    duo: "border-(--duo-line) bg-(--success) text-(color:--green)",
    hammer: "border-(--hammer-line) bg-(--hammer) text-(color:--gold)",
  };
</script>

<Badge variant="secondary" class={colors[type]}>{t(labels[type])}</Badge>
