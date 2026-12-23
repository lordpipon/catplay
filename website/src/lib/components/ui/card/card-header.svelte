<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
	bind:this={ref}
	data-slot="card-header"
	class={cn(
		"card-header-grid",
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>

<style>
	@layer ui {
		:global(.card-header-grid) {
			container-type: inline-size;
			container-name: card-header;
			display: grid;
			grid-auto-rows: min-content;
			grid-template-columns: minmax(0,1fr);
			grid-template-rows: auto auto;
			align-items: flex-start;
			gap: 0.25rem;
		}

		:global(.card-header-grid:has(*[data-slot="card-action"])) {
			grid-template-columns: 1fr auto;
		}

		:global(.card-header-grid:is(.border-b)) {
			padding-bottom: 1rem;
		}
	}
</style>
