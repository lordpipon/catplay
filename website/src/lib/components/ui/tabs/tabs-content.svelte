<script lang="ts">
	import { Tabs as TabsPrimitive } from "bits-ui";
	import { cn } from "$lib/utils.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: TabsPrimitive.ContentProps = $props();
</script>

<TabsPrimitive.Content
	bind:ref
	data-slot="tabs-content"
	class={cn("tabs-content", className)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.tabs-content) {
			flex: 1;
			font-size: 0.875rem;
			line-height: 1.4286;
			outline-style: none;
		}
	}
</style>
