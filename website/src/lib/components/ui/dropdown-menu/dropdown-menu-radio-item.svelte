<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { RadioButtonIcon } from '@hugeicons/core-free-icons';
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import { cn, type WithoutChild } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children: childrenProp,
		...restProps
	}: WithoutChild<DropdownMenuPrimitive.RadioItemProps> = $props();
</script>

<DropdownMenuPrimitive.RadioItem
	bind:ref
	data-slot="dropdown-menu-radio-item"
	class={cn(
		"dropdown-menu-radio-item",
		className
	)}
	{...restProps}
>
	{#snippet children({ checked })}
		<span class="overlay">
			{#if checked}
				<HugeiconsIcon icon={RadioButtonIcon} class="dropdown-menu-radio-item-icon-8" />
			{/if}
		</span>
		{@render childrenProp?.({ checked })}
	{/snippet}
</DropdownMenuPrimitive.RadioItem>

<style>
	@layer ui {
		:global(.dropdown-menu-radio-item) {
			position: relative;
			display: flex;
			cursor: default;
			align-items: center;
			gap: 0.5rem;
			border-radius: var(--radius-md);
			padding-block: 0.375rem;
			padding-right: 0.5rem;
			padding-left: 2rem;
			font-size: 0.875rem;
			line-height: 1.4286;
			outline-style: none;
			-webkit-user-select: none;
			user-select: none;
		}

		@media (forced-colors: active) {
			:global(.dropdown-menu-radio-item) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		:global(.dropdown-menu-radio-item:focus) {
			background-color: var(--accent);
			color: var(--accent-foreground);
		}

		:global(.dropdown-menu-radio-item[data-disabled]) {
			pointer-events: none;
			opacity: 50%;
		}

		:global(.dropdown-menu-radio-item svg) {
			pointer-events: none;
			flex-shrink: 0;
		}

		:global(:where(.dropdown-menu-radio-item svg)) {
			width: 1rem;
			height: 1rem;
		}

		.overlay {
			pointer-events: none;
			position: absolute;
			left: 0.5rem;
			display: flex;
			width: 0.875rem;
			height: 0.875rem;
			align-items: center;
			justify-content: center;
		}

		:global(.dropdown-menu-radio-item-icon-8) {
			width: 0.5rem;
			height: 0.5rem;
			fill: currentcolor;
		}
	}
</style>
