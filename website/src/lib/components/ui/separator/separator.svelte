<script lang="ts">
	import { Separator as SeparatorPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: SeparatorPrimitive.RootProps = $props();
</script>

<SeparatorPrimitive.Root
	bind:ref
	data-slot="separator-root"
	class={cn(
		'separator',
		className
	)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.separator) {
			flex-shrink: 0;
			background-color: var(--border);
		}

		:global(.separator[data-orientation="horizontal"]) {
			height: 1px;
			width: 100%;
		}

		:global(.separator[data-orientation="vertical"]) {
			height: 100%;
			width: 1px;
		}
	}
</style>
