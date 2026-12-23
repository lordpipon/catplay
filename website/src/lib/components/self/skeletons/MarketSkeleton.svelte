<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import { MediaQuery } from 'svelte/reactivity';

	const isDesktop = new MediaQuery('(min-width: 768px)');
	let perPage = $derived(isDesktop.current ? 12 : 9);
</script>

<div class="bar-5">
	<Skeleton class="market-skeleton-skeleton" />
	<Skeleton class="market-skeleton-skeleton-2" />
</div>

<div class="grid-box-5">
	{#each Array(perPage) as _}
		<Card.Root class="card-4">
			<Card.Header>
				<div class="bar-7">
					<div class="inline-box-2">
						<Skeleton class="market-skeleton-skeleton-3" />
						<div>
							<Skeleton class="market-skeleton-skeleton-4" />
							<Skeleton class="skeleton" />
						</div>
					</div>
					<div class="part-4">
						<Skeleton class="market-skeleton-skeleton-5" />
					</div>
				</div>
			</Card.Header>

			<Card.Content>
				<div class="stack-3">
					<div>
						<Skeleton class="market-skeleton-skeleton-6" />
						<div class="inline-box-9">
							<Skeleton class="market-skeleton-skeleton-7" />
							<Skeleton class="market-skeleton-skeleton-8" />
						</div>
					</div>

					<div class="market-skeleton-stack">
						<div class="bar-2">
							<Skeleton class="skeleton" />
							<Skeleton class="skeleton-3" />
						</div>
						<div class="bar-2">
							<Skeleton class="skeleton-2" />
							<Skeleton class="skeleton-3" />
						</div>
						<div class="bar-2">
							<Skeleton class="skeleton-3" />
							<Skeleton class="skeleton" />
						</div>
					</div>
				</div>
			</Card.Content>
		</Card.Root>
	{/each}
</div>

<style>
	:global(.market-skeleton-skeleton) {
		height: 1.25rem;
		width: 12rem;
	}

	:global(.market-skeleton-skeleton-2) {
		height: 1.25rem;
		width: 6rem;
	}

	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 1.5rem;
	}

	@media (width >= 48rem) {
		.grid-box-5 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (width >= 64rem) {
		.grid-box-5 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@media (width >= 80rem) {
		.grid-box-5 {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}

	.bar-7 {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
	}

	:global(.market-skeleton-skeleton-3) {
		height: 2rem;
		width: 2rem;
		border-radius: 9999px;
	}

	:global(.market-skeleton-skeleton-4) {
		margin-bottom: 0.25rem;
		height: 1.25rem;
		width: 6rem;
	}

	:global(.market-skeleton-skeleton-5) {
		height: 0.75rem;
		width: 2rem;
	}

	:global(.market-skeleton-skeleton-6) {
		margin-bottom: 0.5rem;
		height: 2rem;
		width: 6rem;
	}

	.inline-box-9 {
		margin-top: 0.25rem;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	:global(.market-skeleton-skeleton-7) {
		height: 1.25rem;
		width: 3rem;
	}

	:global(.market-skeleton-skeleton-8) {
		height: 1.25rem;
		width: 4rem;
	}

	:global(.market-skeleton-stack) {
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(:where(.market-skeleton-stack > :not(:last-child))) {
		margin-bottom: 1rem;
	}
</style>
