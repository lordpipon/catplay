<script lang="ts">
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';
	import type { ComponentProps } from 'svelte';

	let {
		ref = $bindable(null),
		class: className,
		inset,
		...restProps
	}: ComponentProps<typeof DropdownMenuPrimitive.GroupHeading> & {
		inset?: boolean;
	} = $props();
</script>

<DropdownMenuPrimitive.GroupHeading
	bind:ref
	data-slot="dropdown-menu-group-heading"
	data-inset={inset}
	class={cn('dropdown-menu-group-heading', className)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.dropdown-menu-group-heading) {
			padding-inline: 0.5rem;
			padding-block: 0.375rem;
			font-size: 0.875rem;
			line-height: 1.4286;
			font-weight: 700;
		}

		:global(.dropdown-menu-group-heading[data-inset]) {
			padding-left: 2rem;
		}
	}
</style>
