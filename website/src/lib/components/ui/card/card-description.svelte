<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLParagraphElement>> = $props();
</script>

<p
	bind:this={ref}
	data-slot="card-description"
	class={cn('card-description-note', className)}
	{...restProps}
>
	{@render children?.()}
</p>

<style>
	@layer ui {
		:global(.card-description-note) {
			font-size: 0.875rem;
			line-height: 1.4286;
			color: var(--muted-foreground);
		}
	}
</style>
