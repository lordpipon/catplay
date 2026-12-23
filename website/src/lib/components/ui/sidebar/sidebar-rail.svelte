<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';
	import { useSidebar } from './context.svelte.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLButtonElement>, HTMLButtonElement> = $props();

	const sidebar = useSidebar();
</script>

<button
	bind:this={ref}
	data-sidebar="rail"
	data-slot="sidebar-rail"
	aria-label={m.toggle_sidebar()}
	tabIndex={-1}
	onclick={sidebar.toggle}
	title={m.toggle_sidebar()}
	class={cn(
		'sidebar-rail-button',
		'sidebar-rail-button-2',
		'sidebar-rail-button-3',
		'sidebar-rail-button-4',
		'sidebar-rail-button-5',
		'sidebar-rail-button-6',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</button>

<style>
	@layer ui {
		:global(.sidebar-rail-button) {
			position: absolute;
			inset-block: 0;
			z-index: 20;
			display: none;
			width: 1rem;
			translate: -50% 0;
			transition-property: all;
			transition-duration: 150ms;
			transition-timing-function: linear;
		}

		:global(.sidebar-rail-button:is(:where(.group)[data-side="left"] *)) {
			right: -1rem;
		}

		:global(.sidebar-rail-button:is(:where(.group)[data-side="right"] *)) {
			left: 0;
		}

		:global(.sidebar-rail-button::after) {
			position: absolute;
			inset-block: 0;
			left: 50%;
			content: "";
			width: 2px;
		}

		@media (hover: hover) {
			:global(.sidebar-rail-button:hover::after) {
				content: "";
				background-color: var(--sidebar-border);
			}
		}

		@media (width >= 40rem) {
			:global(.sidebar-rail-button) {
				display: flex;
			}
		}

		:global(:where(*[data-side="left"]) .sidebar-rail-button-2) {
			cursor: w-resize;
		}

		:global(:where(*[data-side="right"]) .sidebar-rail-button-2) {
			cursor: e-resize;
		}

		:global([data-side=left][data-state=collapsed] .sidebar-rail-button-3) {
			cursor: e-resize;
		}

		:global([data-side=right][data-state=collapsed] .sidebar-rail-button-3) {
			cursor: w-resize;
		}

		:global(.sidebar-rail-button-4:is(:where(.group)[data-collapsible="offcanvas"] *)) {
			translate: 0 0;
		}

		:global(.sidebar-rail-button-4:is(:where(.group)[data-collapsible="offcanvas"] *)::after) {
			content: "";
			left: 100%;
		}

		@media (hover: hover) {
			:global(.sidebar-rail-button-4:hover:is(:where(.group)[data-collapsible="offcanvas"] *)) {
				background-color: var(--sidebar);
			}
		}

		:global([data-side=left][data-collapsible=offcanvas] .sidebar-rail-button-5) {
			right: -0.5rem;
		}

		:global([data-side=right][data-collapsible=offcanvas] .sidebar-rail-button-6) {
			left: -0.5rem;
		}
	}
</style>
