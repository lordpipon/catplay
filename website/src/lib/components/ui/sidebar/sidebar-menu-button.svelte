<script lang="ts" module>
	import { cn, variants, type VariantProps, type WithElementRef, type WithoutChildrenOrChild } from '$lib/utils.js';

	export const sidebarMenuButtonVariants = variants({
		base: 'peer/menu-button sidebar-menu-button-base',
		variants: {
			variant: {
				default: 'sidebar-menu-button-default',
				outline:
					'sidebar-menu-button-outline'
			},
			size: {
				default: 'sidebar-menu-button-default-2',
				sm: 'sidebar-menu-button-sm',
				lg: 'sidebar-menu-button-lg'
			}
		},
		defaultVariants: {
			variant: 'default',
			size: 'default'
		}
	});

	export type SidebarMenuButtonVariant = VariantProps<typeof sidebarMenuButtonVariants>['variant'];
	export type SidebarMenuButtonSize = VariantProps<typeof sidebarMenuButtonVariants>['size'];
</script>

<script lang="ts">
	import * as Tooltip from '$lib/components/ui/tooltip/index.js';
	
	import { mergeProps } from 'bits-ui';
	import type { ComponentProps, Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { useSidebar } from './context.svelte.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		child,
		variant = 'default',
		size = 'default',
		isActive = false,
		tooltipContent,
		tooltipContentProps,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLButtonElement>, HTMLButtonElement> & {
		isActive?: boolean;
		variant?: SidebarMenuButtonVariant;
		size?: SidebarMenuButtonSize;
		tooltipContent?: Snippet | string;
		tooltipContentProps?: WithoutChildrenOrChild<ComponentProps<typeof Tooltip.Content>>;
		child?: Snippet<[{ props: Record<string, unknown> }]>;
	} = $props();

	const sidebar = useSidebar();

	const buttonProps = $derived({
		class: cn(sidebarMenuButtonVariants({ variant, size }), className),
		'data-slot': 'sidebar-menu-button',
		'data-sidebar': 'menu-button',
		'data-size': size,
		'data-active': isActive,
		...restProps
	});
</script>

{#snippet Button({ props }: { props?: Record<string, unknown> })}
	{@const mergedProps = mergeProps(buttonProps, props)}
	{#if child}
		{@render child({ props: mergedProps })}
	{:else}
		<button bind:this={ref} {...mergedProps}>
			{@render children?.()}
		</button>
	{/if}
{/snippet}

{#if !tooltipContent}
	{@render Button({})}
{:else}
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				{@render Button({ props })}
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content
			side="right"
			align="center"
			hidden={sidebar.state !== 'collapsed' || sidebar.isMobile}
			{...tooltipContentProps}
		>
			{#if typeof tooltipContent === 'string'}
				{tooltipContent}
			{:else if tooltipContent}
				{@render tooltipContent()}
			{/if}
		</Tooltip.Content>
	</Tooltip.Root>
{/if}

<style>
	@layer ui {
		:global(.sidebar-menu-button-base) {
			display: flex;
			width: 100%;
			align-items: center;
			gap: 0.625rem;
			overflow: hidden;
			border-radius: 9999px;
			padding-inline: 0.75rem;
			padding-block: 0.5rem;
			text-align: left;
			font-size: 0.875rem;
			line-height: 1.4286;
			font-weight: 700;
			outline-style: none;
			transition-property: width,height,padding;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
		}

		@media (forced-colors: active) {
			:global(.sidebar-menu-button-base) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		:global(.sidebar-menu-button-base:is(:where(.group\/menu-item):has(*[data-sidebar="menu-action"]) *)) {
			padding-right: 2rem;
		}

		:global(.sidebar-menu-button-base:is(:where(.group)[data-collapsible="icon"] *)) {
			width: 2rem !important;
			height: 2rem !important;
			padding: 0.5rem !important;
		}

		@media (hover: hover) {
			:global(.sidebar-menu-button-base:hover) {
				background-color: var(--sidebar-accent);
				color: var(--sidebar-accent-foreground);
			}
		}

		:global(.sidebar-menu-button-base:focus-visible) {
			box-shadow: 0 0 0 2px var(--sidebar-ring);
		}

		:global(.sidebar-menu-button-base:active) {
			background-color: var(--sidebar-accent);
			color: var(--sidebar-accent-foreground);
		}

		:global(.sidebar-menu-button-base:disabled) {
			pointer-events: none;
			opacity: 50%;
		}

		:global(.sidebar-menu-button-base[aria-disabled="true"]) {
			pointer-events: none;
			opacity: 50%;
		}

		:global(.sidebar-menu-button-base[data-active="true"]) {
			background-color: var(--sidebar-accent);
			font-weight: 800;
			color: var(--sidebar-accent-foreground);
		}

		@media (hover: hover) {
			:global(.sidebar-menu-button-base[data-state="open"]:hover) {
				background-color: var(--sidebar-accent);
				color: var(--sidebar-accent-foreground);
			}
		}

		:global(.sidebar-menu-button-base>span:last-child) {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		:global(.sidebar-menu-button-base>svg) {
			width: 1rem;
			height: 1rem;
			flex-shrink: 0;
		}

		@media (hover: hover) {
			:global(.sidebar-menu-button-default:hover) {
				background-color: var(--sidebar-accent);
				color: var(--sidebar-accent-foreground);
			}
		}

		:global(.sidebar-menu-button-outline) {
			background-color: var(--background);
			box-shadow: 0 0 0 1px var(--sidebar-border);
		}

		@media (hover: hover) {
			:global(.sidebar-menu-button-outline:hover) {
				background-color: var(--sidebar-accent);
				color: var(--sidebar-accent-foreground);
				box-shadow: 0 0 0 1px var(--sidebar-accent);
			}
		}

		:global(.sidebar-menu-button-default-2) {
			height: 2rem;
			font-size: 0.875rem;
			line-height: 1.4286;
		}

		:global(.sidebar-menu-button-sm) {
			height: 1.75rem;
			font-size: 0.75rem;
			line-height: 1.3333;
		}

		:global(.sidebar-menu-button-lg) {
			height: 3rem;
			font-size: 0.875rem;
			line-height: 1.4286;
		}

		:global(.sidebar-menu-button-lg:is(:where(.group)[data-collapsible="icon"] *)) {
			padding: 0 !important;
		}
	}
</style>
