<script lang="ts">
	import { LinkPreview as HoverCardPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		align = 'center',
		sideOffset = 4,
		portalProps,
		...restProps
	}: HoverCardPrimitive.ContentProps & {
		portalProps?: HoverCardPrimitive.PortalProps;
	} = $props();
</script>

<HoverCardPrimitive.Portal {...portalProps}>
	<HoverCardPrimitive.Content
		bind:ref
		data-slot="hover-card-content"
		{align}
		{sideOffset}
		class={cn(
			'hover-card-content-2',
			className
		)}
		{...restProps}
	/>
</HoverCardPrimitive.Portal>

<style>
	@layer ui {
		:global(.hover-card-content-2) {
			z-index: 50;
			margin-top: 0.75rem;
			width: 16rem;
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
			:global(.hover-card-content-2) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		:global(.hover-card-content-2[data-side="bottom"]) {
			--enter-translate-y: calc(2*var(--spacing)*-1);
		}

		:global(.hover-card-content-2[data-side="left"]) {
			--enter-translate-x: calc(2*var(--spacing));
		}

		:global(.hover-card-content-2[data-side="right"]) {
			--enter-translate-x: calc(2*var(--spacing)*-1);
		}

		:global(.hover-card-content-2[data-side="top"]) {
			--enter-translate-y: calc(2*var(--spacing));
		}

		:global(.hover-card-content-2[data-state="closed"]) {
			animation: exit .15s ease 0s 1 normal none;
			--exit-opacity: 0;
			--exit-opacity: 0;
			--exit-scale: 95%;
			--exit-scale: .95;
		}

		:global(.hover-card-content-2[data-state="open"]) {
			animation: enter .15s ease 0s 1 normal none;
			--enter-opacity: 0;
			--enter-opacity: 0;
			--enter-scale: 95%;
			--enter-scale: .95;
		}
	}
</style>
