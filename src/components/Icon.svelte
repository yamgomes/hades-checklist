<script lang="ts">
  let { name, class: extra = "" }: { name: string; class?: string } = $props();
</script>

<svg class={["icon", extra]} aria-hidden="true"><use href={"#icon-" + name}></use></svg>
