<script lang="ts">
	import { Skeleton } from '$lib/components/ui/skeleton';
</script>

<div class="panel card-content-2">
	<Skeleton class="home-season-skeleton-skeleton" />
	{#each Array(5) as _}
		<Skeleton class="home-season-skeleton-skeleton-2" />
	{/each}
	<Skeleton class="home-season-skeleton-skeleton-3" />
</div>

<style>
	:global(.home-season-skeleton-skeleton) {
		height: 1.25rem;
		width: 100%;
	}

	:global(.home-season-skeleton-skeleton-2) {
		height: 1.5rem;
		width: 100%;
	}

	:global(.home-season-skeleton-skeleton-3) {
		height: 2rem;
		width: 100%;
	}
</style>
