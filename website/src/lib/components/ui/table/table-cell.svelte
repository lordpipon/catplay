<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLTdAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLTdAttributes> = $props();
</script>

<td
	bind:this={ref}
	data-slot="table-cell"
	class={cn('table-cell-cell', className)}
	{...restProps}
>
	{@render children?.()}
</td>

<style>
	@layer ui {
		:global(.table-cell-cell) {
			padding-inline: 0.5rem;
			padding-block: 0.625rem;
			vertical-align: middle;
			white-space: nowrap;
		}

		:global(.table-cell-cell:first-child) {
			padding-left: 0;
		}

		:global(.table-cell-cell:last-child) {
			padding-right: 0;
		}

		:global(.table-cell-cell:has([role=checkbox])) {
			padding-right: 0;
		}
	}
</style>
