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
