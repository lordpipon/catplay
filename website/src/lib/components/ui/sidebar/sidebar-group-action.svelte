<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		child,
		...restProps
	}: WithElementRef<HTMLButtonAttributes> & {
		child?: Snippet<[{ props: Record<string, unknown> }]>;
	} = $props();

	const mergedProps = $derived({
		class: cn(
			'sidebar-group-action-part',
			// Increases the hit area of the button on mobile.
			'sidebar-group-action-part-2',
			'sidebar-group-action-part-3',
			className
		),
		'data-slot': 'sidebar-group-action',
		'data-sidebar': 'group-action',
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
		:global(.sidebar-group-action-part) {
			position: absolute;
			top: 0.875rem;
			right: 0.75rem;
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
			:global(.sidebar-group-action-part) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		@media (hover: hover) {
			:global(.sidebar-group-action-part:hover) {
				background-color: var(--sidebar-accent);
				color: var(--sidebar-accent-foreground);
			}
		}

		:global(.sidebar-group-action-part:focus-visible) {
			box-shadow: 0 0 0 2px var(--sidebar-ring);
		}

		:global(.sidebar-group-action-part>svg) {
			width: 1rem;
			height: 1rem;
			flex-shrink: 0;
		}

		:global(.sidebar-group-action-part-2::after) {
			position: absolute;
			content: "";
			inset: -0.5rem;
		}

		@media (width >= 48rem) {
			:global(.sidebar-group-action-part-2::after) {
				content: "";
				display: none;
			}
		}

		:global(.sidebar-group-action-part-3:is(:where(.group)[data-collapsible="icon"] *)) {
			display: none;
		}
	}
</style>
