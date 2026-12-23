<script lang="ts">
	import type { Separator as SeparatorPrimitive } from 'bits-ui';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: SeparatorPrimitive.RootProps = $props();
</script>

<Separator
	bind:ref
	data-slot="select-separator"
	class={cn('select-separator-separator', className)}
	{...restProps}
/>

<style>
	@layer components {
		:global(.select-separator-separator) {
			pointer-events: none;
			margin-inline: -0.25rem;
			margin-block: 0.25rem;
			height: 1px;
			background-color: var(--border);
		}
	}
</style>
