<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		children,
		child,
		class: className,
		size = 'md',
		isActive = false,
		...restProps
	}: WithElementRef<HTMLAnchorAttributes> & {
		child?: Snippet<[{ props: Record<string, unknown> }]>;
		size?: 'sm' | 'md';
		isActive?: boolean;
	} = $props();

	const mergedProps = $derived({
		class: cn(
			'sidebar-menu-sub-button-part',
			'sidebar-menu-sub-button-part-2',
			size === 'sm' && 'sidebar-menu-sub-button-part-3',
			size === 'md' && 'sidebar-menu-sub-button-part-4',
			'sidebar-menu-sub-button-part-5',
			className
		),
		'data-slot': 'sidebar-menu-sub-button',
		'data-sidebar': 'menu-sub-button',
		'data-size': size,
		'data-active': isActive,
		...restProps
	});
</script>

{#if child}
	{@render child({ props: mergedProps })}
{:else}
	<a bind:this={ref} {...mergedProps}>
		{@render children?.()}
	</a>
{/if}

<style>
	@layer ui {
		:global(.sidebar-menu-sub-button-part) {
			display: flex;
			height: 1.75rem;
			min-width: 0;
			translate: -1px 0;
			align-items: center;
			gap: 0.5rem;
			overflow: hidden;
			border-radius: var(--radius-md);
			padding-inline: 0.5rem;
			color: var(--sidebar-foreground);
			outline-style: none;
		}

		@media (forced-colors: active) {
			:global(.sidebar-menu-sub-button-part) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		@media (hover: hover) {
			:global(.sidebar-menu-sub-button-part:hover) {
				background-color: var(--sidebar-accent);
				color: var(--sidebar-accent-foreground);
			}
		}

		:global(.sidebar-menu-sub-button-part:focus-visible) {
			box-shadow: 0 0 0 2px var(--sidebar-ring);
		}

		:global(.sidebar-menu-sub-button-part:active) {
			background-color: var(--sidebar-accent);
			color: var(--sidebar-accent-foreground);
		}

		:global(.sidebar-menu-sub-button-part:disabled) {
			pointer-events: none;
			opacity: 50%;
		}

		:global(.sidebar-menu-sub-button-part[aria-disabled="true"]) {
			pointer-events: none;
			opacity: 50%;
		}

		:global(.sidebar-menu-sub-button-part>span:last-child) {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		:global(.sidebar-menu-sub-button-part>svg) {
			width: 1rem;
			height: 1rem;
			flex-shrink: 0;
			color: var(--sidebar-accent-foreground);
		}

		:global(.sidebar-menu-sub-button-part-2[data-active="true"]) {
			background-color: var(--sidebar-accent);
			color: var(--sidebar-accent-foreground);
		}

		:global(.sidebar-menu-sub-button-part-3) {
			font-size: 0.75rem;
			line-height: 1.3333;
		}

		:global(.sidebar-menu-sub-button-part-4) {
			font-size: 0.875rem;
			line-height: 1.4286;
		}

		:global(.sidebar-menu-sub-button-part-5:is(:where(.group)[data-collapsible="icon"] *)) {
			display: none;
		}
	}
</style>
