<script lang="ts">
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: DialogPrimitive.DescriptionProps = $props();
</script>

<DialogPrimitive.Description
	bind:ref
	data-slot="dialog-description"
	class={cn('dialog-description', className)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.dialog-description) {
			font-size: 0.875rem;
			line-height: 1.4286;
			color: var(--muted-foreground);
		}
	}
</style>
