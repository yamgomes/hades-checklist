<script lang="ts">
  import { Checkbox } from "$lib/components/ui/checkbox/index.js";
  import type { RewardInfo } from "../domain";
  import Icon from "./Icon.svelte";
  let {
    info,
    checked,
    change,
  }: {
    info: RewardInfo;
    checked: boolean;
    change: (checked: boolean) => void;
  } = $props();
  const id = $props.id();
  let [name, icon, accent] = $derived(info);
</script>

<label
  class="flex cursor-pointer items-center gap-[.36rem] rounded-[.45rem] border border-border bg-secondary px-2 py-[.32rem] text-[.85rem] hover:border-(--god) has-data-checked:border-(--god) has-data-checked:bg-[color-mix(in_srgb,var(--god)_14%,var(--surface))]"
  for={id}
  style:--god={accent}
>
  <Checkbox {id} {checked} onCheckedChange={change} />
  <Icon name={icon} class="text-[1.05rem] text-(--god)" /><span>{name}</span>
</label>
