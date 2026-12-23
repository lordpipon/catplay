<script lang="ts">
	import { cn } from '$lib/utils.js';
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';

	let {
		ref = $bindable(null),
		sideOffset = 4,
		portalProps,
		class: className,
		...restProps
	}: DropdownMenuPrimitive.ContentProps & {
		portalProps?: DropdownMenuPrimitive.PortalProps;
	} = $props();
</script>

<DropdownMenuPrimitive.Portal {...portalProps}>
	<DropdownMenuPrimitive.Content
		bind:ref
		data-slot="dropdown-menu-content"
		{sideOffset}
		class={cn(
			'dropdown-menu-content',
			className
		)}
		{...restProps}
	>
		{@render restProps.children?.()}
	</DropdownMenuPrimitive.Content>
</DropdownMenuPrimitive.Portal>

<style>
	@layer ui {
		:global(.dropdown-menu-content) {
			z-index: 50;
			max-height: var(--radix-dropdown-menu-content-available-height);
			min-width: 8rem;
			transform-origin: var(--radix-dropdown-menu-content-transform-origin);
			overflow-x: hidden;
			overflow-y: auto;
			border-radius: var(--radius-md);
			border-style: solid;
			border-width: 1px;
			background-color: var(--popover);
			padding: 0.25rem;
			color: var(--popover-foreground);
			box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
		}

		:global(.dropdown-menu-content[data-side="bottom"]) {
			--enter-translate-y: calc(2*var(--spacing)*-1);
		}

		:global(.dropdown-menu-content[data-side="left"]) {
			--enter-translate-x: calc(2*var(--spacing));
		}

		:global(.dropdown-menu-content[data-side="right"]) {
			--enter-translate-x: calc(2*var(--spacing)*-1);
		}

		:global(.dropdown-menu-content[data-side="top"]) {
			--enter-translate-y: calc(2*var(--spacing));
		}

		:global(.dropdown-menu-content[data-state="closed"]) {
			animation: exit .15s ease 0s 1 normal none;
			--exit-opacity: 0;
			--exit-opacity: 0;
			--exit-scale: 95%;
			--exit-scale: .95;
		}

		:global(.dropdown-menu-content[data-state="open"]) {
			animation: enter .15s ease 0s 1 normal none;
			--enter-opacity: 0;
			--enter-opacity: 0;
			--enter-scale: 95%;
			--enter-scale: .95;
		}
	}
</style>
