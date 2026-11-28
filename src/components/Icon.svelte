<script lang="ts">
  let { name, class: extra = "" }: { name: string; class?: string } = $props();
</script>

<svg class={["icon", extra]} aria-hidden="true"><use href={"#icon-" + name}></use></svg>

<style>
  .icon { display: inline-block; width: 1.15em; height: 1.15em; flex: none; vertical-align: -.2em; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
</style>
