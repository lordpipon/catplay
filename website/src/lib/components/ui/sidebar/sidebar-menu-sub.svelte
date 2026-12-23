<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLUListElement>> = $props();
</script>

<ul
	bind:this={ref}
	data-slot="sidebar-menu-sub"
	data-sidebar="menu-sub"
	class={cn(
		'sidebar-menu-sub-list',
		'sidebar-menu-sub-list-2',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</ul>

<style>
	@layer ui {
		:global(.sidebar-menu-sub-list) {
			margin-inline: 0.875rem;
			display: flex;
			min-width: 0;
			translate: 1px 0;
			flex-direction: column;
			gap: 0.25rem;
			border-left-style: solid;
			border-left-width: 1px;
			border-color: var(--sidebar-border);
			padding-inline: 0.625rem;
			padding-block: 0.125rem;
		}

		:global(.sidebar-menu-sub-list-2:is(:where(.group)[data-collapsible="icon"] *)) {
			display: none;
		}
	}
</style>
