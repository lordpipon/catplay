<script lang="ts" module>
	import { cn, variants, type VariantProps, type WithoutChildrenOrChild } from '$lib/utils.js';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Cancel01Icon } from '@hugeicons/core-free-icons';
	export const sheetVariants = variants({
		base: 'sheet-content-base',
		variants: {
			side: {
				top: 'sheet-content-top',
				bottom:
					'sheet-content-bottom',
				left: 'sheet-content-left',
				right:
					'sheet-content-right'
			}
		},
		defaultVariants: {
			side: 'right'
		}
	});

	export type Side = VariantProps<typeof sheetVariants>['side'];
</script>

<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { Dialog as SheetPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import SheetOverlay from './sheet-overlay.svelte';
	

	let {
		ref = $bindable(null),
		class: className,
		side = 'right',
		portalProps,
		children,
		...restProps
	}: WithoutChildrenOrChild<SheetPrimitive.ContentProps> & {
		portalProps?: SheetPrimitive.PortalProps;
		side?: Side;
		children: Snippet;
	} = $props();
</script>

<SheetPrimitive.Portal {...portalProps}>
	<SheetOverlay />
	<SheetPrimitive.Content
		bind:ref
		data-slot="sheet-content"
		class={cn(sheetVariants({ side }), className)}
		{...restProps}
	>
		{@render children?.()}
		<SheetPrimitive.Close
			class="sheet-content-sheet-close"
		>
			<HugeiconsIcon icon={Cancel01Icon} class="sheet-content-icon-16" />
			<span class="sr-only">{m.close()}</span>
		</SheetPrimitive.Close>
	</SheetPrimitive.Content>
</SheetPrimitive.Portal>

<style>
	@layer ui {
		:global(.sheet-content-sheet-close) {
			position: absolute;
			top: 1rem;
			right: 1rem;
			border-radius: 0.125rem;
			opacity: 70%;
			transition-property: opacity;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
		}

		@media (hover: hover) {
			:global(.sheet-content-sheet-close:hover) {
				opacity: 100%;
			}
		}

		:global(.sheet-content-sheet-close:focus-visible) {
			box-shadow: 0 0 0 2px var(--background), 0 0 0 4px var(--ring);
			outline-style: none;
		}

		@media (forced-colors: active) {
			:global(.sheet-content-sheet-close:focus-visible) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		:global(.sheet-content-sheet-close:disabled) {
			pointer-events: none;
		}

		:global(.sheet-content-icon-16) {
			width: 1rem;
			height: 1rem;
		}

		:global(.sheet-content-base) {
			position: fixed;
			z-index: 50;
			display: flex;
			flex-direction: column;
			gap: 1rem;
			background-color: var(--background);
			box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
			transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
			transition-duration: 150ms;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		}

		:global(.sheet-content-base[data-state="closed"]) {
			animation: exit 300ms cubic-bezier(0.4, 0, 0.2, 1) 0s 1 normal none;
			transition-duration: 300ms;
		}

		:global(.sheet-content-base[data-state="open"]) {
			animation: enter 500ms cubic-bezier(0.4, 0, 0.2, 1) 0s 1 normal none;
			transition-duration: 500ms;
		}

		:global(.sheet-content-top) {
			inset-inline: 0;
			top: 0;
			height: auto;
			border-bottom-style: solid;
			border-bottom-width: 1px;
		}

		:global(.sheet-content-top[data-state="closed"]) {
			--exit-translate-y: -100%;
		}

		:global(.sheet-content-top[data-state="open"]) {
			--enter-translate-y: -100%;
		}

		:global(.sheet-content-bottom) {
			inset-inline: 0;
			bottom: 0;
			height: auto;
			border-top-style: solid;
			border-top-width: 1px;
		}

		:global(.sheet-content-bottom[data-state="closed"]) {
			--exit-translate-y: 100%;
		}

		:global(.sheet-content-bottom[data-state="open"]) {
			--enter-translate-y: 100%;
		}

		:global(.sheet-content-left) {
			inset-block: 0;
			left: 0;
			height: 100%;
			width: 75%;
			border-right-style: solid;
			border-right-width: 1px;
		}

		:global(.sheet-content-left[data-state="closed"]) {
			--exit-translate-x: -100%;
		}

		:global(.sheet-content-left[data-state="open"]) {
			--enter-translate-x: -100%;
		}

		@media (width >= 40rem) {
			:global(.sheet-content-left) {
				max-width: 24rem;
			}
		}

		:global(.sheet-content-right) {
			inset-block: 0;
			right: 0;
			height: 100%;
			width: 75%;
			border-left-style: solid;
			border-left-width: 1px;
		}

		:global(.sheet-content-right[data-state="closed"]) {
			--exit-translate-x: 100%;
		}

		:global(.sheet-content-right[data-state="open"]) {
			--enter-translate-x: 100%;
		}

		@media (width >= 40rem) {
			:global(.sheet-content-right) {
				max-width: 24rem;
			}
		}
	}
</style>
