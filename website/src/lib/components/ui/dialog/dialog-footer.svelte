<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
	bind:this={ref}
	data-slot="dialog-footer"
	class={cn('dialog-footer-inline', className)}
	{...restProps}
>
	{@render children?.()}
</div>

<style>
	@layer ui {
		:global(.dialog-footer-inline) {
			display: flex;
			flex-direction: column-reverse;
			gap: 0.5rem;
		}

		@media (width >= 40rem) {
			:global(.dialog-footer-inline) {
				flex-direction: row;
				justify-content: flex-end;
			}
		}
	}
</style>
