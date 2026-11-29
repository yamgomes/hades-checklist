<script lang="ts">
  let { name, class: extra = "" }: { name: string; class?: string } = $props();
</script>

<svg
  class={[
    "icon inline-block size-[1.15em] flex-none fill-none stroke-current align-[-.2em]",
    extra,
  ]}
  stroke-width="1.8"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"><use href={"#icon-" + name}></use></svg
>
