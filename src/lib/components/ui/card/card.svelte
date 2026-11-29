<script lang="ts">
  import { cn, type WithElementRef } from "$lib/utils.js";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    children,
    as = "div",
    size = "default",
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLElement>> & {
    as?: "div" | "section" | "article";
    size?: "default" | "sm";
  } = $props();
</script>

<svelte:element
  this={as}
  bind:this={ref}
  data-slot="card"
  data-size={size}
  class={cn(
    "bg-card text-card-foreground rounded-xl py-(--card-spacing) [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl group/card",
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</svelte:element>
