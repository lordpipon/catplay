<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import { Skeleton } from '$lib/components/ui/skeleton';
</script>

<Card.Root class="profile-skeleton-card">
	<Card.Content class="profile-skeleton-card-content">
		<div class="column-3">
			<div class="dialog-header">
				<Skeleton class="profile-skeleton-skeleton" />
			</div>

			<div class="sized">
				<div class="spaced">
					<div class="inline-box-9">
						<Skeleton class="profile-skeleton-skeleton-2" />
						<Skeleton class="profile-skeleton-skeleton-3" />
					</div>
					<Skeleton class="profile-skeleton-skeleton-4" />
				</div>

				<Skeleton class="profile-skeleton-skeleton-5" />
				<Skeleton class="profile-skeleton-skeleton-6" />

				<div class="inline-box">
					<Skeleton class="icon-16" />
					<Skeleton class="profile-skeleton-skeleton-7" />
				</div>
			</div>
		</div>
	</Card.Content>
</Card.Root>

<div class="grid-box-5">
	{#each Array(4) as _}
		<Card.Root class="profile-skeleton-card-2">
			<Card.Content class="profile-skeleton-card-content-2">
				<div class="bar">
					<Skeleton class="profile-skeleton-skeleton-7" />
					<Skeleton class="icon-16" />
				</div>
				<Skeleton class="profile-skeleton-skeleton-8" />
				<Skeleton class="profile-skeleton-skeleton-9" />
			</Card.Content>
		</Card.Root>
	{/each}
</div>

<div class="grid-box-5">
	{#each Array(4) as _}
		<Card.Root class="profile-skeleton-card-2">
			<Card.Content class="profile-skeleton-card-content-2">
				<div class="bar">
					<Skeleton class="profile-skeleton-skeleton-7" />
					<Skeleton class="icon-16" />
				</div>
				<div class="card-description">
					<Skeleton class="profile-skeleton-skeleton-10" />
					<Skeleton class="profile-skeleton-skeleton-11" />
				</div>
				<div class="spaced-5">
					<Skeleton class="profile-skeleton-skeleton-12" />
					<Skeleton class="profile-skeleton-skeleton-9" />
				</div>
			</Card.Content>
		</Card.Root>
	{/each}
</div>

<Card.Root class="card-2">
	<Card.Header class="profile-skeleton-card-header">
		<Card.Title class="inline-box">
			<Skeleton class="icon-20" />
			<Skeleton class="profile-skeleton-skeleton-4" />
		</Card.Title>
		<Skeleton class="profile-skeleton-skeleton-13" />
	</Card.Header>
	<Card.Content class="profile-skeleton-card-content-3">
		<div class="spaced-6">
			{#each Array(3) as _}
				<div class="inline-box-10">
					<Skeleton class="profile-skeleton-skeleton-14" />
					<div class="sized">
						<Skeleton class="profile-skeleton-skeleton-15" />
						<Skeleton class="profile-skeleton-skeleton-16" />
					</div>
					<div class="part-5">
						<Skeleton class="skeleton" />
					</div>
					<div class="part-9">
						<Skeleton class="skeleton-2" />
					</div>
					<Skeleton class="profile-skeleton-skeleton-17" />
				</div>
			{/each}
		</div>
	</Card.Content>
</Card.Root>

<Card.Root>
	<Card.Header class="profile-skeleton-card-header">
		<Card.Title class="inline-box">
			<Skeleton class="icon-20" />
			<Skeleton class="profile-skeleton-skeleton-18" />
		</Card.Title>
		<Skeleton class="profile-skeleton-skeleton-19" />
	</Card.Header>
	<Card.Content class="profile-skeleton-card-content-3">
		<div class="spaced-6">
			{#each Array(5) as _}
				<div class="inline-box-10">
					<Skeleton class="profile-skeleton-skeleton-20" />
					<Skeleton class="profile-skeleton-skeleton-14" />
					<div class="sized">
						<Skeleton class="profile-skeleton-skeleton-21" />
						<Skeleton class="profile-skeleton-skeleton-16" />
					</div>
					<div class="part-5">
						<Skeleton class="skeleton" />
					</div>
					<div class="part-9">
						<Skeleton class="skeleton" />
					</div>
					<Skeleton class="profile-skeleton-skeleton-21" />
				</div>
			{/each}
		</div>
	</Card.Content>
</Card.Root>

<style>
	:global(.profile-skeleton-card) {
		margin-bottom: 1.5rem;
		padding-block: 0;
	}

	:global(.profile-skeleton-card-content) {
		padding: 1.5rem;
	}

	.column-3 {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	@media (width >= 40rem) {
		.column-3 {
			flex-direction: row;
			align-items: flex-start;
		}
	}

	:global(.profile-skeleton-skeleton) {
		width: 4rem;
		height: 4rem;
		border-radius: 9999px;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton) {
			width: 5rem;
			height: 5rem;
		}
	}

	@media (width >= 48rem) {
		:global(.profile-skeleton-skeleton) {
			width: 6rem;
			height: 6rem;
		}
	}

	.inline-box-9 {
		margin-bottom: 0.25rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	:global(.profile-skeleton-skeleton-2) {
		height: 1.5rem;
		width: 8rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-2) {
			height: 2rem;
			width: 12rem;
		}
	}

	:global(.profile-skeleton-skeleton-3) {
		height: 1.25rem;
		width: 3rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-3) {
			height: 1.5rem;
			width: 4rem;
		}
	}

	:global(.profile-skeleton-skeleton-4) {
		height: 1.25rem;
		width: 6rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-4) {
			height: 1.5rem;
			width: 8rem;
		}
	}

	:global(.profile-skeleton-skeleton-5) {
		margin-bottom: 0.75rem;
		height: 1rem;
		width: 100%;
		max-width: 42rem;
	}

	:global(.profile-skeleton-skeleton-6) {
		margin-bottom: 1.5rem;
		height: 1rem;
		max-width: 42rem;
	}

	:global(.profile-skeleton-skeleton-7) {
		height: 1rem;
		width: 5rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-7) {
			width: 6rem;
		}
	}

	.grid-box-5 {
		margin-bottom: 1.5rem;
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 1rem;
	}

	@media (width >= 40rem) {
		.grid-box-5 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (width >= 64rem) {
		.grid-box-5 {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}

	:global(.profile-skeleton-card-2) {
		padding-block: 0;
	}

	:global(.profile-skeleton-card-content-2) {
		padding: 1rem;
	}

	:global(.profile-skeleton-skeleton-8) {
		margin-top: 0.25rem;
		height: 1.5rem;
		width: 6rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-8) {
			height: 2rem;
			width: 8rem;
		}
	}

	:global(.profile-skeleton-skeleton-9) {
		margin-top: 0.25rem;
		height: 0.75rem;
		width: 4rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-9) {
			width: 5rem;
		}
	}

	:global(.profile-skeleton-skeleton-10) {
		height: 1.5rem;
		width: 5rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-10) {
			height: 2rem;
			width: 7rem;
		}
	}

	:global(.profile-skeleton-skeleton-11) {
		margin-top: 0.25rem;
		height: 0.75rem;
		width: 5rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-11) {
			width: 6rem;
		}
	}

	.spaced-5 {
		margin-top: 0.75rem;
		border-top-style: solid;
		border-top-width: 1px;
		border-color: var(--muted);
		padding-top: 0.75rem;
	}

	:global(.profile-skeleton-skeleton-12) {
		height: 1.25rem;
		width: 4rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-12) {
			height: 1.5rem;
			width: 6rem;
		}
	}

	:global(.profile-skeleton-card-header) {
		padding-bottom: 0.75rem;
	}

	:global(.profile-skeleton-skeleton-13) {
		height: 1rem;
		width: 8rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-13) {
			width: 12rem;
		}
	}

	:global(.profile-skeleton-card-content-3) {
		padding: 0;
	}

	.spaced-6 {
		padding: 1rem;
	}

	@media (width >= 40rem) {
		.spaced-6 {
			padding: 1.5rem;
		}
	}

	.inline-box-10 {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding-block: 0.75rem;
	}

	.inline-box-10:last-child {
		border-bottom-style: solid;
		border-bottom-width: 0px;
	}

	@media (width >= 40rem) {
		.inline-box-10 {
			gap: 1rem;
			padding-block: 1rem;
		}
	}

	:global(.profile-skeleton-skeleton-14) {
		height: 1.5rem;
		width: 1.5rem;
		border-radius: 9999px;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-14) {
			height: 2rem;
			width: 2rem;
		}
	}

	:global(.profile-skeleton-skeleton-15) {
		height: 1rem;
		width: 4rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-15) {
			width: 6rem;
		}
	}

	:global(.profile-skeleton-skeleton-16) {
		margin-top: 0.25rem;
		height: 0.75rem;
		width: 3rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-16) {
			width: 4rem;
		}
	}

	.part-9 {
		display: none;
	}

	@media (width >= 48rem) {
		.part-9 {
			display: block;
		}
	}

	:global(.profile-skeleton-skeleton-17) {
		height: 1rem;
		width: 3rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-17) {
			width: 4rem;
		}
	}

	:global(.profile-skeleton-skeleton-18) {
		height: 1.25rem;
		width: 8rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-18) {
			height: 1.5rem;
			width: 10rem;
		}
	}

	:global(.profile-skeleton-skeleton-19) {
		height: 1rem;
		width: 9rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-19) {
			width: 13rem;
		}
	}

	:global(.profile-skeleton-skeleton-20) {
		height: 1.25rem;
		width: 2.5rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-20) {
			height: 1.5rem;
			width: 3rem;
		}
	}

	:global(.profile-skeleton-skeleton-21) {
		height: 1rem;
		width: 4rem;
	}

	@media (width >= 40rem) {
		:global(.profile-skeleton-skeleton-21) {
			width: 5rem;
		}
	}
</style>
