<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {} = $props();
</script>

<div
	bind:this={ref}
	data-slot="select-label"
	class={cn('select-label-fine-print', className)}
	{...restProps}
>
	{@render children?.()}
</div>

<style>
	@layer ui {
		:global(.select-label-fine-print) {
			padding-inline: 0.5rem;
			padding-block: 0.375rem;
			font-size: 0.75rem;
			line-height: 1.3333;
			color: var(--muted-foreground);
		}
	}
</style>
