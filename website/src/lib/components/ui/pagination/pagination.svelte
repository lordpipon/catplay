<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { Pagination as PaginationPrimitive } from 'bits-ui';

	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		count = 0,
		perPage = 10,
		page = $bindable(1),
		siblingCount = 1,
		...restProps
	}: PaginationPrimitive.RootProps = $props();
</script>

<PaginationPrimitive.Root
	bind:ref
	bind:page
	role="navigation"
	aria-label={m.pagination()}
	data-slot="pagination"
	class={cn('pagination', className)}
	{count}
	{perPage}
	{siblingCount}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.pagination) {
			margin-inline: auto;
			display: flex;
			width: 100%;
			justify-content: center;
		}
	}
</style>
