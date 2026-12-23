<script lang="ts">
	import type { HTMLTableAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLTableAttributes> = $props();
</script>

<div data-slot="table-container" class="scroll-shadow-x sized-3">
	<table
		bind:this={ref}
		data-slot="table"
		class={cn('table-box-2', className)}
		{...restProps}
	>
		{@render children?.()}
	</table>
</div>

<style>
	@layer ui {
		.sized-3 {
			position: relative;
			width: 100%;
			overflow-x: auto;
		}

		:global(.table-box-2) {
			width: 100%;
			caption-side: bottom;
			font-size: 0.875rem;
			line-height: 1.4286;
		}
	}
</style>
