<script lang="ts" generics="T extends string">
  import type { Snippet } from "svelte";
  import type { RewardInfo } from "../domain";
  import Choice from "./Choice.svelte";

  let {
    legend,
    choices,
    selected,
    info,
    change,
    actions,
    id,
    hidden = false,
  }: {
    legend: string;
    choices: readonly T[];
    selected: readonly T[];
    info: (value: T) => RewardInfo;
    change: (value: T, checked: boolean) => void;
    actions?: Snippet;
    id?: string;
    hidden?: boolean;
  } = $props();
</script>

<fieldset class="mt-[.9rem] mb-[.7rem] min-w-0 border-0 p-0" {hidden}>
  <legend class="p-0 font-[650] text-foreground">{legend}</legend>
  <div {id} class="my-[.55rem] flex flex-wrap gap-[.4rem]">
    {#each choices as value (value)}
      <Choice
        info={info(value)}
        checked={selected.includes(value)}
        change={(checked) => change(value, checked)}
      />
    {/each}
  </div>
  {@render actions?.()}
</fieldset>
