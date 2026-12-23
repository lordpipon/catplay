<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ArrowLeft01Icon } from '@hugeicons/core-free-icons';
	import { Pagination as PaginationPrimitive } from 'bits-ui';
	import { buttonVariants } from '$lib/components/ui/button/index.js';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: PaginationPrimitive.PrevButtonProps = $props();
</script>

{#snippet Fallback()}
	<HugeiconsIcon icon={ArrowLeft01Icon} class="pagination-prev-button-icon-16" />
	<span>{m.previous()}</span>
{/snippet}

<PaginationPrimitive.PrevButton
	bind:ref
	aria-label={m.go_to_previous_page()}
	class={cn(
		buttonVariants({
			size: 'default',
			variant: 'ghost'
		}),
		'pagination-prev-button',
		className
	)}
	children={children || Fallback}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.pagination-prev-button-icon-16) {
			width: 1rem;
			height: 1rem;
		}
	}

	@layer components {
		:global(.pagination-prev-button) {
			gap: 0.25rem;
			padding-inline: 0.625rem;
		}

		@media (width >= 40rem) {
			:global(.pagination-prev-button) {
				padding-left: 0.625rem;
			}
		}
	}
</style>
