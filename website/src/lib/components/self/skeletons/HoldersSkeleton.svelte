<script lang="ts">
	import { Skeleton } from '$lib/components/ui/skeleton';
</script>

<div class="card-content-2">
	{#each Array(3) as _}
		<div class="inline-box">
			<div class="inline-box-9">
				<Skeleton class="holders-skeleton-skeleton" />
				<div class="stack-4">
					<Skeleton class="skeleton-5" />
					<Skeleton class="skeleton-4" />
				</div>
			</div>

			<div class="inline-box-10">
				<div class="part-5">
					<Skeleton class="holders-skeleton-skeleton-2" />
				</div>
				<div class="column-3">
					<Skeleton class="skeleton-4" />
					<Skeleton class="skeleton-6" />
				</div>
			</div>
		</div>
	{/each}
</div>

<style>
	.inline-box-9 {
		display: flex;
		min-width: 0;
		flex: 1;
		align-items: center;
		gap: 0.75rem;
	}

	:global(.holders-skeleton-skeleton) {
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
		border-radius: 9999px;
	}

	.inline-box-10 {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.375rem;
	}

	:global(.holders-skeleton-skeleton-2) {
		height: 1.25rem;
		width: 3rem;
		border-radius: 9999px;
	}

	.column-3 {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.125rem;
	}
</style>
