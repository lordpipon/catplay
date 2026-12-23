<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ArrowUp01Icon } from '@hugeicons/core-free-icons';
	import { Select as SelectPrimitive } from 'bits-ui';
	import { cn, type WithoutChildrenOrChild } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: WithoutChildrenOrChild<SelectPrimitive.ScrollUpButtonProps> = $props();
</script>

<SelectPrimitive.ScrollUpButton
	bind:ref
	data-slot="select-scroll-up-button"
	class={cn('select-scroll-up-button', className)}
	{...restProps}
>
	<HugeiconsIcon icon={ArrowUp01Icon} class="select-scroll-up-button-icon-16" />
</SelectPrimitive.ScrollUpButton>

<style>
	@layer ui {
		:global(.select-scroll-up-button) {
			display: flex;
			cursor: default;
			align-items: center;
			justify-content: center;
			padding-block: 0.25rem;
		}

		:global(.select-scroll-up-button-icon-16) {
			width: 1rem;
			height: 1rem;
		}
	}
</style>
