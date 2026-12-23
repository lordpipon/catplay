<script lang="ts">
	import { Dialog as SheetPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: SheetPrimitive.OverlayProps = $props();

	export { className as class };
</script>

<SheetPrimitive.Overlay
	bind:ref
	data-slot="sheet-overlay"
	class={cn(
		'sheet-overlay',
		className
	)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.sheet-overlay) {
			position: fixed;
			inset: 0;
			z-index: 50;
			background-color: color-mix(in oklab, #000 50%, transparent);
		}

		:global(.sheet-overlay[data-state="closed"]) {
			animation: exit .15s ease 0s 1 normal none;
			--exit-opacity: 0;
			--exit-opacity: 0;
		}

		:global(.sheet-overlay[data-state="open"]) {
			animation: enter .15s ease 0s 1 normal none;
			--enter-opacity: 0;
			--enter-opacity: 0;
		}
	}
</style>
