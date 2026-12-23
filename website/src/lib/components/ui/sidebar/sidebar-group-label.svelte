<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		children,
		child,
		class: className,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLElement>> & {
		child?: Snippet<[{ props: Record<string, unknown> }]>;
	} = $props();

	const mergedProps = $derived({
		class: cn(
			'sidebar-group-label-part',
			'sidebar-group-label-part-2',
			className
		),
		'data-slot': 'sidebar-group-label',
		'data-sidebar': 'group-label',
		...restProps
	});
</script>

{#if child}
	{@render child({ props: mergedProps })}
{:else}
	<div bind:this={ref} {...mergedProps}>
		{@render children?.()}
	</div>
{/if}

<style>
	@layer ui {
		:global(.sidebar-group-label-part) {
			display: flex;
			height: 2rem;
			flex-shrink: 0;
			align-items: center;
			border-radius: var(--radius-md);
			padding-inline: 0.5rem;
			font-size: 0.75rem;
			line-height: 1.3333;
			font-weight: 500;
			color: color-mix(in oklab, var(--sidebar-foreground) 70%, transparent);
			outline-style: none;
			transition-property: margin,opacity;
			transition-duration: 200ms;
			transition-timing-function: linear;
		}

		@media (forced-colors: active) {
			:global(.sidebar-group-label-part) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		:global(.sidebar-group-label-part:focus-visible) {
			box-shadow: 0 0 0 2px var(--sidebar-ring);
		}

		:global(.sidebar-group-label-part>svg) {
			width: 1rem;
			height: 1rem;
			flex-shrink: 0;
		}

		:global(.sidebar-group-label-part-2:is(:where(.group)[data-collapsible="icon"] *)) {
			margin-top: -2rem;
			opacity: 0%;
		}
	}
</style>
