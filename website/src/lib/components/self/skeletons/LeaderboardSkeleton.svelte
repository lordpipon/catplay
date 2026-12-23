<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import { Skeleton } from '$lib/components/ui/skeleton';
</script>

<div class="grid-box-5">
	{#each Array(4) as _}
		<Card.Root class="leaderboard-skeleton-card">
			<Card.Header class="leaderboard-skeleton-card-header">
				<Card.Title class="inline-box">
					<Skeleton class="leaderboard-skeleton-skeleton" />
					<Skeleton class="leaderboard-skeleton-skeleton-2" />
				</Card.Title>
				<Card.Description>
					<Skeleton class="leaderboard-skeleton-skeleton-3" />
				</Card.Description>
			</Card.Header>
			<Card.Content class="leaderboard-skeleton-card-content">
				<div class="leaderboard-skeleton-stack">
					{#each Array(5) as _}
						<div class="inline-box-9">
							<Skeleton class="leaderboard-skeleton-skeleton-4" />
							<Skeleton class="leaderboard-skeleton-skeleton-5" />
							<div class="sized">
								<Skeleton class="leaderboard-skeleton-skeleton-6" />
								<Skeleton class="leaderboard-skeleton-skeleton-7" />
							</div>
							<Skeleton class="leaderboard-skeleton-skeleton-8" />
							<Skeleton class="leaderboard-skeleton-skeleton-9" />
						</div>
					{/each}
				</div>
			</Card.Content>
		</Card.Root>
	{/each}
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

	:global(.leaderboard-skeleton-card) {
		overflow: hidden;
	}

	:global(.leaderboard-skeleton-card-header) {
		padding-bottom: 0.75rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-skeleton-card-header) {
			padding-bottom: 1rem;
		}
	}

	:global(.leaderboard-skeleton-skeleton) {
		height: 1.25rem;
		width: 1.25rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-skeleton-skeleton) {
			height: 1.5rem;
			width: 1.5rem;
		}
	}

	:global(.leaderboard-skeleton-skeleton-2) {
		height: 1.25rem;
		width: 8rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-skeleton-skeleton-2) {
			height: 1.5rem;
			width: 10rem;
		}
	}

	:global(.leaderboard-skeleton-skeleton-3) {
		height: 0.75rem;
		width: 12rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-skeleton-skeleton-3) {
			height: 1rem;
			width: 16rem;
		}
	}

	:global(.leaderboard-skeleton-card-content) {
		padding: 0.75rem;
		padding-top: 0;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-skeleton-card-content) {
			padding: 1.5rem;
			padding-top: 0;
		}
	}

	:global(:where(.leaderboard-skeleton-stack > :not(:last-child))) {
		margin-bottom: 0.75rem;
	}

	@media (width >= 48rem) {
		:global(:where(.leaderboard-skeleton-stack > :not(:last-child))) {
			margin-bottom: 1rem;
		}
	}

	.inline-box-9 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding-bottom: 0.75rem;
	}

	.inline-box-9:last-child {
		border-bottom-style: solid;
		border-bottom-width: 0px;
	}

	@media (width >= 48rem) {
		.inline-box-9 {
			gap: 1rem;
			padding-bottom: 1rem;
		}
	}

	:global(.leaderboard-skeleton-skeleton-4) {
		height: 1.25rem;
		width: 1.5rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-skeleton-skeleton-4) {
			height: 1.5rem;
			width: 2rem;
		}
	}

	:global(.leaderboard-skeleton-skeleton-5) {
		height: 1.5rem;
		width: 1.5rem;
		border-radius: 9999px;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-skeleton-skeleton-5) {
			height: 2rem;
			width: 2rem;
		}
	}

	:global(.leaderboard-skeleton-skeleton-6) {
		height: 0.75rem;
		width: 4rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-skeleton-skeleton-6) {
			height: 1rem;
			width: 6rem;
		}
	}

	:global(.leaderboard-skeleton-skeleton-7) {
		margin-top: 0.25rem;
		height: 0.5rem;
		width: 3rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-skeleton-skeleton-7) {
			height: 0.75rem;
			width: 4rem;
		}
	}

	:global(.leaderboard-skeleton-skeleton-8) {
		height: 0.75rem;
		width: 3rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-skeleton-skeleton-8) {
			height: 1rem;
			width: 5rem;
		}
	}

	:global(.leaderboard-skeleton-skeleton-9) {
		height: 1rem;
		width: 3rem;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-skeleton-skeleton-9) {
			height: 1.25rem;
			width: 4rem;
		}
	}
</style>
