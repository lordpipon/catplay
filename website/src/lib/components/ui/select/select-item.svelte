<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Tick01Icon } from '@hugeicons/core-free-icons';
	import { Select as SelectPrimitive } from 'bits-ui';
	import { cn, type WithoutChild } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		value,
		label,
		children: childrenProp,
		...restProps
	}: WithoutChild<SelectPrimitive.ItemProps> = $props();
</script>

<SelectPrimitive.Item
	bind:ref
	{value}
	data-slot="select-item"
	class={cn(
		"select-item",
		className
	)}
	{...restProps}
>
	{#snippet children({ selected, highlighted })}
		<span class="overlay">
			{#if selected}
				<HugeiconsIcon icon={Tick01Icon} class="select-item-icon-16" />
			{/if}
		</span>
		{#if childrenProp}
			{@render childrenProp({ selected, highlighted })}
		{:else}
			{label || value}
		{/if}
	{/snippet}
</SelectPrimitive.Item>

<style>
	@layer ui {
		:global(.select-item) {
			position: relative;
			display: flex;
			width: 100%;
			cursor: default;
			align-items: center;
			gap: 0.5rem;
			border-radius: var(--radius-md);
			padding-block: 0.375rem;
			padding-right: 2rem;
			padding-left: 0.5rem;
			font-size: 0.875rem;
			line-height: 1.4286;
			outline-style: none;
			-webkit-user-select: none;
			user-select: none;
		}

		@media (forced-colors: active) {
			:global(.select-item) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		:global(.select-item[data-disabled]) {
			pointer-events: none;
			opacity: 50%;
		}

		:global(.select-item[data-highlighted]) {
			background-color: var(--accent);
			color: var(--accent-foreground);
		}

		:global(.select-item svg) {
			pointer-events: none;
			flex-shrink: 0;
		}

		:global(:where(.select-item svg)) {
			width: 1rem;
			height: 1rem;
		}

		:global(.select-item svg:not([class*='tone-'])) {
			color: var(--muted-foreground);
		}

		:global(:is(.select-item > *):is(span):last-child) {
			display: flex;
			align-items: center;
			gap: 0.5rem;
		}

		.overlay {
			position: absolute;
			right: 0.5rem;
			display: flex;
			width: 0.875rem;
			height: 0.875rem;
			align-items: center;
			justify-content: center;
		}

		:global(.select-item-icon-16) {
			width: 1rem;
			height: 1rem;
		}
	}
</style>
