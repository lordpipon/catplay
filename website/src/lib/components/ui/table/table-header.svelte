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

<thead
	bind:this={ref}
	data-slot="table-header"
	class={cn('table-header-part', className)}
	{...restProps}
>
	{@render children?.()}
</thead>

<style>
	@layer ui {
		:global(.table-header-part tr) {
			border-bottom-style: solid;
			border-bottom-width: 1px;
		}
	}
</style>
