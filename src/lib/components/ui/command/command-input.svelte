<script lang="ts">
  import { cn } from "$lib/utils.js";
  import { Command as CommandPrimitive } from "bits-ui";

  let {
    ref = $bindable(null),
    class: className,
    value = $bindable(""),
    ...restProps
  }: CommandPrimitive.InputProps = $props();
</script>

<CommandPrimitive.Input
  bind:value
  bind:ref
  class={cn(
    "dark:bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full min-w-0 shrink-0 rounded-lg border bg-transparent px-2.5 py-1 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-3 md:text-sm",
    className,
  )}
  data-slot="command-input"
  {...restProps}
/>
