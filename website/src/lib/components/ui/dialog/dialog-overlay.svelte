<script lang="ts">
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: DialogPrimitive.OverlayProps = $props();
</script>

<DialogPrimitive.Overlay
	bind:ref
	data-slot="dialog-overlay"
	class={cn(
		'dialog-overlay',
		className
	)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.dialog-overlay) {
			position: fixed;
			inset: 0;
			z-index: 50;
			background-color: color-mix(in oklab, #000 50%, transparent);
		}

		:global(.dialog-overlay[data-state="closed"]) {
			animation: exit .15s ease 0s 1 normal none;
			--exit-opacity: 0;
			--exit-opacity: 0;
		}

		:global(.dialog-overlay[data-state="open"]) {
			animation: enter .15s ease 0s 1 normal none;
			--enter-opacity: 0;
			--enter-opacity: 0;
		}
	}
</style>
