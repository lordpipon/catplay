<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';

	let { class: className = '', children }: { class?: string; children?: Snippet } = $props();
</script>

<kbd
	class={cn(
		'kbd-key',
		className
	)}
>
	{@render children?.()}
</kbd>

<style>
	@layer components {
		:global(.kbd-key) {
			display: inline-flex;
			height: 1.25rem;
			min-width: 1.25rem;
			align-items: center;
			justify-content: center;
			gap: 0.125rem;
			border-radius: 0.25rem;
			border-style: solid;
			border-width: 1px;
			padding-inline: 0.375rem;
			font-family: ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji';
			font-size: 10px;
			line-height: 1;
			font-weight: 500;
			-webkit-user-select: none;
			user-select: none;
		}
	}
</style>
