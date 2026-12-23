<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ArrowDown01Icon } from '@hugeicons/core-free-icons';
	import { Select as SelectPrimitive } from 'bits-ui';
	import { cn, type WithoutChild } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		size = 'default',
		...restProps
	}: WithoutChild<SelectPrimitive.TriggerProps> & {
		size?: 'sm' | 'default';
	} = $props();
</script>

<SelectPrimitive.Trigger
	bind:ref
	data-slot="select-trigger"
	data-size={size}
	class={cn(
		"select-trigger",
		className
	)}
	{...restProps}
>
	{@render children?.()}
	<HugeiconsIcon icon={ArrowDown01Icon} class="select-trigger-icon-16" />
</SelectPrimitive.Trigger>

<style>
	@layer ui {
		:global(.select-trigger) {
			display: flex;
			width: fit-content;
			align-items: center;
			justify-content: space-between;
			gap: 0.5rem;
			border-radius: var(--radius-md);
			border-style: solid;
			border-width: 1px;
			border-color: var(--input);
			background-color: transparent;
			padding-inline: 0.75rem;
			padding-block: 0.5rem;
			font-size: 0.875rem;
			line-height: 1.4286;
			white-space: nowrap;
			transition-property: color,box-shadow;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
			outline-style: none;
		}

		:global(.select-trigger:focus-visible) {
			border-color: var(--ring);
			box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent);
		}

		:global(.select-trigger:disabled) {
			cursor: not-allowed;
			opacity: 50%;
		}

		:global(.select-trigger[aria-invalid="true"]) {
			border-color: var(--destructive);
		}

		:global(.select-trigger[data-placeholder]) {
			color: var(--muted-foreground);
		}

		:global(.select-trigger[data-size="default"]) {
			height: 2.25rem;
		}

		:global(.select-trigger[data-size="sm"]) {
			height: 2rem;
		}

		:global(:is(.select-trigger > *)[data-slot="select-value"]) {
			overflow: hidden;
			-webkit-box-orient: vertical;
			-webkit-line-clamp: 1;
			display: flex;
			align-items: center;
			gap: 0.5rem;
		}

		:global(.select-trigger svg) {
			pointer-events: none;
			flex-shrink: 0;
		}

		:global(:where(.select-trigger svg)) {
			width: 1rem;
			height: 1rem;
		}

		:global(.select-trigger svg:not([class*='tone-'])) {
			color: var(--muted-foreground);
		}

		:global(.select-trigger-icon-16) {
			width: 1rem;
			height: 1rem;
			opacity: 50%;
		}
	}
</style>
