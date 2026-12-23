<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import { Skeleton } from '$lib/components/ui/skeleton';
</script>

<div>
	<header class="card-2">
		<div class="bar-7">
			<div class="inline-box-6">
				<Skeleton class="season-skeleton-skeleton" />
				<Skeleton class="season-skeleton-skeleton-2" />
			</div>
			<div class="season-skeleton-stack">
				<Skeleton class="season-skeleton-skeleton-3" />
				<Skeleton class="season-skeleton-skeleton-4" />
			</div>
		</div>
		<Skeleton class="season-skeleton-skeleton-5" />
	</header>

	<Card.Root class="card-2">
		<Card.Content class="season-skeleton-card-content">
			<div class="column-2">
				<div class="season-skeleton-stack-2">
					<Skeleton class="season-skeleton-skeleton-6" />
					<Skeleton class="season-skeleton-skeleton-7" />
					<Skeleton class="season-skeleton-skeleton-8" />
				</div>
				<Skeleton class="season-skeleton-skeleton-9" />
			</div>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Skeleton class="season-skeleton-skeleton-10" />
		</Card.Header>
		<Card.Content>
			<div class="stack-2">
				{#each Array(10) as _}
					<div class="inline-box-9">
						<Skeleton class="season-skeleton-skeleton-11" />
						<Skeleton class="season-skeleton-skeleton-12" />
						<Skeleton class="season-skeleton-skeleton-13" />
						<Skeleton class="season-skeleton-skeleton-14" />
						<Skeleton class="season-skeleton-skeleton-15" />
					</div>
				{/each}
			</div>
		</Card.Content>
	</Card.Root>

	<Card.Root class="season-skeleton-card">
		<Card.Header>
			<Skeleton class="season-skeleton-skeleton-16" />
		</Card.Header>
		<Card.Content class="stack">
			{#each Array(3) as _}
				<div class="inline-box-10">
					<Skeleton class="season-skeleton-skeleton-11" />
					<Skeleton class="season-skeleton-skeleton-17" />
					<Skeleton class="season-skeleton-skeleton-18" />
				</div>
			{/each}
		</Card.Content>
	</Card.Root>
</div>

<style>
	.bar-7 {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
	}

	:global(.season-skeleton-skeleton) {
		height: 2rem;
		width: 12rem;
	}

	:global(.season-skeleton-skeleton-2) {
		height: 1.5rem;
		width: 3.5rem;
		border-radius: 9999px;
	}

	:global(.season-skeleton-stack) {
		flex-shrink: 0;
	}

	:global(:where(.season-skeleton-stack > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	:global(.season-skeleton-skeleton-3) {
		height: 2rem;
		width: 8rem;
	}

	:global(.season-skeleton-skeleton-4) {
		margin-left: auto;
		height: 0.75rem;
		width: 4rem;
	}

	:global(.season-skeleton-skeleton-5) {
		margin-top: 0.5rem;
		height: 1rem;
		width: 100%;
	}

	:global(.season-skeleton-card-content) {
		padding-top: 1.5rem;
	}

	:global(.season-skeleton-stack-2) {
		min-width: 0;
		flex: 1;
	}

	:global(:where(.season-skeleton-stack-2 > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	:global(.season-skeleton-skeleton-6) {
		height: 1.25rem;
		width: 13rem;
	}

	:global(.season-skeleton-skeleton-7) {
		height: 1rem;
		width: 100%;
		max-width: 32rem;
	}

	:global(.season-skeleton-skeleton-8) {
		height: 1rem;
		width: 66.6667%;
		max-width: 24rem;
	}

	:global(.season-skeleton-skeleton-9) {
		height: 2.25rem;
		width: 100%;
		flex-shrink: 0;
	}

	@media (width >= 40rem) {
		:global(.season-skeleton-skeleton-9) {
			width: 8rem;
		}
	}

	:global(.season-skeleton-skeleton-10) {
		height: 1.5rem;
		width: 7rem;
	}

	.inline-box-9 {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding-inline: 0.5rem;
		padding-block: 0.5rem;
	}

	:global(.season-skeleton-skeleton-11) {
		height: 1rem;
		width: 1rem;
		flex-shrink: 0;
		border-radius: 9999px;
	}

	:global(.season-skeleton-skeleton-12) {
		height: 1.75rem;
		width: 1.75rem;
		flex-shrink: 0;
		border-radius: 9999px;
	}

	:global(.season-skeleton-skeleton-13) {
		height: 1rem;
		max-width: 220px;
		min-width: 0;
		flex: 1;
	}

	:global(.season-skeleton-skeleton-14) {
		height: 1rem;
		width: 3.5rem;
		flex-shrink: 0;
	}

	:global(.season-skeleton-skeleton-15) {
		height: 1rem;
		width: 5rem;
		flex-shrink: 0;
	}

	:global(.season-skeleton-card) {
		margin-top: 1.5rem;
	}

	:global(.season-skeleton-skeleton-16) {
		height: 1.5rem;
		width: 8rem;
	}

	.inline-box-10 {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding-inline: 0.5rem;
		padding-block: 0.375rem;
	}

	:global(.season-skeleton-skeleton-17) {
		height: 1rem;
		max-width: 180px;
		flex: 1;
	}

	:global(.season-skeleton-skeleton-18) {
		height: 0.75rem;
		width: 5rem;
		flex-shrink: 0;
	}
</style>
