<script lang="ts">
  import { t } from "../i18n";
  let { status }: { status: "loading" | "error" | "ready" } = $props();
</script>

{#if status === "loading"}
  <p class="text-muted-foreground">
    {t("planningStatus.calculatingSuggestions")}
  </p>
{:else if status === "error"}
  <p class="empty" role="status">
    {t("planningStatus.couldNotCalculateSuggestions")}
  </p>
{/if}
