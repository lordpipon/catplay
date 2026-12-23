<script lang="ts">
	import { Skeleton } from '$lib/components/ui/skeleton';
</script>

<div class="stack-2">
	{#each Array(8) as _, i}
		<div class="inline-box-9">
			<Skeleton class="notifications-skeleton-skeleton" />
			<div class="notifications-skeleton-stack">
				<Skeleton class="notifications-skeleton-skeleton-2" />
				<Skeleton class="notifications-skeleton-skeleton-3" />
			</div>
			<div class="column-3">
				<Skeleton class="skeleton-4" />
			</div>
		</div>
		{#if i < 7}
			<div class="part-9"></div>
		{/if}
	{/each}
</div>

<style>
	.inline-box-9 {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
		border-radius: var(--radius-md);
		padding: 0.75rem;
	}

	:global(.notifications-skeleton-skeleton) {
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
		border-radius: 9999px;
	}

	:global(.notifications-skeleton-stack) {
		min-width: 0;
		flex: 1;
	}

	:global(:where(.notifications-skeleton-stack > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	:global(.notifications-skeleton-skeleton-2) {
		height: 1rem;
		width: 12rem;
	}

	:global(.notifications-skeleton-skeleton-3) {
		height: 0.75rem;
		width: 100%;
		max-width: 28rem;
	}

	.column-3 {
		display: flex;
		flex-shrink: 0;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.25rem;
	}

	.part-9 {
		border-top-style: solid;
		border-top-width: 1px;
		border-color: var(--border);
	}
</style>
