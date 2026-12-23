<script lang="ts">
	import { Dialog as SheetPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: SheetPrimitive.TitleProps = $props();
</script>

<SheetPrimitive.Title
	bind:ref
	data-slot="sheet-title"
	class={cn('sheet-title', className)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.sheet-title) {
			font-weight: 700;
			color: var(--foreground);
		}
	}
</style>
