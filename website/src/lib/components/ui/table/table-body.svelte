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

<tbody
	bind:this={ref}
	data-slot="table-body"
	class={cn('table-body-part', className)}
	{...restProps}
>
	{@render children?.()}
</tbody>

<style>
	@layer ui {
		:global(.table-body-part tr:last-child) {
			border-style: solid;
			border-width: 0px;
		}
	}
</style>
