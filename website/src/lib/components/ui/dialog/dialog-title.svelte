<script lang="ts">
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: DialogPrimitive.TitleProps = $props();
</script>

<DialogPrimitive.Title
	bind:ref
	data-slot="dialog-title"
	class={cn('dialog-title', className)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.dialog-title) {
			font-size: 1.125rem;
			line-height: 1;
			font-weight: 700;
		}
	}
</style>
