<script lang="ts">
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: DropdownMenuPrimitive.SubContentProps = $props();
</script>

<DropdownMenuPrimitive.SubContent
	bind:ref
	data-slot="dropdown-menu-sub-content"
	class={cn(
		'dropdown-menu-sub-content',
		className
	)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.dropdown-menu-sub-content) {
			z-index: 50;
			min-width: 8rem;
			transform-origin: var(--radix-dropdown-menu-content-transform-origin);
			overflow: hidden;
			border-radius: var(--radius-md);
			border-style: solid;
			border-width: 1px;
			background-color: var(--popover);
			padding: 0.25rem;
			color: var(--popover-foreground);
			box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
		}

		:global(.dropdown-menu-sub-content[data-side="bottom"]) {
			--enter-translate-y: calc(2*var(--spacing)*-1);
		}

		:global(.dropdown-menu-sub-content[data-side="left"]) {
			--enter-translate-x: calc(2*var(--spacing));
		}

		:global(.dropdown-menu-sub-content[data-side="right"]) {
			--enter-translate-x: calc(2*var(--spacing)*-1);
		}

		:global(.dropdown-menu-sub-content[data-side="top"]) {
			--enter-translate-y: calc(2*var(--spacing));
		}

		:global(.dropdown-menu-sub-content[data-state="closed"]) {
			animation: exit .15s ease 0s 1 normal none;
			--exit-opacity: 0;
			--exit-opacity: 0;
			--exit-scale: 95%;
			--exit-scale: .95;
		}

		:global(.dropdown-menu-sub-content[data-state="open"]) {
			animation: enter .15s ease 0s 1 normal none;
			--enter-opacity: 0;
			--enter-opacity: 0;
			--enter-scale: 95%;
			--enter-scale: .95;
		}
	}
</style>
