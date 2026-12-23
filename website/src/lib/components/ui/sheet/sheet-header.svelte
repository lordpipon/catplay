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
	data-slot="sheet-header"
	class={cn('sheet-header-column', className)}
	{...restProps}
>
	{@render children?.()}
</div>

<style>
	@layer ui {
		:global(.sheet-header-column) {
			display: flex;
			flex-direction: column;
			gap: 0.375rem;
			padding: 1rem;
		}
	}
</style>
