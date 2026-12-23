<script lang="ts">
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: DropdownMenuPrimitive.SeparatorProps = $props();
</script>

<DropdownMenuPrimitive.Separator
	bind:ref
	data-slot="dropdown-menu-separator"
	class={cn('dropdown-menu-separator', className)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.dropdown-menu-separator) {
			margin-inline: -0.25rem;
			margin-block: 0.25rem;
			height: 1px;
			background-color: var(--border);
		}
	}
</style>
