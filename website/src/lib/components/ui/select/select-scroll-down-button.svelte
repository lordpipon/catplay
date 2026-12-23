<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ArrowDown01Icon } from '@hugeicons/core-free-icons';
	import { Select as SelectPrimitive } from 'bits-ui';
	import { cn, type WithoutChildrenOrChild } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: WithoutChildrenOrChild<SelectPrimitive.ScrollDownButtonProps> = $props();
</script>

<SelectPrimitive.ScrollDownButton
	bind:ref
	data-slot="select-scroll-down-button"
	class={cn('select-scroll-down-button', className)}
	{...restProps}
>
	<HugeiconsIcon icon={ArrowDown01Icon} class="select-scroll-down-button-icon-16" />
</SelectPrimitive.ScrollDownButton>

<style>
	@layer ui {
		:global(.select-scroll-down-button) {
			display: flex;
			cursor: default;
			align-items: center;
			justify-content: center;
			padding-block: 0.25rem;
		}

		:global(.select-scroll-down-button-icon-16) {
			width: 1rem;
			height: 1rem;
		}
	}
</style>
