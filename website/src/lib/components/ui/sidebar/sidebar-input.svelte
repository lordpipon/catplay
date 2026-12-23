<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { Input } from '$lib/components/ui/input/index.js';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		value = $bindable(''),
		class: className,
		...restProps
	}: ComponentProps<typeof Input> = $props();
</script>

<Input
	bind:ref
	bind:value
	data-slot="sidebar-input"
	data-sidebar="input"
	class={cn('sidebar-input-input', className)}
	{...restProps}
/>

<style>
	@layer components {
		:global(.sidebar-input-input) {
			height: 2rem;
			width: 100%;
			background-color: var(--background);
			box-shadow: none;
		}
	}
</style>
