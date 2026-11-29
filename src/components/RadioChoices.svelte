<script lang="ts" generics="T extends string">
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
  }: {
    name: string;
    choices: readonly T[];
    selected: T;
    choose: (value: T) => void;
    label: (value: T) => string;
    option?: Snippet<[T]>;
    after?: Snippet;
    columns?: boolean;
  } = $props();
</script>

<div
  class={columns
    ? "grid grid-cols-2 gap-1"
    : "flex flex-wrap items-center gap-1"}
>
  {#each choices as value (value)}
    <label
      class="choice-button"
      class:justify-center={columns}
      class:text-center={columns}
    >
      <input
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
