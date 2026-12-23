<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLElement>> = $props();
</script>

<caption
	bind:this={ref}
	data-slot="table-caption"
	class={cn('table-caption-note', className)}
	{...restProps}
>
	{@render children?.()}
</caption>

<style>
	@layer ui {
		:global(.table-caption-note) {
			margin-top: 1rem;
			font-size: 0.875rem;
			line-height: 1.4286;
			color: var(--muted-foreground);
		}
	}
</style>
