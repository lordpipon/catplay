<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ArrowRight01Icon } from '@hugeicons/core-free-icons';
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		inset,
		children,
		...restProps
	}: DropdownMenuPrimitive.SubTriggerProps & {
		inset?: boolean;
	} = $props();
</script>

<DropdownMenuPrimitive.SubTrigger
	bind:ref
	data-slot="dropdown-menu-sub-trigger"
	data-inset={inset}
	class={cn(
		"dropdown-menu-sub-trigger",
		className
	)}
	{...restProps}
>
	{@render children?.()}
	<HugeiconsIcon icon={ArrowRight01Icon} class="dropdown-menu-sub-trigger-icon-16" />
</DropdownMenuPrimitive.SubTrigger>

<style>
	@layer ui {
		:global(.dropdown-menu-sub-trigger) {
			display: flex;
			cursor: default;
			align-items: center;
			gap: 0.5rem;
			border-radius: var(--radius-md);
			padding-inline: 0.5rem;
			padding-block: 0.375rem;
			font-size: 0.875rem;
			line-height: 1.4286;
			outline-style: none;
			-webkit-user-select: none;
			user-select: none;
		}

		@media (forced-colors: active) {
			:global(.dropdown-menu-sub-trigger) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		:global(.dropdown-menu-sub-trigger[data-highlighted]) {
			background-color: var(--accent);
			color: var(--accent-foreground);
		}

		:global(.dropdown-menu-sub-trigger[data-disabled]) {
			pointer-events: none;
			opacity: 50%;
		}

		:global(.dropdown-menu-sub-trigger[data-inset]) {
			padding-left: 2rem;
		}

		:global(.dropdown-menu-sub-trigger[data-state="open"]) {
			background-color: var(--accent);
			color: var(--accent-foreground);
		}

		:global(.dropdown-menu-sub-trigger svg) {
			pointer-events: none;
			flex-shrink: 0;
		}

		:global(:where(.dropdown-menu-sub-trigger svg)) {
			width: 1rem;
			height: 1rem;
		}

		:global(.dropdown-menu-sub-trigger svg:not([class*='tone-'])) {
			color: var(--muted-foreground);
		}

		:global(.dropdown-menu-sub-trigger-icon-16) {
			margin-left: auto;
			width: 1rem;
			height: 1rem;
		}
	}
</style>
