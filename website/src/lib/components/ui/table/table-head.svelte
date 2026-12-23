<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLThAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLThAttributes> = $props();
</script>

<th
	bind:this={ref}
	data-slot="table-head"
	class={cn(
		'table-head-cell',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</th>

<style>
	@layer ui {
		:global(.table-head-cell) {
			height: 2.25rem;
			padding-inline: 0.5rem;
			text-align: left;
			vertical-align: middle;
			font-size: 0.75rem;
			line-height: 1.3333;
			font-weight: 500;
			white-space: nowrap;
			color: var(--muted-foreground);
		}

		:global(.table-head-cell:first-child) {
			padding-left: 0;
		}

		:global(.table-head-cell:last-child) {
			padding-right: 0;
		}

		:global(.table-head-cell:has([role=checkbox])) {
			padding-right: 0;
		}
	}
</style>
