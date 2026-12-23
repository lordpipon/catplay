<script lang="ts">
	import { Slider as SliderPrimitive } from 'bits-ui';
	import { cn, type WithoutChildrenOrChild } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		value = $bindable(),
		orientation = 'horizontal',
		class: className,
		...restProps
	}: WithoutChildrenOrChild<SliderPrimitive.RootProps> = $props();
</script>

<SliderPrimitive.Root
	bind:ref
	bind:value={value as never}
	data-slot="slider"
	{orientation}
	class={cn(
		'slider',
		className
	)}
	{...restProps}
>
	{#snippet children({ thumbs })}
		<span
			data-orientation={orientation}
			data-slot="slider-track"
			class={cn(
				'slider-copy'
			)}
		>
			<SliderPrimitive.Range
				data-slot="slider-range"
				class={cn(
					'slider-range'
				)}
			/>
		</span>
		{#each thumbs as thumb (thumb)}
			<SliderPrimitive.Thumb
				data-slot="slider-thumb"
				index={thumb}
				aria-label={restProps["aria-label"]}
				class="slider-thumb"
			/>
		{/each}
	{/snippet}
</SliderPrimitive.Root>

<style>
	@layer ui {
		:global(.slider) {
			position: relative;
			display: flex;
			width: 100%;
			touch-action: none;
			align-items: center;
			-webkit-user-select: none;
			user-select: none;
		}

		:global(.slider[data-disabled]) {
			opacity: 50%;
		}

		:global(.slider[data-orientation="vertical"]) {
			height: 100%;
			min-height: 11rem;
			width: auto;
			flex-direction: column;
		}

		:global(.slider-copy) {
			position: relative;
			flex-grow: 1;
			overflow: hidden;
			border-radius: 9999px;
			background-color: var(--muted);
		}

		:global(.slider-copy[data-orientation="horizontal"]) {
			height: 0.375rem;
			width: 100%;
		}

		:global(.slider-copy[data-orientation="vertical"]) {
			height: 100%;
			width: 0.375rem;
		}

		:global(.slider-range) {
			position: absolute;
			background-color: var(--primary);
		}

		:global(.slider-range[data-orientation="horizontal"]) {
			height: 100%;
		}

		:global(.slider-range[data-orientation="vertical"]) {
			width: 100%;
		}

		:global(.slider-thumb) {
			display: block;
			width: 1rem;
			height: 1rem;
			flex-shrink: 0;
			border-radius: 9999px;
			border-style: solid;
			border-width: 1px;
			border-color: var(--primary);
			background-color: var(--background);
			box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
			transition-property: color,box-shadow;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
		}

		@media (hover: hover) {
			:global(.slider-thumb:hover) {
				box-shadow: 0 0 0 4px color-mix(in oklab, var(--ring) 50%, transparent), 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
			}
		}

		:global(.slider-thumb:focus-visible) {
			box-shadow: 0 0 0 4px color-mix(in oklab, var(--ring) 50%, transparent), 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
			outline-style: none;
		}

		@media (forced-colors: active) {
			:global(.slider-thumb:focus-visible) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		:global(.slider-thumb:disabled) {
			pointer-events: none;
			opacity: 50%;
		}
	}
</style>
