<script lang="ts" generics="T extends string">
  import { cn } from "$lib/utils";
  import type { Snippet } from "svelte";

  let {
    name,
    choices,
    selected,
    choose,
    label,
    option,
    after,
    columns = false,
    class: layout,
  }: {
    name: string;
    choices: readonly T[];
    selected: T;
    choose: (value: T) => void;
    label: (value: T) => string;
    option?: Snippet<[T]>;
    after?: Snippet;
    columns?: boolean;
    class?: string;
  } = $props();
</script>

<div
  class={cn(
    columns ? "grid grid-cols-2 gap-1" : "flex flex-wrap items-center gap-1",
    layout,
  )}
>
  {#each choices as value (value)}
    <label
      data-slot="radio-choice"
      class="relative inline-flex cursor-pointer items-center gap-1 rounded-sm border border-border px-2 py-1 text-sm text-muted-foreground has-checked:border-primary has-checked:bg-accent has-checked:text-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring [&:hover]:border-primary"
      class:justify-center={columns}
      class:text-center={columns}
    >
      <input
        class="absolute inset-0 m-0 size-full cursor-pointer opacity-0"
        id={name + "-" + value}
        type="radio"
        {name}
        {value}
        checked={value === selected}
        onchange={() => choose(value)}
      />
      {#if option}{@render option(value)}{:else}{label(value)}{/if}
    </label>
  {/each}
  {@render after?.()}
</div>
