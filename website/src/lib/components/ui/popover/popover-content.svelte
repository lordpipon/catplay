<script lang="ts">
	import { cn } from '$lib/utils.js';
	import { Popover as PopoverPrimitive } from 'bits-ui';

	let {
		ref = $bindable(null),
		class: className,
		sideOffset = 4,
		align = 'center',
		portalProps,
		...restProps
	}: PopoverPrimitive.ContentProps & {
		portalProps?: PopoverPrimitive.PortalProps;
	} = $props();
</script>

<PopoverPrimitive.Portal {...portalProps}>
	<PopoverPrimitive.Content
		bind:ref
		data-slot="popover-content"
		{sideOffset}
		{align}
		class={cn(
			'popover-content',
			className
		)}
		{...restProps}
	/>
</PopoverPrimitive.Portal>

<style>
	@layer ui {
		:global(.popover-content) {
			z-index: 50;
			width: 18rem;
			transform-origin: var(--bits-popover-content-transform-origin);
			border-radius: var(--radius-md);
			border-style: solid;
			border-width: 1px;
			background-color: var(--popover);
			padding: 1rem;
			color: var(--popover-foreground);
			box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
			outline-style: none;
		}

		@media (forced-colors: active) {
			:global(.popover-content) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		:global(.popover-content[data-side="bottom"]) {
			--enter-translate-y: calc(2*var(--spacing)*-1);
		}

		:global(.popover-content[data-side="left"]) {
			--enter-translate-x: calc(2*var(--spacing));
		}

		:global(.popover-content[data-side="right"]) {
			--enter-translate-x: calc(2*var(--spacing)*-1);
		}

		:global(.popover-content[data-side="top"]) {
			--enter-translate-y: calc(2*var(--spacing));
		}

		:global(.popover-content[data-state="closed"]) {
			animation: exit .15s ease 0s 1 normal none;
			--exit-opacity: 0;
			--exit-opacity: 0;
			--exit-scale: 95%;
			--exit-scale: .95;
		}

		:global(.popover-content[data-state="open"]) {
			animation: enter .15s ease 0s 1 normal none;
			--enter-opacity: 0;
			--enter-opacity: 0;
			--enter-scale: 95%;
			--enter-scale: .95;
		}
	}
</style>
