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
	data-slot="alert-title"
	class={cn('alert-title-sized', className)}
	{...restProps}
>
	{@render children?.()}
</div>

<style>
	@layer ui {
		:global(.alert-title-sized) {
			grid-column-start: 2;
			overflow: hidden;
			display: -webkit-box;
			-webkit-box-orient: vertical;
			-webkit-line-clamp: 1;
			min-height: 1rem;
			font-weight: 500;
			letter-spacing: -0.025em;
		}
	}
</style>
