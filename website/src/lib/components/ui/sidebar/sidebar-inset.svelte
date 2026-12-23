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

<div
	bind:this={ref}
	data-slot="sidebar-inset"
	class={cn(
		'sidebar-inset-main',
		'sidebar-inset-main-2',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>

<style>
	@layer ui {
		:global(.sidebar-inset-main) {
			position: relative;
			display: flex;
			width: 100%;
			flex: 1;
			flex-direction: column;
			background-color: var(--background);
		}

		@media (width >= 48rem) {
			:global(.sidebar-inset-main-2:is(:where(.peer)[data-variant="inset"] ~ *)) {
				margin: 0.5rem;
				margin-left: 0;
				border-radius: var(--radius-xl);
				box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
			}
		}

		@media (width >= 48rem) {
			:global(.sidebar-inset-main-2:is(:where(.peer)[data-variant="inset"] ~ *):is(:where(.peer)[data-state="collapsed"] ~ *)) {
				margin-left: 0.5rem;
			}
		}
	}
</style>
