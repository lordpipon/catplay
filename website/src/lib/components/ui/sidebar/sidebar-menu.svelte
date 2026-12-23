<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLUListElement>, HTMLUListElement> = $props();
</script>

<ul
	bind:this={ref}
	data-slot="sidebar-menu"
	data-sidebar="menu"
	class={cn('sidebar-menu-list', className)}
	{...restProps}
>
	{@render children?.()}
</ul>

<style>
	@layer ui {
		:global(.sidebar-menu-list) {
			display: flex;
			width: 100%;
			min-width: 0;
			flex-direction: column;
			gap: 0.25rem;
		}
	}
</style>
