<script lang="ts">
	import { Select as SelectPrimitive } from 'bits-ui';
	import SelectScrollUpButton from './select-scroll-up-button.svelte';
	import SelectScrollDownButton from './select-scroll-down-button.svelte';
	import { cn, type WithoutChild } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		sideOffset = 4,
		portalProps,
		children,
		...restProps
	}: WithoutChild<SelectPrimitive.ContentProps> & {
		portalProps?: SelectPrimitive.PortalProps;
	} = $props();
</script>

<SelectPrimitive.Portal {...portalProps}>
	<SelectPrimitive.Content
		bind:ref
		{sideOffset}
		data-slot="select-content"
		class={cn(
			'select-content',
			className
		)}
		{...restProps}
	>
		<SelectScrollUpButton />
		<SelectPrimitive.Viewport
			class={cn(
				'select-content-select-viewport'
			)}
		>
			{@render children?.()}
		</SelectPrimitive.Viewport>
		<SelectScrollDownButton />
	</SelectPrimitive.Content>
</SelectPrimitive.Portal>

<style>
	@layer ui {
		:global(.select-content) {
			position: relative;
			z-index: 50;
			max-height: var(--bits-select-content-available-height);
			min-width: 8rem;
			transform-origin: var(--bits-select-content-transform-origin);
			overflow-x: hidden;
			overflow-y: auto;
			border-radius: var(--radius-md);
			border-style: solid;
			border-width: 1px;
			background-color: var(--popover);
			color: var(--popover-foreground);
			box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
		}

		:global(.select-content[data-side="bottom"]) {
			translate: 0 0.25rem;
			--enter-translate-y: calc(2*var(--spacing)*-1);
		}

		:global(.select-content[data-side="left"]) {
			translate: -0.25rem 0;
			--enter-translate-x: calc(2*var(--spacing));
		}

		:global(.select-content[data-side="right"]) {
			translate: 0.25rem 0;
			--enter-translate-x: calc(2*var(--spacing)*-1);
		}

		:global(.select-content[data-side="top"]) {
			translate: 0 -0.25rem;
			--enter-translate-y: calc(2*var(--spacing));
		}

		:global(.select-content[data-state="closed"]) {
			animation: exit .15s ease 0s 1 normal none;
			--exit-opacity: 0;
			--exit-opacity: 0;
			--exit-scale: 95%;
			--exit-scale: .95;
		}

		:global(.select-content[data-state="open"]) {
			animation: enter .15s ease 0s 1 normal none;
			--enter-opacity: 0;
			--enter-opacity: 0;
			--enter-scale: 95%;
			--enter-scale: .95;
		}

		:global(.select-content-select-viewport) {
			height: var(--bits-select-anchor-height);
			width: 100%;
			min-width: var(--bits-select-anchor-width);
			scroll-margin-block: 0.25rem;
			padding: 0.25rem;
		}
	}
</style>
