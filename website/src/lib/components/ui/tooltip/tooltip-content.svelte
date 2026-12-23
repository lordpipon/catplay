<script lang="ts">
	import { Tooltip as TooltipPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';
	import { browser } from '$app/environment';

	let {
		ref = $bindable(null),
		class: className,
		sideOffset = 0,
		side = 'top',
		children,
		arrowClasses,
		...restProps
	}: TooltipPrimitive.ContentProps & {
		arrowClasses?: string;
	} = $props();
</script>

{#if browser}
	<TooltipPrimitive.Portal>
		<TooltipPrimitive.Content
			bind:ref
			data-slot="tooltip-content"
			{sideOffset}
			{side}
			class={cn(
				'tooltip-content',
				className
			)}
			{...restProps}
		>
			{@render children?.()}
			<TooltipPrimitive.Arrow>
				{#snippet child({ props })}
					<div
						class={cn(
							'tooltip-content-part',
							side === 'top' && 'tooltip-content-state',
							side === 'bottom' && 'tooltip-content-state-2',
							side === 'right' && 'tooltip-content-state-3',
							side === 'left' && 'tooltip-content-state-4',
							arrowClasses
						)}
						{...props}
					></div>
				{/snippet}
			</TooltipPrimitive.Arrow>
		</TooltipPrimitive.Content>
	</TooltipPrimitive.Portal>
{/if}

<style>
	@layer ui {
		:global(.tooltip-content) {
			z-index: 50;
			width: fit-content;
			transform-origin: var(--bits-tooltip-content-transform-origin);
			animation: enter .15s ease 0s 1 normal none;
			border-radius: var(--radius-md);
			background-color: var(--primary);
			padding-inline: 0.75rem;
			padding-block: 0.375rem;
			font-size: 0.75rem;
			line-height: 1.3333;
			font-weight: 700;
			text-wrap: balance;
			color: var(--primary-foreground);
			--enter-opacity: 0;
			--enter-opacity: 0;
			--enter-scale: 95%;
			--enter-scale: .95;
		}

		:global(.tooltip-content[data-side="bottom"]) {
			--enter-translate-y: calc(2*var(--spacing)*-1);
		}

		:global(.tooltip-content[data-side="left"]) {
			--enter-translate-x: calc(2*var(--spacing));
		}

		:global(.tooltip-content[data-side="right"]) {
			--enter-translate-x: calc(2*var(--spacing)*-1);
		}

		:global(.tooltip-content[data-side="top"]) {
			--enter-translate-y: calc(2*var(--spacing));
		}

		:global(.tooltip-content[data-state="closed"]) {
			animation: exit .15s ease 0s 1 normal none;
			--exit-opacity: 0;
			--exit-opacity: 0;
			--exit-scale: 95%;
			--exit-scale: .95;
		}

		:global(.tooltip-content-part) {
			z-index: 50;
			width: 0.625rem;
			height: 0.625rem;
			rotate: 45deg;
			border-radius: 2px;
			background-color: var(--primary);
		}

		:global(.tooltip-content-state) {
			translate: 50% calc(-50% + 2px);
		}

		:global(.tooltip-content-state-2) {
			translate: -50% calc((-50% + 1px) * -1);
		}

		:global(.tooltip-content-state-3) {
			translate: calc(50% + 2px) 50%;
		}

		:global(.tooltip-content-state-4) {
			translate: 0 calc((50% - 3px) * -1);
		}
	}
</style>
