<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		inset,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		inset?: boolean;
	} = $props();
</script>

<div
	bind:this={ref}
	data-slot="dropdown-menu-label"
	data-inset={inset}
	class={cn('dropdown-menu-label-spaced', className)}
	{...restProps}
>
	{@render children?.()}
</div>

<style>
	@layer ui {
		:global(.dropdown-menu-label-spaced) {
			padding-inline: 0.5rem;
			padding-block: 0.375rem;
			font-size: 0.875rem;
			line-height: 1.4286;
			font-weight: 700;
		}

		:global(.dropdown-menu-label-spaced[data-inset]) {
			padding-left: 2rem;
		}
	}
</style>
