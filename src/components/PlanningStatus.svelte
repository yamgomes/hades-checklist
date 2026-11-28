<script lang="ts">
  let { status }: { status: "loading" | "error" | "ready" } = $props();
</script>

{#if status === "loading"}
  <p class="text-muted-foreground">Calculando sugestões…</p>
{:else if status === "error"}
  <p class="empty" role="status">Não foi possível calcular as sugestões.</p>
{/if}
