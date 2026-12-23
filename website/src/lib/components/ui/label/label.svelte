<script lang="ts">
	import { Label as LabelPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: LabelPrimitive.RootProps = $props();
</script>

<LabelPrimitive.Root
	bind:ref
	data-slot="label"
	class={cn(
		'label-3',
		className
	)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.label-3) {
			display: flex;
			align-items: center;
			gap: 0.5rem;
			font-size: 0.875rem;
			line-height: 1;
			font-weight: 500;
			-webkit-user-select: none;
			user-select: none;
		}

		:global(.label-3:is(:where(.group)[data-disabled="true"] *)) {
			pointer-events: none;
			opacity: 50%;
		}

		:global(.label-3:is(:where(.peer):disabled ~ *)) {
			cursor: not-allowed;
			opacity: 50%;
		}
	}
</style>
