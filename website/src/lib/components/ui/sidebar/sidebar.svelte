<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import * as Sheet from '$lib/components/ui/sheet/index.js';
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';
	import { SIDEBAR_WIDTH_MOBILE } from './constants.js';
	import { useSidebar } from './context.svelte.js';
	import { swipeToDismiss } from '$lib/utils/swipe-dismiss';

	let {
		ref = $bindable(null),
		side = 'left',
		variant = 'sidebar',
		collapsible = 'offcanvas',
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		side?: 'left' | 'right';
		variant?: 'sidebar' | 'floating' | 'inset';
		collapsible?: 'offcanvas' | 'icon' | 'none';
	} = $props();

	const sidebar = useSidebar();

	let mobileSheet = $state<HTMLElement | null>(null);
	$effect(() => {
		if (!mobileSheet || side !== "left") return;
		return swipeToDismiss(mobileSheet, {
			direction: "left",
			onDismiss: () => sidebar.setOpenMobile(false),
			getBackdrop: () =>
				document.querySelector<HTMLElement>('[data-slot="sheet-overlay"][data-state="open"]')
		});
	});
</script>

{#if collapsible === 'none'}
	<div
		class={cn(
			'sidebar-column',
			className
		)}
		bind:this={ref}
		{...restProps}
	>
		{@render children?.()}
	</div>
{:else if sidebar.isMobile}
	<Sheet.Root bind:open={() => sidebar.openMobile, (v) => sidebar.setOpenMobile(v)} {...restProps}>
		<Sheet.Content
			bind:ref={mobileSheet}
			data-sidebar="sidebar"
			data-slot="sidebar"
			data-mobile="true"
			class="sidebar-sheet-content"
			style="--sidebar-width: {SIDEBAR_WIDTH_MOBILE};"
			{side}
		>
			<Sheet.Header class="sr-only">
				<Sheet.Title>{m.sidebar()}</Sheet.Title>
				<Sheet.Description>{m.displays_the_mobile_sidebar()}</Sheet.Description>
			</Sheet.Header>
			<div class="column-3">
				{@render children?.()}
			</div>
		</Sheet.Content>
	</Sheet.Root>
{:else}
	<div
		bind:this={ref}
		class="group peer part-9"
		data-state={sidebar.state}
		data-collapsible={sidebar.state === 'collapsed' ? collapsible : ''}
		data-variant={variant}
		data-side={side}
		data-slot="sidebar"
	>
		<!-- This is what handles the sidebar gap on desktop -->
		<div
			data-slot="sidebar-gap"
			class={cn(
				'sidebar-sized',
				'sidebar-part',
				'sidebar-part-2',
				variant === 'floating' || variant === 'inset'
					? 'sidebar-state'
					: 'sidebar-state-2'
			)}
		></div>
		<div
			data-slot="sidebar-container"
			class={cn(
				'sidebar-overlay',
				side === 'left'
					? 'sidebar-state-3'
					: 'sidebar-state-4',
				// Adjust the padding for floating and inset variants.
				variant === 'floating' || variant === 'inset'
					? 'sidebar-state-5'
					: 'sidebar-state-6',
				className
			)}
			{...restProps}
		>
			<div
				data-sidebar="sidebar"
				data-slot="sidebar-inner"
				class="sidebar-column-2"
			>
				{@render children?.()}
			</div>
		</div>
	</div>
{/if}

<style>
	@layer ui {
		:global(.sidebar-column) {
			display: flex;
			height: 100%;
			width: var(--sidebar-width);
			flex-direction: column;
			background-color: var(--sidebar);
			color: var(--sidebar-foreground);
		}

		.column-3 {
			display: flex;
			height: 100%;
			width: 100%;
			flex-direction: column;
		}

		.part-9 {
			display: none;
			color: var(--sidebar-foreground);
		}

		@media (width >= 48rem) {
			.part-9 {
				display: block;
			}
		}

		:global(.sidebar-sized) {
			position: relative;
			width: var(--sidebar-width);
			background-color: transparent;
			transition-property: width;
			transition-duration: 200ms;
			transition-timing-function: linear;
		}

		:global(.sidebar-part:is(:where(.group)[data-collapsible="offcanvas"] *)) {
			width: 0;
		}

		:global(.sidebar-part-2:is(:where(.group)[data-side="right"] *)) {
			rotate: 180deg;
		}

		:global(.sidebar-overlay) {
			position: fixed;
			inset-block: 0;
			z-index: 10;
			display: none;
			height: 100svh;
			width: var(--sidebar-width);
			transition-property: left,right,width;
			transition-duration: 200ms;
			transition-timing-function: linear;
		}

		@media (width >= 48rem) {
			:global(.sidebar-overlay) {
				display: flex;
			}
		}

		:global(.sidebar-column-2) {
			display: flex;
			height: 100%;
			width: 100%;
			flex-direction: column;
			background-color: var(--sidebar);
		}

		:global(.sidebar-column-2:is(:where(.group)[data-variant="floating"] *)) {
			border-radius: var(--radius);
			border-style: solid;
			border-width: 1px;
			border-color: var(--sidebar-border);
			box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
		}

		:global(.sidebar-state:is(:where(.group)[data-collapsible="icon"] *)) {
			width: calc(var(--sidebar-width-icon) + (1rem));
		}

		:global(.sidebar-state-2:is(:where(.group)[data-collapsible="icon"] *)) {
			width: var(--sidebar-width-icon);
		}

		:global(.sidebar-state-3) {
			left: 0;
		}

		:global(.sidebar-state-3:is(:where(.group)[data-collapsible="offcanvas"] *)) {
			left: calc(var(--sidebar-width) * -1);
		}

		:global(.sidebar-state-4) {
			right: 0;
		}

		:global(.sidebar-state-4:is(:where(.group)[data-collapsible="offcanvas"] *)) {
			right: calc(var(--sidebar-width) * -1);
		}

		:global(.sidebar-state-5) {
			padding: 0.5rem;
		}

		:global(.sidebar-state-5:is(:where(.group)[data-collapsible="icon"] *)) {
			width: calc(var(--sidebar-width-icon) + (1rem) + 2px);
		}

		:global(.sidebar-state-6:is(:where(.group)[data-collapsible="icon"] *)) {
			width: var(--sidebar-width-icon);
		}

		:global(.sidebar-state-6:is(:where(.group)[data-side="left"] *)) {
			border-right-style: solid;
			border-right-width: 1px;
		}

		:global(.sidebar-state-6:is(:where(.group)[data-side="right"] *)) {
			border-left-style: solid;
			border-left-width: 1px;
		}
	}

	@layer components {
		:global(.sidebar-sheet-content) {
			width: var(--sidebar-width);
			background-color: var(--sidebar);
			padding: 0;
			color: var(--sidebar-foreground);
		}

		:global(.sidebar-sheet-content>button) {
			display: none;
		}
	}
</style>
