<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import HoldersSkeleton from './HoldersSkeleton.svelte';
</script>

<header class="header">
	<div class="column-3">
		<div class="inline-box-9">
			<Skeleton class="coin-skeleton-skeleton" />
			<div class="sized">
				<Skeleton class="coin-skeleton-skeleton-2" />
				<div class="inline-box-10">
					<Skeleton class="coin-skeleton-skeleton-3" />
				</div>
			</div>
		</div>
		<div class="column-4">
			<Skeleton class="coin-skeleton-skeleton-4" />
			<div class="inline-box">
				<Skeleton class="coin-skeleton-skeleton-3" />
			</div>
		</div>
	</div>

	<div class="inline-box-11">
		<Skeleton class="skeleton-2" />
		<Skeleton class="coin-skeleton-skeleton-5" />
		<Skeleton class="coin-skeleton-skeleton-6" />
	</div>
</header>

<div class="grid-box-5">
	<div class="grid-box-4">
		<div class="part-7">
			<Card.Root class="coin-skeleton-card">
				<Card.Header class="card-header">
					<div class="bar">
						<Card.Title class="inline-box">
							<Skeleton class="icon-20" />
							<Skeleton class="coin-skeleton-skeleton-7" />
						</Card.Title>
						<div class="sized-3">
							<Skeleton class="coin-skeleton-skeleton-8" />
						</div>
					</div>
				</Card.Header>
				<Card.Content class="coin-skeleton-card-content">
					<Skeleton class="coin-skeleton-skeleton-9" />
				</Card.Content>
			</Card.Root>
		</div>

		<div class="coin-skeleton-stack">
			<Card.Root class="coin-skeleton-card-2">
				<Card.Header>
					<Card.Title>
						<Skeleton class="coin-skeleton-skeleton-10" />
					</Card.Title>
				</Card.Header>
				<Card.Content>
					<div class="stack-3">
						<Skeleton class="coin-skeleton-skeleton-11" />
						<Skeleton class="coin-skeleton-skeleton-11" />
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Content>
					<div class="coin-skeleton-stack-2">
						<div>
							<Skeleton class="coin-skeleton-skeleton-12" />
							<div class="coin-skeleton-stack-3">
								<div class="bar-2">
									<Skeleton class="skeleton" />
									<Skeleton class="skeleton-2" />
								</div>
								<div class="bar-2">
									<Skeleton class="skeleton-5" />
									<Skeleton class="skeleton-2" />
								</div>
							</div>
						</div>
						<div>
							<Skeleton class="coin-skeleton-skeleton-13" />
							<div class="coin-skeleton-stack-3">
								<div class="bar-2">
									<Skeleton class="skeleton-5" />
									<Skeleton class="skeleton-2" />
								</div>
								<div class="bar-2">
									<Skeleton class="skeleton-2" />
									<Skeleton class="skeleton-2" />
								</div>
							</div>
						</div>
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root class="card-5">
				<Card.Header>
					<Card.Title class="inline-box">Top Holders</Card.Title>
				</Card.Header>
				<Card.Content class="part-3">
					<HoldersSkeleton />
				</Card.Content>
			</Card.Root>
		</div>
	</div>

	<div class="grid-box-6">
		{#each Array(4) as _}
			<Card.Root class="card-4">
				<Card.Header>
					<Card.Title class="coin-skeleton-card-title">
						<Skeleton class="icon-16" />
						<Skeleton class="skeleton-2" />
					</Card.Title>
				</Card.Header>
				<Card.Content>
					<Skeleton class="coin-skeleton-skeleton-14" />
					<Skeleton class="skeleton-4" />
				</Card.Content>
			</Card.Root>
		{/each}
	</div>

	<Card.Root>
		<Card.Header>
			<Card.Title class="inline-box">
				<Skeleton class="icon-20" />
				<Skeleton class="coin-skeleton-skeleton-15" />
			</Card.Title>
		</Card.Header>
		<Card.Content>
			<div class="card-content-2">
				{#each Array(3) as _}
					<div class="inline-box-12">
						<Skeleton class="coin-skeleton-skeleton-16" />
						<div class="part">
							<div class="inline-box-13">
								<Skeleton class="skeleton-5" />
								<Skeleton class="skeleton-4" />
							</div>
							<Skeleton class="coin-skeleton-skeleton-17" />
							<Skeleton class="coin-skeleton-skeleton-18" />
						</div>
					</div>
				{/each}
			</div>
		</Card.Content>
	</Card.Root>
</div>

<style>
	.column-3 {
		margin-bottom: 1rem;
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	@media (width >= 40rem) {
		.column-3 {
			flex-direction: row;
			align-items: flex-start;
			justify-content: space-between;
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

	:global(.coin-skeleton-skeleton) {
		height: 3rem;
		width: 3rem;
		border-radius: var(--radius);
	}

	@media (width >= 40rem) {
		:global(.coin-skeleton-skeleton) {
			height: 4rem;
			width: 4rem;
		}
	}

	:global(.coin-skeleton-skeleton-2) {
		margin-bottom: 0.5rem;
		height: 1.5rem;
		width: 10rem;
	}

	@media (width >= 40rem) {
		:global(.coin-skeleton-skeleton-2) {
			height: 2.5rem;
			width: 12rem;
		}
	}

	.inline-box-10 {
		margin-top: 0.25rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	:global(.coin-skeleton-skeleton-3) {
		height: 1.25rem;
		width: 3rem;
	}

	@media (width >= 40rem) {
		:global(.coin-skeleton-skeleton-3) {
			height: 1.5rem;
			width: 6rem;
		}
	}

	.column-4 {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
	}

	@media (width >= 40rem) {
		.column-4 {
			align-items: flex-end;
			text-align: right;
		}
	}

	:global(.coin-skeleton-skeleton-4) {
		height: 1.5rem;
		width: 7rem;
	}

	@media (width >= 40rem) {
		:global(.coin-skeleton-skeleton-4) {
			height: 2rem;
			width: 8rem;
		}
	}

	.inline-box-11 {
		margin-top: 1.5rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(.coin-skeleton-skeleton-5) {
		height: 1rem;
		width: 1rem;
		border-radius: 9999px;
	}

	:global(.coin-skeleton-skeleton-6) {
		height: 1rem;
		width: 10rem;
	}

	.grid-box-5 {
		display: grid;
		gap: 1.5rem;
	}

	:global(.coin-skeleton-card) {
		display: flex;
		height: 100%;
		flex-direction: column;
	}

	:global(.coin-skeleton-skeleton-7) {
		height: 1.5rem;
		width: 8rem;
	}

	.sized-3 {
		width: 6rem;
	}

	:global(.coin-skeleton-skeleton-8) {
		height: 2.5rem;
		width: 100%;
	}

	:global(.coin-skeleton-card-content) {
		flex: 1;
		padding-top: 0;
	}

	:global(.coin-skeleton-skeleton-9) {
		height: 100%;
		min-height: 500px;
		width: 100%;
	}

	:global(:where(.coin-skeleton-stack > :not(:last-child))) {
		margin-bottom: 1.5rem;
	}

	@media (width >= 64rem) {
		:global(.coin-skeleton-stack) {
			grid-column: span 1 / span 1;
		}
	}

	:global(.coin-skeleton-card-2) {
		gap: 0.75rem;
	}

	:global(.coin-skeleton-skeleton-10) {
		height: 1.5rem;
		width: 6rem;
	}

	:global(.coin-skeleton-skeleton-11) {
		height: 2.75rem;
		width: 100%;
	}

	:global(:where(.coin-skeleton-stack-2 > :not(:last-child))) {
		margin-bottom: 1.25rem;
	}

	:global(.coin-skeleton-skeleton-12) {
		margin-bottom: 0.75rem;
		height: 1.25rem;
		width: 8rem;
	}

	:global(.coin-skeleton-stack-3) {
		margin-top: 1rem;
	}

	:global(:where(.coin-skeleton-stack-3 > :not(:last-child))) {
		margin-bottom: 0.75rem;
	}

	:global(.coin-skeleton-skeleton-13) {
		margin-bottom: 0.75rem;
		height: 1.25rem;
		width: 5rem;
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
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}

	:global(.coin-skeleton-card-title) {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
	}

	:global(.coin-skeleton-skeleton-14) {
		margin-bottom: 0.25rem;
		height: 1.5rem;
		width: 6rem;
	}

	:global(.coin-skeleton-skeleton-15) {
		height: 1.5rem;
		width: 5rem;
	}

	.inline-box-12 {
		display: flex;
		gap: 0.75rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding-bottom: 1rem;
	}

	.inline-box-12:last-child {
		border-bottom-style: solid;
		border-bottom-width: 0px;
	}

	:global(.coin-skeleton-skeleton-16) {
		height: 2rem;
		width: 2rem;
		border-radius: 9999px;
	}

	.inline-box-13 {
		margin-bottom: 0.5rem;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	:global(.coin-skeleton-skeleton-17) {
		height: 1rem;
		width: 100%;
	}

	:global(.coin-skeleton-skeleton-18) {
		margin-top: 0.25rem;
		height: 1rem;
		width: 75%;
	}
</style>
