<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLElement>> = $props();
</script>

<div
	bind:this={ref}
	data-slot="sidebar-menu-badge"
	data-sidebar="menu-badge"
	class={cn(
		'sidebar-menu-badge-overlay',
		'sidebar-menu-badge-part',
		'sidebar-menu-badge-part-2',
		'sidebar-menu-badge-part-3',
		'sidebar-menu-badge-part-4',
		'sidebar-menu-badge-part-5',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>

<style>
	@layer ui {
		:global(.sidebar-menu-badge-overlay) {
			pointer-events: none;
			position: absolute;
			right: 0.25rem;
			display: flex;
			height: 1.25rem;
			min-width: 1.25rem;
			align-items: center;
			justify-content: center;
			border-radius: var(--radius-md);
			padding-inline: 0.25rem;
			font-size: 0.75rem;
			line-height: 1.3333;
			font-weight: 500;
			color: var(--sidebar-foreground);
			font-variant-numeric: tabular-nums;
			-webkit-user-select: none;
			user-select: none;
		}

		@media (hover: hover) {
			:global(.sidebar-menu-badge-part:is(:where(.peer\/menu-button):hover ~ *)) {
				color: var(--sidebar-accent-foreground);
			}
		}

		:global(.sidebar-menu-badge-part:is(:where(.peer\/menu-button)[data-active="true"] ~ *)) {
			color: var(--sidebar-accent-foreground);
		}

		:global(.sidebar-menu-badge-part-2:is(:where(.peer\/menu-button)[data-size="sm"] ~ *)) {
			top: 0.25rem;
		}

		:global(.sidebar-menu-badge-part-3:is(:where(.peer\/menu-button)[data-size="default"] ~ *)) {
			top: 0.375rem;
		}

		:global(.sidebar-menu-badge-part-4:is(:where(.peer\/menu-button)[data-size="lg"] ~ *)) {
			top: 0.625rem;
		}

		:global(.sidebar-menu-badge-part-5:is(:where(.group)[data-collapsible="icon"] *)) {
			display: none;
		}
	}
</style>
