<script lang="ts">
	import { Command as CommandPrimitive } from "bits-ui";
	import { Input } from "$lib/components/ui/input/index.js";

	let {
		ref = $bindable(null),
		class: className,
		value = $bindable(""),
		...restProps
	}: CommandPrimitive.InputProps = $props();
</script>

<CommandPrimitive.Input bind:value bind:ref {...restProps}>
  {#snippet child({ props })}
    <Input {...props} bind:value class={className} data-slot="command-input" />
  {/snippet}
</CommandPrimitive.Input>
