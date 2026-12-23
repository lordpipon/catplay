<script lang="ts">
	import { Skeleton } from '$lib/components/ui/skeleton';
	import * as Card from '$lib/components/ui/card';
</script>

<div class="grid-box-5">
	<div class="column-3">
		<div class="grid-box-6">
			{#each Array(9) as _}
				<Card.Root class="card-4">
					<Card.Content>
						<div class="inline-box-9">
							<Skeleton class="leaderboard-search-skeleton-skeleton" />
							<div class="column-4">
								<Skeleton class="leaderboard-search-skeleton-skeleton-2" />
								<Skeleton class="leaderboard-search-skeleton-skeleton-3" />
								<div class="column-5">
									<div class="bar">
										<Skeleton class="leaderboard-search-skeleton-skeleton-4" />
										<Skeleton class="leaderboard-search-skeleton-skeleton-5" />
									</div>
									<div class="bar">
										<Skeleton class="leaderboard-search-skeleton-skeleton-6" />
										<Skeleton class="leaderboard-search-skeleton-skeleton-5" />
									</div>
								</div>
								<div class="inline-box-10">
									<Skeleton class="icon-16" />
									<Skeleton class="leaderboard-search-skeleton-skeleton-7" />
								</div>
							</div>
						</div>
					</Card.Content>
				</Card.Root>
			{/each}
		</div>
	</div>
</div>

<style>
	.grid-box-5 {
		display: grid;
		gap: 1rem;
	}

	@media (width >= 48rem) {
		.grid-box-5 {
			gap: 1.5rem;
		}
	}

	@media (width >= 80rem) {
		.grid-box-5 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	.column-3 {
		display: flex;
		flex-direction: column;
	}

	@media (width >= 80rem) {
		.column-3 {
			grid-column: span 2 / span 2;
		}
	}

	.grid-box-6 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 1rem;
	}

	@media (width >= 48rem) {
		.grid-box-6 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (width >= 64rem) {
		.grid-box-6 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.inline-box-9 {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
	}

	:global(.leaderboard-search-skeleton-skeleton) {
		height: 3rem;
		width: 3rem;
		flex-shrink: 0;
		border-radius: 9999px;
	}

	.column-4 {
		display: flex;
		flex-grow: 1;
		flex-direction: column;
		gap: 0.5rem;
	}

	:global(.leaderboard-search-skeleton-skeleton-2) {
		height: 1rem;
		width: 8rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-search-skeleton-skeleton-2) {
			height: 1rem;
			width: 10rem;
		}
	}

	:global(.leaderboard-search-skeleton-skeleton-3) {
		height: 1rem;
		width: 5rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-search-skeleton-skeleton-3) {
			height: 1rem;
			width: 6rem;
		}
	}

	.column-5 {
		margin-top: 0.5rem;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	:global(.leaderboard-search-skeleton-skeleton-4) {
		height: 0.75rem;
		width: 4rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-search-skeleton-skeleton-4) {
			height: 0.75rem;
			width: 5rem;
		}
	}

	:global(.leaderboard-search-skeleton-skeleton-5) {
		height: 1rem;
		width: 4rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-search-skeleton-skeleton-5) {
			height: 1rem;
			width: 5rem;
		}
	}

	:global(.leaderboard-search-skeleton-skeleton-6) {
		height: 0.75rem;
		width: 3rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-search-skeleton-skeleton-6) {
			height: 0.75rem;
			width: 4rem;
		}
	}

	.inline-box-10 {
		margin-top: 0.5rem;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	:global(.leaderboard-search-skeleton-skeleton-7) {
		height: 0.75rem;
		width: 6rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-search-skeleton-skeleton-7) {
			height: 0.75rem;
			width: 8rem;
		}
	}
</style>
