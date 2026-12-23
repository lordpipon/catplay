<script lang="ts">
	import { ScrollArea as ScrollAreaPrimitive } from 'bits-ui';
	import { cn, type WithoutChild } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		orientation = 'vertical',
		children,
		...restProps
	}: WithoutChild<ScrollAreaPrimitive.ScrollbarProps> = $props();
</script>

<ScrollAreaPrimitive.Scrollbar
	bind:ref
	data-slot="scroll-area-scrollbar"
	{orientation}
	class={cn(
		'scroll-area-scrollbar',
		orientation === 'vertical' && 'scroll-area-scrollbar-2',
		orientation === 'horizontal' && 'scroll-area-scrollbar-3',
		className
	)}
	{...restProps}
>
	{@render children?.()}
	<ScrollAreaPrimitive.Thumb
		data-slot="scroll-area-thumb"
		class="scroll-area-scrollbar-scroll-area-thumb"
	/>
</ScrollAreaPrimitive.Scrollbar>

<style>
	@layer ui {
		:global(.scroll-area-scrollbar) {
			display: flex;
			touch-action: none;
			padding: 1px;
			transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
			-webkit-user-select: none;
			user-select: none;
		}

		:global(.scroll-area-scrollbar-scroll-area-thumb) {
			position: relative;
			flex: 1;
			border-radius: 9999px;
			background-color: var(--border);
		}

		:global(.scroll-area-scrollbar-2) {
			height: 100%;
			width: 0.625rem;
			border-left-style: solid;
			border-left-width: 1px;
			border-left-color: transparent;
		}

		:global(.scroll-area-scrollbar-3) {
			height: 0.625rem;
			flex-direction: column;
			border-top-style: solid;
			border-top-width: 1px;
			border-top-color: transparent;
		}
	}
</style>
