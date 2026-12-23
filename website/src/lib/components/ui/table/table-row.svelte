<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLTableRowElement>> = $props();
</script>

<tr
	bind:this={ref}
	data-slot="table-row"
	class={cn(
		'table-row-line',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</tr>

<style>
	@layer ui {
		:global(.table-row-line) {
			border-bottom-style: solid;
			border-bottom-width: 1px;
			transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
		}

		@media (hover: hover) {
			:global(.table-row-line:hover) {
				background-color: var(--muted);
			}
		}

		:global(.table-row-line[data-state="selected"]) {
			background-color: var(--muted);
		}
	}
</style>
