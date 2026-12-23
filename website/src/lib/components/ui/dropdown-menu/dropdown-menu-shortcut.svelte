<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLSpanElement>> = $props();
</script>

<span
	bind:this={ref}
	data-slot="dropdown-menu-shortcut"
	class={cn('dropdown-menu-shortcut-fine-print', className)}
	{...restProps}
>
	{@render children?.()}
</span>

<style>
	@layer ui {
		:global(.dropdown-menu-shortcut-fine-print) {
			margin-left: auto;
			font-size: 0.75rem;
			line-height: 1.3333;
			letter-spacing: 0.1em;
			color: var(--muted-foreground);
		}
	}
</style>
