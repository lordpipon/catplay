<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import * as Dialog from './index.js';
	import { cn, type WithoutChildrenOrChild } from '$lib/utils.js';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Cancel01Icon } from '@hugeicons/core-free-icons';
	import { swipeToDismiss } from '$lib/utils/swipe-dismiss';

	let {
		ref = $bindable(null),
		class: className,
		portalProps,
		children,
		sheet = true,
		...restProps
	}: WithoutChildrenOrChild<DialogPrimitive.ContentProps> & {
		portalProps?: DialogPrimitive.PortalProps;
		children: Snippet;
		sheet?: boolean;
	} = $props();

	let closeButton = $state<HTMLButtonElement | null>(null);

	$effect(() => {
		if (!ref || !sheet) return;
		return swipeToDismiss(ref, {
			direction: 'down',
			enabled: () => window.matchMedia('(max-width: 639px)').matches,
			onDismiss: () => closeButton?.click(),
			getBackdrop: () =>
				document.querySelector<HTMLElement>('[data-slot="dialog-overlay"][data-state="open"]')
		});
	});
</script>

<Dialog.Portal {...portalProps}>
	<Dialog.Overlay />
	<DialogPrimitive.Content
		bind:ref
		data-slot="dialog-content"
		class={cn(
			"dialog-content-2",
			sheet &&
				"dialog-content-3",
			className
		)}
		{...restProps}
	>
		{#if sheet}
			<div
				aria-hidden="true"
				class="dot-2"
			></div>
		{/if}
		{@render children?.()}
		<DialogPrimitive.Close
			bind:ref={closeButton}
			class="dialog-content-dialog-close"
		>
			<HugeiconsIcon icon={Cancel01Icon} />
			<span class="sr-only">{m.close()}</span>
		</DialogPrimitive.Close>
	</DialogPrimitive.Content>
</Dialog.Portal>

<style>
	@layer ui {
		:global(.dialog-content-2) {
			position: fixed;
			top: 50%;
			left: 50%;
			z-index: 50;
			display: grid;
			width: 100%;
			max-width: calc(100% - 2rem);
			translate: -50% -50%;
			gap: 1rem;
			border-radius: var(--radius);
			border-style: solid;
			border-width: 1px;
			background-color: var(--background);
			padding: 1.5rem;
			box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
			transition-duration: 200ms;
		}

		:global(.dialog-content-2[data-state="closed"]) {
			animation: exit 200ms ease 0s 1 normal none;
			--exit-opacity: 0;
			--exit-opacity: 0;
			--exit-scale: 95%;
			--exit-scale: .95;
		}

		:global(.dialog-content-2[data-state="open"]) {
			animation: enter 200ms ease 0s 1 normal none;
			--enter-opacity: 0;
			--enter-opacity: 0;
			--enter-scale: 95%;
			--enter-scale: .95;
		}

		@media (width >= 40rem) {
			:global(.dialog-content-2) {
				max-width: 32rem;
			}
		}

		.dot-2 {
			margin-top: -0.75rem;
			margin-bottom: -0.5rem;
			height: 0.25rem;
			width: 2.5rem;
			align-self: center;
			justify-self: center;
			border-radius: 9999px;
			background-color: color-mix(in oklab, var(--muted-foreground) 30%, transparent);
		}

		@media (width >= 40rem) {
			.dot-2 {
				display: none;
			}
		}

		:global(.dialog-content-dialog-close) {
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
			:global(.dialog-content-dialog-close:hover) {
				opacity: 100%;
			}
		}

		:global(.dialog-content-dialog-close:focus) {
			box-shadow: 0 0 0 2px var(--background), 0 0 0 4px var(--ring);
			outline-style: none;
		}

		@media (forced-colors: active) {
			:global(.dialog-content-dialog-close:focus) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		:global(.dialog-content-dialog-close:disabled) {
			pointer-events: none;
		}

		:global(.dialog-content-dialog-close svg) {
			pointer-events: none;
			flex-shrink: 0;
		}

		:global(:where(.dialog-content-dialog-close svg)) {
			width: 1rem;
			height: 1rem;
		}

		@media (width < 40rem) {
			:global(.dialog-content-3) {
				top: auto;
				bottom: 0;
				left: 0;
				max-height: 90dvh;
				max-width: none;
				translate: 0 0;
				overflow-y: auto;
				overscroll-behavior: contain;
				border-top-left-radius: var(--radius);
				border-top-right-radius: var(--radius);
				border-bottom-right-radius: 0;
				border-bottom-left-radius: 0;
				border-inline-style: solid;
				border-inline-width: 0px;
				border-bottom-style: solid;
				border-bottom-width: 0px;
				padding-bottom: calc(1.5rem + env(safe-area-inset-bottom));
			}
		}

		@media (width < 40rem) {
			:global(.dialog-content-3[data-state="closed"]) {
				--exit-scale: 100%;
				--exit-scale: 1;
				--exit-translate-y: 25%;
			}
		}

		@media (width < 40rem) {
			:global(.dialog-content-3[data-state="open"]) {
				--enter-scale: 100%;
				--enter-scale: 1;
				--enter-translate-y: 25%;
			}
		}
	}
</style>
