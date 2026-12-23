<script lang="ts">
	import { Skeleton } from '$lib/components/ui/skeleton';
</script>

<Skeleton class="live-trade-skeleton-skeleton" />

{#each Array(8) as _}
	<div
		class="column-3"
	>
		<div class="inline-box-9">
			<div class="sized">
				<div class="inline-box-10">
					<div class="inline-box-11">
						<Skeleton class="live-trade-skeleton-skeleton-2" />
						<Skeleton class="live-trade-skeleton-skeleton-3" />
					</div>
					<Skeleton class="live-trade-skeleton-skeleton-4" />
					<div class="inline-box-4">
						<Skeleton class="live-trade-skeleton-skeleton-5" />
						<Skeleton class="live-trade-skeleton-skeleton-6" />
					</div>
				</div>
			</div>
		</div>

		<div class="bar-7">
			<div class="inline-box">
				<Skeleton class="live-trade-skeleton-skeleton-7" />
				<Skeleton class="live-trade-skeleton-skeleton-8" />
				<Skeleton class="live-trade-skeleton-skeleton-9" />
				<Skeleton class="live-trade-skeleton-skeleton-10" />
			</div>

			<div class="inline-box-4">
				<Skeleton class="live-trade-skeleton-skeleton-11" />
				<Skeleton class="live-trade-skeleton-skeleton-4" />
			</div>
		</div>
	</div>
{/each}

<style>
	:global(.live-trade-skeleton-skeleton) {
		height: 1.5rem;
		width: 5rem;
		border-radius: 9999px;
	}

	@media (width >= 40rem) {
		:global(.live-trade-skeleton-skeleton) {
			margin-left: auto;
		}
	}

	.column-3 {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding: 0.75rem;
	}

	@media (width >= 40rem) {
		.column-3 {
			flex-direction: row;
			align-items: center;
			justify-content: space-between;
			padding: 1rem;
		}
	}

	.inline-box-9 {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	@media (width >= 40rem) {
		.inline-box-9 {
			gap: 1rem;
		}
	}

	.inline-box-10 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem;
	}

	@media (width >= 40rem) {
		.inline-box-10 {
			gap: 0.5rem;
		}
	}

	.inline-box-11 {
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}

	:global(.live-trade-skeleton-skeleton-2) {
		height: 1.25rem;
		width: 1.25rem;
		border-radius: 9999px;
	}

	@media (width >= 40rem) {
		:global(.live-trade-skeleton-skeleton-2) {
			height: 1.5rem;
			width: 1.5rem;
		}
	}

	:global(.live-trade-skeleton-skeleton-3) {
		height: 1rem;
		width: 5rem;
	}

	@media (width >= 40rem) {
		:global(.live-trade-skeleton-skeleton-3) {
			height: 1.25rem;
			width: 6rem;
		}
	}

	:global(.live-trade-skeleton-skeleton-4) {
		height: 0.75rem;
		width: 3rem;
	}

	@media (width >= 40rem) {
		:global(.live-trade-skeleton-skeleton-4) {
			height: 1rem;
			width: 4rem;
		}
	}

	:global(.live-trade-skeleton-skeleton-5) {
		height: 1rem;
		width: 1rem;
		border-radius: 9999px;
	}

	@media (width >= 40rem) {
		:global(.live-trade-skeleton-skeleton-5) {
			height: 1.25rem;
			width: 1.25rem;
		}
	}

	:global(.live-trade-skeleton-skeleton-6) {
		height: 0.75rem;
		width: 4rem;
	}

	@media (width >= 40rem) {
		:global(.live-trade-skeleton-skeleton-6) {
			height: 1rem;
			width: 5rem;
		}
	}

	.bar-7 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	:global(.live-trade-skeleton-skeleton-7) {
		height: 0.875rem;
		width: 0.875rem;
	}

	@media (width >= 40rem) {
		:global(.live-trade-skeleton-skeleton-7) {
			height: 1rem;
			width: 1rem;
		}
	}

	:global(.live-trade-skeleton-skeleton-8) {
		height: 1rem;
		width: 2rem;
	}

	@media (width >= 40rem) {
		:global(.live-trade-skeleton-skeleton-8) {
			height: 1rem;
			width: 2.5rem;
		}
	}

	:global(.live-trade-skeleton-skeleton-9) {
		height: 1rem;
		width: 0.25rem;
	}

	:global(.live-trade-skeleton-skeleton-10) {
		height: 1rem;
		width: 3rem;
	}

	@media (width >= 40rem) {
		:global(.live-trade-skeleton-skeleton-10) {
			height: 1rem;
			width: 4rem;
		}
	}

	:global(.live-trade-skeleton-skeleton-11) {
		height: 0.75rem;
		width: 0.75rem;
	}

	@media (width >= 40rem) {
		:global(.live-trade-skeleton-skeleton-11) {
			height: 1rem;
			width: 1rem;
		}
	}
</style>
