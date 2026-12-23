<script lang="ts">
	import { cn } from '$lib/utils.js';
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';

	let {
		ref = $bindable(null),
		class: className,
		inset,
		variant = 'default',
		...restProps
	}: DropdownMenuPrimitive.ItemProps & {
		inset?: boolean;
		variant?: 'default' | 'destructive';
	} = $props();
</script>

<DropdownMenuPrimitive.Item
	bind:ref
	data-slot="dropdown-menu-item"
	data-inset={inset}
	data-variant={variant}
	class={cn(
		"dropdown-menu-item",
		className
	)}
	{...restProps}
>
	{@render restProps.children?.()}
</DropdownMenuPrimitive.Item>

<style>
	@layer ui {
		:global(.dropdown-menu-item) {
			position: relative;
			display: flex;
			cursor: pointer;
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
			:global(.dropdown-menu-item) {
				outline: 2px solid transparent;
				outline-offset: 2px;
			}
		}

		:global(.dropdown-menu-item[data-highlighted]) {
			background-color: var(--accent);
			color: var(--accent-foreground);
		}

		:global(.dropdown-menu-item[data-disabled]) {
			pointer-events: none;
			opacity: 50%;
		}

		:global(.dropdown-menu-item[data-inset]) {
			padding-left: 2rem;
		}

		:global(.dropdown-menu-item[data-variant="destructive"]) {
			color: var(--destructive);
		}

		:global(.dropdown-menu-item[data-variant="destructive"][data-highlighted]) {
			background-color: color-mix(in oklab, var(--destructive) 10%, transparent);
			color: var(--destructive);
		}

		:global(.dropdown-menu-item:is(.dark *)[data-variant="destructive"][data-highlighted]) {
			background-color: color-mix(in oklab, var(--destructive) 20%, transparent);
		}

		:global(.dropdown-menu-item svg) {
			pointer-events: none;
			flex-shrink: 0;
		}

		:global(:where(.dropdown-menu-item svg)) {
			width: 1rem;
			height: 1rem;
		}

		:global(.dropdown-menu-item svg:not([class*='tone-'])) {
			color: var(--muted-foreground);
		}

		:global(:is(.dropdown-menu-item[data-variant="destructive"] > *):is(svg)) {
			color: var(--destructive) !important;
		}
	}
</style>
