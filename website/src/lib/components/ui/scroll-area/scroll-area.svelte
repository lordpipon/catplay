<script lang="ts">
	import { ScrollArea as ScrollAreaPrimitive } from 'bits-ui';
	import { Scrollbar } from './index.js';
	import { cn, type WithoutChild } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		orientation = 'vertical',
		scrollbarXClasses = '',
		scrollbarYClasses = '',
		children,
		...restProps
	}: WithoutChild<ScrollAreaPrimitive.RootProps> & {
		orientation?: 'vertical' | 'horizontal' | 'both' | undefined;
		scrollbarXClasses?: string | undefined;
		scrollbarYClasses?: string | undefined;
	} = $props();
</script>

<ScrollAreaPrimitive.Root
	bind:ref
	data-slot="scroll-area"
	class={cn('scroll-area', className)}
	{...restProps}
>
	<ScrollAreaPrimitive.Viewport
		data-slot="scroll-area-viewport"
		class="scroll-area-viewport"
	>
		{@render children?.()}
	</ScrollAreaPrimitive.Viewport>
	{#if orientation === 'vertical' || orientation === 'both'}
		<Scrollbar orientation="vertical" class={scrollbarYClasses} />
	{/if}
	{#if orientation === 'horizontal' || orientation === 'both'}
		<Scrollbar orientation="horizontal" class={scrollbarXClasses} />
	{/if}
	<ScrollAreaPrimitive.Corner />
</ScrollAreaPrimitive.Root>

<style>
	@layer ui {
		:global(.scroll-area) {
			position: relative;
		}

		:global(.scroll-area-viewport) {
			width: 100%;
			height: 100%;
			border-radius: inherit;
			outline-color: color-mix(in oklab, var(--ring) 50%, transparent);
			transition-property: color,box-shadow;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
		}

		:global(.scroll-area-viewport:focus-visible) {
			box-shadow: 0 0 0 4px color-mix(in oklab, var(--ring) 10%, transparent);
			outline-style: solid;
			outline-width: 1px;
		}

		:global(.scroll-area-viewport:is(.dark *)) {
			outline-color: color-mix(in oklab, var(--ring) 40%, transparent);
		}
	}
</style>
