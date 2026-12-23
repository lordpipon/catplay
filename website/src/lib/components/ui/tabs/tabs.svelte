<script lang="ts">
	import { Tabs as TabsPrimitive } from "bits-ui";
	import { cn } from "$lib/utils.js";

	let {
		ref = $bindable(null),
		value = $bindable(""),
		class: className,
		...restProps
	}: TabsPrimitive.RootProps = $props();
</script>

<TabsPrimitive.Root
	bind:ref
	bind:value
	data-slot="tabs"
	class={cn("group/tabs tabs", className)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.tabs) {
			display: flex;
			gap: 0.5rem;
		}

		:global(.tabs[data-orientation="horizontal"]) {
			flex-direction: column;
		}
	}
</style>
