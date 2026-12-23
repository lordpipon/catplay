<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
	bind:this={ref}
	data-slot="alert-description"
	class={cn(
		'alert-description-grid',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>

<style>
	@layer ui {
		:global(.alert-description-grid) {
			grid-column-start: 2;
			display: grid;
			justify-items: start;
			gap: 0.25rem;
			font-size: 0.875rem;
			line-height: 1.4286;
			color: var(--muted-foreground);
		}

		:global(.alert-description-grid p) {
			line-height: 1.625;
		}
	}
</style>
