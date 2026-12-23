<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLTableSectionElement>> = $props();
</script>

<tfoot
	bind:this={ref}
	data-slot="table-footer"
	class={cn('table-footer-part', className)}
	{...restProps}
>
	{@render children?.()}
</tfoot>

<style>
	@layer ui {
		:global(.table-footer-part) {
			border-top-style: solid;
			border-top-width: 1px;
			background-color: color-mix(in oklab, var(--muted) 50%, transparent);
			font-weight: 500;
		}

		:global(.table-footer-part>tr:last-child) {
			border-bottom-style: solid;
			border-bottom-width: 0px;
		}
	}
</style>
