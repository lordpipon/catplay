<script lang="ts">
	import { Dialog as SheetPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: SheetPrimitive.DescriptionProps = $props();
</script>

<SheetPrimitive.Description
	bind:ref
	data-slot="sheet-description"
	class={cn('sheet-description', className)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.sheet-description) {
			font-size: 0.875rem;
			line-height: 1.4286;
			color: var(--muted-foreground);
		}
	}
</style>
