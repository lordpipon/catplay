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
	data-slot="card-action"
	class={cn('card-action-part', className)}
	{...restProps}
>
	{@render children?.()}
</div>

<style>
	@layer ui {
		:global(.card-action-part) {
			grid-column-start: 2;
			grid-row: span 2 / span 2;
			grid-row-start: 1;
			align-self: flex-start;
			justify-self: flex-end;
		}
	}
</style>
