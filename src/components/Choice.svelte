<script lang="ts">
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import type { RewardInfo } from "../domain";
  import Icon from "./Icon.svelte";
  let { info, checked, change }: {
    info: RewardInfo; checked: boolean; change: (checked: boolean) => void;
  } = $props();
  const id = $props.id();
  let [name, icon, accent] = $derived(info);
</script>

<label class="door-choice" for={id} style:--god={accent}>
  <Checkbox {id} {checked} onCheckedChange={change} />
  <Icon name={icon} class="god-icon" /><span>{name}</span>
</label>

<style>
  .door-choice { display: flex; align-items: center; gap: .36rem; padding: .32rem .5rem; font-size: .85rem; border-radius: .45rem; border: 1px solid var(--line); background: var(--surface); cursor: pointer; }
  .door-choice:hover, .door-choice:has(:global([data-checked])) { border-color: var(--god); }
  .door-choice:has(:global([data-checked])) { background: color-mix(in srgb, var(--god) 14%, var(--surface)); }
  .door-choice :global(.god-icon) { font-size: 1.05rem; }
</style>
