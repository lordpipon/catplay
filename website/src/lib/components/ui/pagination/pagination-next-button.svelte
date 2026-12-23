<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ArrowRight01Icon } from '@hugeicons/core-free-icons';
	import { Pagination as PaginationPrimitive } from 'bits-ui';
	import { buttonVariants } from '$lib/components/ui/button/index.js';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: PaginationPrimitive.NextButtonProps = $props();
</script>

{#snippet Fallback()}
	<span>{m.next()}</span>
	<HugeiconsIcon icon={ArrowRight01Icon} class="pagination-next-button-icon-16" />
{/snippet}

<PaginationPrimitive.NextButton
	bind:ref
	aria-label={m.go_to_next_page()}
	class={cn(
		buttonVariants({
			size: 'default',
			variant: 'ghost'
		}),
		'pagination-next-button',
		className
	)}
	children={children || Fallback}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.pagination-next-button-icon-16) {
			width: 1rem;
			height: 1rem;
		}
	}

	@layer components {
		:global(.pagination-next-button) {
			gap: 0.25rem;
			padding-inline: 0.625rem;
		}

		@media (width >= 40rem) {
			:global(.pagination-next-button) {
				padding-right: 0.625rem;
			}
		}
	}
</style>
