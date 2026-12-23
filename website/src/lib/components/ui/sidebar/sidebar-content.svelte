<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLElement>> = $props();
</script>

<div
	bind:this={ref}
	data-slot="sidebar-content"
	data-sidebar="content"
	class={cn(
		'sidebar-content-column',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>

<style>
	@layer ui {
		:global(.sidebar-content-column) {
			display: flex;
			min-height: 0;
			flex: 1;
			flex-direction: column;
			gap: 0.5rem;
			overflow: auto;
		}

		:global(.sidebar-content-column:is(:where(.group)[data-collapsible="icon"] *)) {
			overflow: hidden;
		}
	}
</style>
