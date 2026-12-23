<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { MoreHorizontalIcon } from '@hugeicons/core-free-icons';
	import { cn, type WithElementRef, type WithoutChildren } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: WithoutChildren<WithElementRef<HTMLAttributes<HTMLSpanElement>>> = $props();
</script>

<span
	bind:this={ref}
	aria-hidden="true"
	data-slot="pagination-ellipsis"
	class={cn('pagination-ellipsis-center', className)}
	{...restProps}
>
	<HugeiconsIcon icon={MoreHorizontalIcon} class="pagination-ellipsis-icon-16" />
	<span class="sr-only">{m.more_pages()}</span>
</span>

<style>
	@layer ui {
		:global(.pagination-ellipsis-center) {
			display: flex;
			width: 2.25rem;
			height: 2.25rem;
			align-items: center;
			justify-content: center;
		}

		:global(.pagination-ellipsis-icon-16) {
			width: 1rem;
			height: 1rem;
		}
	}
</style>
