<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
	bind:this={ref}
	data-slot="dialog-header"
	class={cn('dialog-header-column', className)}
	{...restProps}
>
	{@render children?.()}
</div>

<style>
	@layer ui {
		:global(.dialog-header-column) {
			display: flex;
			flex-direction: column;
			gap: 0.5rem;
			text-align: center;
		}

		@media (width >= 40rem) {
			:global(.dialog-header-column) {
				text-align: left;
			}
		}
	}
</style>
