<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		showOnHover = false,
		children,
		child,
		...restProps
	}: WithElementRef<HTMLButtonAttributes> & {
		child?: Snippet<[{ props: Record<string, unknown> }]>;
		showOnHover?: boolean;
	} = $props();

	const mergedProps = $derived({
		class: cn(
			'sidebar-menu-action-part',
			// Increases the hit area of the button on mobile.
			'sidebar-menu-action-part-2',
			'sidebar-menu-action-part-3',
			'sidebar-menu-action-part-4',
			'sidebar-menu-action-part-5',
			'sidebar-menu-action-part-6',
			showOnHover &&
				'sidebar-menu-action-part-7',
			className
		),
		'data-slot': 'sidebar-menu-action',
		'data-sidebar': 'menu-action',
		...restProps
	});
</script>

{#if child}
	{@render child({ props: mergedProps })}
{:else}
	<button bind:this={ref} {...mergedProps}>
		{@render children?.()}
	</button>
{/if}

<style>
	@layer ui {
		:global(.sidebar-menu-action-part) {
			position: absolute;
			top: 0.375rem;
			right: 0.25rem;
			display: flex;
			aspect-ratio: 1 / 1;
			width: 1.25rem;
			align-items: center;
			justify-content: center;
			border-radius: var(--radius-md);
			padding: 0;
			color: var(--sidebar-foreground);
			outline-style: none;
			transition-property: transform, translate, scale, rotate;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
		}

		@media (forced-colors: active) {
			:global(.sidebar-menu-action-part) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		@media (hover: hover) {
			:global(.sidebar-menu-action-part:is(:where(.peer\/menu-button):hover ~ *)) {
				color: var(--sidebar-accent-foreground);
			}
		}

		@media (hover: hover) {
			:global(.sidebar-menu-action-part:hover) {
				background-color: var(--sidebar-accent);
				color: var(--sidebar-accent-foreground);
			}
		}

		:global(.sidebar-menu-action-part:focus-visible) {
			box-shadow: 0 0 0 2px var(--sidebar-ring);
		}

		:global(.sidebar-menu-action-part>svg) {
			width: 1rem;
			height: 1rem;
			flex-shrink: 0;
		}

		:global(.sidebar-menu-action-part-2::after) {
			position: absolute;
			content: "";
			inset: -0.5rem;
		}

		@media (width >= 48rem) {
			:global(.sidebar-menu-action-part-2::after) {
				content: "";
				display: none;
			}
		}

		:global(.sidebar-menu-action-part-3:is(:where(.peer\/menu-button)[data-size="sm"] ~ *)) {
			top: 0.25rem;
		}

		:global(.sidebar-menu-action-part-4:is(:where(.peer\/menu-button)[data-size="default"] ~ *)) {
			top: 0.375rem;
		}

		:global(.sidebar-menu-action-part-5:is(:where(.peer\/menu-button)[data-size="lg"] ~ *)) {
			top: 0.625rem;
		}

		:global(.sidebar-menu-action-part-6:is(:where(.group)[data-collapsible="icon"] *)) {
			display: none;
		}

		:global(.sidebar-menu-action-part-7:is(:where(.group\/menu-item):focus-within *)) {
			opacity: 100%;
		}

		@media (hover: hover) {
			:global(.sidebar-menu-action-part-7:is(:where(.group\/menu-item):hover *)) {
				opacity: 100%;
			}
		}

		:global(.sidebar-menu-action-part-7:is(:where(.peer\/menu-button)[data-active="true"] ~ *)) {
			color: var(--sidebar-accent-foreground);
		}

		:global(.sidebar-menu-action-part-7[data-state="open"]) {
			opacity: 100%;
		}

		@media (width >= 48rem) {
			:global(.sidebar-menu-action-part-7) {
				opacity: 0%;
			}
		}
	}
</style>
