<script lang="ts">
	import { Separator } from '$lib/components/ui/separator/index.js';
	import { cn } from '$lib/utils.js';
	import type { ComponentProps } from 'svelte';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: ComponentProps<typeof Separator> = $props();
</script>

<Separator
	bind:ref
	data-slot="sidebar-separator"
	data-sidebar="separator"
	class={cn('sidebar-separator-separator', className)}
	{...restProps}
/>

<style>
	@layer components {
		:global(.sidebar-separator-separator) {
			margin-inline: 0.5rem;
			width: auto;
			background-color: var(--sidebar-border);
		}
	}
</style>
