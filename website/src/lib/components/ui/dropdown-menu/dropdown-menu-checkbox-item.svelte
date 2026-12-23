<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Tick01Icon, MinusSignIcon } from '@hugeicons/core-free-icons';
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import { cn, type WithoutChildrenOrChild } from '$lib/utils.js';
	import type { Snippet } from 'svelte';

	let {
		ref = $bindable(null),
		checked = $bindable(false),
		indeterminate = $bindable(false),
		class: className,
		children: childrenProp,
		...restProps
	}: WithoutChildrenOrChild<DropdownMenuPrimitive.CheckboxItemProps> & {
		children?: Snippet;
	} = $props();
</script>

<DropdownMenuPrimitive.CheckboxItem
	bind:ref
	bind:checked
	bind:indeterminate
	data-slot="dropdown-menu-checkbox-item"
	class={cn(
		"dropdown-menu-checkbox-item",
		className
	)}
	{...restProps}
>
	{#snippet children({ checked, indeterminate })}
		<span class="overlay">
			{#if indeterminate}
				<HugeiconsIcon icon={MinusSignIcon} class="dropdown-menu-checkbox-item-icon-16" />
			{:else}
				<HugeiconsIcon icon={Tick01Icon} class={cn('dropdown-menu-checkbox-item-icon-16', !checked && 'dropdown-menu-checkbox-item-icon')} />
			{/if}
		</span>
		{@render childrenProp?.()}
	{/snippet}
</DropdownMenuPrimitive.CheckboxItem>

<style>
	@layer ui {
		:global(.dropdown-menu-checkbox-item) {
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
			:global(.dropdown-menu-checkbox-item) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		:global(.dropdown-menu-checkbox-item:focus) {
			background-color: var(--accent);
			color: var(--accent-foreground);
		}

		:global(.dropdown-menu-checkbox-item[data-disabled]) {
			pointer-events: none;
			opacity: 50%;
		}

		:global(.dropdown-menu-checkbox-item svg) {
			pointer-events: none;
			flex-shrink: 0;
		}

		:global(:where(.dropdown-menu-checkbox-item svg)) {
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

		:global(.dropdown-menu-checkbox-item-icon-16) {
			width: 1rem;
			height: 1rem;
		}

		:global(.dropdown-menu-checkbox-item-icon) {
			color: transparent;
		}
	}
</style>
