<script lang="ts">
	import { cn, type WithElementRef, type WithoutChildren } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: WithoutChildren<WithElementRef<HTMLAttributes<HTMLSpanElement>>> = $props();
</script>

<span
	bind:this={ref}
	data-slot="skeleton"
	class={cn('skeleton-placeholder', className)}
	{...restProps}
></span>

<style>
	@layer ui {
		:global(.skeleton-placeholder) {
			animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
			border-radius: var(--radius-xl);
			background-color: var(--accent);
		}
	}
</style>
