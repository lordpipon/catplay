<script lang="ts">
	import { Skeleton } from '$lib/components/ui/skeleton';
	import HomeSeasonSkeleton from './HomeSeasonSkeleton.svelte';
</script>

<div class="grid-box-5">
	<div class="card-content-2">
		<Skeleton class="home-skeleton-skeleton" />
		{#each Array(10) as _}
			<div class="inline-box-2">
				<Skeleton class="home-skeleton-skeleton-2" />
				<Skeleton class="home-skeleton-skeleton-3" />
				<Skeleton class="home-skeleton-skeleton-4" />
			</div>
		{/each}
	</div>
	<HomeSeasonSkeleton />
</div>

<style>
	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 2.5rem;
	}

	@media (width >= 64rem) {
		.grid-box-5 {
			grid-template-columns: minmax(0,1fr) 19rem;
		}
	}

	:global(.home-skeleton-skeleton) {
		height: 1.5rem;
		width: 10rem;
	}

	:global(.home-skeleton-skeleton-2) {
		width: 1.5rem;
		height: 1.5rem;
		border-radius: 9999px;
	}

	:global(.home-skeleton-skeleton-3) {
		height: 1.25rem;
		width: 10rem;
	}

	:global(.home-skeleton-skeleton-4) {
		margin-left: auto;
		height: 1.25rem;
		width: 12rem;
	}
</style>
