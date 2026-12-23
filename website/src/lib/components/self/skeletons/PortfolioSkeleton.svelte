<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { Skeleton } from '$lib/components/ui/skeleton';
</script>

<div class="spaced-5">
	<div class="grid-box-5">
		{#each Array(3) as _, i}
			<Card.Root
				class="portfolio-skeleton-card {i === 0 ? 'portfolio-skeleton-card-2' : 'portfolio-skeleton-card-3'}"
			>
				<Card.Header class={i === 0 ? '' : 'portfolio-skeleton-card-header'}>
					<Card.Title class="inline-box">
						<Skeleton class="icon-16" />
						<Skeleton class="skeleton" />
					</Card.Title>
				</Card.Header>
				<Card.Content class={i === 0 ? '' : 'portfolio-skeleton-card-header'}>
					<Skeleton class="portfolio-skeleton-skeleton" />
					<Skeleton class="portfolio-skeleton-skeleton-2" />
				</Card.Content>
			</Card.Root>
		{/each}
	</div>

	<Card.Root class="portfolio-skeleton-card-4">
		<Card.Header class="portfolio-skeleton-card-header-2">
			<Card.Title>
				<Skeleton class="portfolio-skeleton-skeleton-3" />
			</Card.Title>
			<Card.Description>
				<Skeleton class="portfolio-skeleton-skeleton-4" />
			</Card.Description>
		</Card.Header>
		<Card.Content class="portfolio-skeleton-card-content">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head class="portfolio-skeleton-table-head">
							<Skeleton class="skeleton" />
						</Table.Head>
						<Table.Head class="portfolio-skeleton-table-head-2">
							<Skeleton class="skeleton" />
						</Table.Head>
						<Table.Head class="portfolio-skeleton-table-head-3">
							<Skeleton class="skeleton" />
						</Table.Head>
						<Table.Head class="portfolio-skeleton-table-head-2">
							<Skeleton class="skeleton" />
						</Table.Head>
						<Table.Head class="portfolio-skeleton-table-head-3">
							<Skeleton class="skeleton" />
						</Table.Head>
						<Table.Head class="portfolio-skeleton-table-head-4">
							<Skeleton class="skeleton" />
						</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each Array(4) as _}
						<Table.Row>
							<Table.Cell>
								<div class="inline-box">
									<Skeleton class="portfolio-skeleton-skeleton-5" />
									<div>
										<Skeleton class="skeleton" />
										<Skeleton class="portfolio-skeleton-skeleton-6" />
									</div>
								</div>
							</Table.Cell>
							<Table.Cell>
								<Skeleton class="skeleton" />
							</Table.Cell>
							<Table.Cell>
								<Skeleton class="skeleton-3" />
							</Table.Cell>
							<Table.Cell>
								<Skeleton class="portfolio-skeleton-skeleton-7" />
							</Table.Cell>
							<Table.Cell>
								<Skeleton class="skeleton" />
							</Table.Cell>
							<Table.Cell class="portfolio-skeleton-table-cell">
								<Skeleton class="portfolio-skeleton-skeleton-8" />
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>

	<Card.Root class="portfolio-skeleton-card-5">
		<Card.Header class="portfolio-skeleton-card-header-2">
			<div class="bar">
				<div>
					<Card.Title class="inline-box">
						<Skeleton class="icon-20" />
						<Skeleton class="portfolio-skeleton-skeleton-3" />
					</Card.Title>
					<Card.Description class="card-description">
						<Skeleton class="portfolio-skeleton-skeleton-9" />
					</Card.Description>
				</div>
				<Skeleton class="portfolio-skeleton-skeleton-10" />
			</div>
		</Card.Header>
		<Card.Content class="portfolio-skeleton-card-content">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head class="portfolio-skeleton-table-head-5">
							<Skeleton class="skeleton-3" />
						</Table.Head>
						<Table.Head class="portfolio-skeleton-table-head-6">
							<Skeleton class="skeleton-3" />
						</Table.Head>
						<Table.Head class="portfolio-skeleton-table-head-7">
							<Skeleton class="skeleton" />
						</Table.Head>
						<Table.Head class="portfolio-skeleton-table-head-8">
							<Skeleton class="skeleton-3" />
						</Table.Head>
						<Table.Head class="portfolio-skeleton-table-head-9">
							<Skeleton class="skeleton-3" />
						</Table.Head>
						<Table.Head class="portfolio-skeleton-table-head-10">
							<Skeleton class="skeleton-3" />
						</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each Array(5) as _}
						<Table.Row>
							<Table.Cell>
								<Skeleton class="portfolio-skeleton-skeleton-11" />
							</Table.Cell>
							<Table.Cell>
								<div class="inline-box">
									<Skeleton class="portfolio-skeleton-skeleton-12" />
									<div>
										<Skeleton class="skeleton-3" />
										<Skeleton class="portfolio-skeleton-skeleton-13" />
									</div>
								</div>
							</Table.Cell>
							<Table.Cell>
								<Skeleton class="portfolio-skeleton-skeleton-14" />
							</Table.Cell>
							<Table.Cell>
								<Skeleton class="skeleton" />
							</Table.Cell>
							<Table.Cell>
								<Skeleton class="skeleton" />
							</Table.Cell>
							<Table.Cell class="portfolio-skeleton-table-cell">
								<Skeleton class="skeleton-5" />
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</Card.Content>
	</Card.Root>
</div>

<style>
	.spaced-5 {
		width: 100%;
		margin-inline: auto;
		max-width: 80rem;
	}

	@media (width >= 40rem) {
		.spaced-5 {
			max-width: 40rem;
		}
	}

	@media (width >= 48rem) {
		.spaced-5 {
			max-width: 48rem;
		}
	}

	@media (width >= 64rem) {
		.spaced-5 {
			max-width: 64rem;
		}
	}

	@media (width >= 80rem) {
		.spaced-5 {
			max-width: 80rem;
		}
	}

	@media (width >= 96rem) {
		.spaced-5 {
			max-width: 96rem;
		}
	}

	.grid-box-5 {
		margin-bottom: 1.5rem;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem;
	}

	@media (width >= 40rem) {
		.grid-box-5 {
			gap: 1rem;
		}
	}

	@media (width >= 48rem) {
		.grid-box-5 {
			margin-bottom: 2rem;
		}
	}

	@media (width >= 64rem) {
		.grid-box-5 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	:global(.portfolio-skeleton-card) {
		gap: 0.25rem;
		overflow: hidden;
	}

	:global(.portfolio-skeleton-skeleton) {
		height: 2rem;
		width: 6rem;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-skeleton) {
			height: 2.25rem;
			width: 8rem;
		}
	}

	:global(.portfolio-skeleton-skeleton-2) {
		margin-top: 0.5rem;
		height: 0.75rem;
		width: 5rem;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-skeleton-2) {
			width: 6rem;
		}
	}

	:global(.portfolio-skeleton-card-4) {
		overflow: hidden;
	}

	:global(.portfolio-skeleton-card-header-2) {
		padding-bottom: 0.75rem;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-card-header-2) {
			padding-bottom: 1rem;
		}
	}

	:global(.portfolio-skeleton-skeleton-3) {
		height: 1.25rem;
		width: 8rem;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-skeleton-3) {
			height: 1.5rem;
			width: 10rem;
		}
	}

	:global(.portfolio-skeleton-skeleton-4) {
		height: 0.75rem;
		width: 12rem;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-skeleton-4) {
			height: 1rem;
			width: 16rem;
		}
	}

	:global(.portfolio-skeleton-card-content) {
		padding: 0.75rem;
		padding-top: 0;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-card-content) {
			padding: 1.5rem;
			padding-top: 0;
		}
	}

	:global(.portfolio-skeleton-table-head) {
		width: 30%;
		min-width: 120px;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-table-head) {
			width: 12%;
		}
	}

	:global(.portfolio-skeleton-table-head-2) {
		width: 20%;
		min-width: 80px;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-table-head-2) {
			width: 12%;
		}
	}

	:global(.portfolio-skeleton-table-head-3) {
		width: 15%;
		min-width: 70px;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-table-head-3) {
			width: 12%;
		}
	}

	:global(.portfolio-skeleton-table-head-4) {
		display: none;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-table-head-4) {
			display: table-cell;
			width: 12%;
		}
	}

	:global(.portfolio-skeleton-skeleton-5) {
		height: 1.5rem;
		width: 1.5rem;
		border-radius: 9999px;
	}

	:global(.portfolio-skeleton-skeleton-6) {
		margin-top: 0.25rem;
		height: 0.75rem;
		width: 3rem;
	}

	:global(.portfolio-skeleton-skeleton-7) {
		height: 1.25rem;
		width: 3.5rem;
		border-radius: var(--radius-md);
	}

	:global(.portfolio-skeleton-table-cell) {
		display: none;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-table-cell) {
			display: table-cell;
		}
	}

	:global(.portfolio-skeleton-skeleton-8) {
		height: 1.25rem;
		width: 3rem;
		border-radius: var(--radius-md);
	}

	:global(.portfolio-skeleton-card-5) {
		margin-top: 1.5rem;
		overflow: hidden;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-card-5) {
			margin-top: 2rem;
		}
	}

	:global(.portfolio-skeleton-skeleton-9) {
		height: 0.75rem;
		width: 10rem;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-skeleton-9) {
			height: 1rem;
			width: 12rem;
		}
	}

	:global(.portfolio-skeleton-skeleton-10) {
		height: 2rem;
		width: 4rem;
		border-radius: var(--radius-md);
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-skeleton-10) {
			width: 5rem;
		}
	}

	:global(.portfolio-skeleton-table-head-5) {
		width: 15%;
		min-width: 60px;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-table-head-5) {
			width: 10%;
		}
	}

	:global(.portfolio-skeleton-table-head-6) {
		width: 30%;
		min-width: 100px;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-table-head-6) {
			width: 20%;
		}
	}

	:global(.portfolio-skeleton-table-head-7) {
		width: 20%;
		min-width: 80px;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-table-head-7) {
			width: 15%;
		}
	}

	:global(.portfolio-skeleton-table-head-8) {
		width: 15%;
		min-width: 70px;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-table-head-8) {
			width: 15%;
		}
	}

	:global(.portfolio-skeleton-table-head-9) {
		width: 20%;
		min-width: 70px;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-table-head-9) {
			width: 15%;
		}
	}

	:global(.portfolio-skeleton-table-head-10) {
		display: none;
	}

	@media (width >= 48rem) {
		:global(.portfolio-skeleton-table-head-10) {
			display: table-cell;
			width: 25%;
		}
	}

	:global(.portfolio-skeleton-skeleton-11) {
		height: 1.25rem;
		width: 2.5rem;
		border-radius: var(--radius-md);
	}

	:global(.portfolio-skeleton-skeleton-12) {
		height: 1rem;
		width: 1rem;
		border-radius: 9999px;
	}

	:global(.portfolio-skeleton-skeleton-13) {
		margin-top: 0.25rem;
		height: 0.75rem;
		width: 2.5rem;
	}

	:global(.portfolio-skeleton-skeleton-14) {
		height: 1rem;
		width: 4rem;
		font-variant-numeric: tabular-nums;
	}

	:global(.portfolio-skeleton-card-2) {
		grid-column: span 2 / span 2;
	}

	@media (width >= 64rem) {
		:global(.portfolio-skeleton-card-2) {
			grid-column: span 1 / span 1;
		}
	}

	:global(.portfolio-skeleton-card-3) {
		padding-block: 1rem;
	}

	@media (width >= 40rem) {
		:global(.portfolio-skeleton-card-3) {
			padding-block: 1.5rem;
		}
	}

	:global(.portfolio-skeleton-card-header) {
		padding-inline: 1rem;
	}

	@media (width >= 40rem) {
		:global(.portfolio-skeleton-card-header) {
			padding-inline: 1.5rem;
		}
	}
</style>
