<script lang="ts">
  import type { RewardInfo } from "../domain";
  import Icon from "./Icon.svelte";
  let { info, checked, change }: {
    info: RewardInfo; checked: boolean; change: (checked: boolean) => void;
  } = $props();
  let [name, icon, accent] = $derived(info);
</script>

<label class="door-choice" style:--god={accent}>
  <input type="checkbox" {checked} onchange={event => change(event.currentTarget.checked)}>
  <Icon name={icon} class="god-icon" /><span>{name}</span>
</label>
