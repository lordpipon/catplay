<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		showIcon = false,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLElement>> & {
		showIcon?: boolean;
	} = $props();

	// Random width between 50% and 90%
	const width = `${Math.floor(Math.random() * 40) + 50}%`;
</script>

<div
	bind:this={ref}
	data-slot="sidebar-menu-skeleton"
	data-sidebar="menu-skeleton"
	class={cn('sidebar-menu-skeleton-inline', className)}
	{...restProps}
>
	{#if showIcon}
		<Skeleton class="sidebar-menu-skeleton-skeleton" data-sidebar="menu-skeleton-icon" />
	{/if}
	<Skeleton
		class="sidebar-menu-skeleton-skeleton-2"
		data-sidebar="menu-skeleton-text"
		style="--skeleton-width: {width};"
	/>
	{@render children?.()}
</div>

<style>
	@layer ui {
		:global(.sidebar-menu-skeleton-inline) {
			display: flex;
			height: 2rem;
			align-items: center;
			gap: 0.5rem;
			border-radius: var(--radius-md);
			padding-inline: 0.5rem;
		}
	}

	@layer components {
		:global(.sidebar-menu-skeleton-skeleton) {
			width: 1rem;
			height: 1rem;
			border-radius: var(--radius-md);
		}

		:global(.sidebar-menu-skeleton-skeleton-2) {
			height: 1rem;
			max-width: var(--skeleton-width);
			flex: 1;
		}
	}
</style>
