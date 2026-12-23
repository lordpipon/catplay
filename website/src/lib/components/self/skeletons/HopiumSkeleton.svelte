<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import { Skeleton } from '$lib/components/ui/skeleton';
</script>

<div class="grid-box-5">
	{#each Array(6) as _}
		<Card.Root class="hopium-skeleton-card">
			<Card.Header class="card-header">
				<div class="bar-4">
					<div class="hopium-skeleton-stack">
						<Skeleton class="hopium-skeleton-skeleton" />
						<Skeleton class="hopium-skeleton-skeleton-2" />
					</div>

					<div class="column-3">
						<div class="inline-box-9">
							<Skeleton class="hopium-skeleton-skeleton-3" />
							<div class="overlay">
								<Skeleton class="hopium-skeleton-skeleton-4" />
							</div>
						</div>
					</div>
				</div>

				<div class="inline-box">
					<Skeleton class="skeleton-5" />
					<Skeleton class="hopium-skeleton-skeleton-5" />
					<Skeleton class="skeleton" />
				</div>

				<div class="inline-box-10">
					<Skeleton class="hopium-skeleton-skeleton-6" />
					<Skeleton class="skeleton-2" />
				</div>
			</Card.Header>
		</Card.Root>
	{/each}
</div>

<style>
	.grid-box-5 {
		display: grid;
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

	:global(.hopium-skeleton-card) {
		display: flex;
		flex-direction: column;
	}

	:global(.hopium-skeleton-stack) {
		flex: 1;
	}

	:global(:where(.hopium-skeleton-stack > :not(:last-child))) {
		margin-bottom: 0.75rem;
	}

	:global(.hopium-skeleton-skeleton) {
		height: 1.5rem;
		width: 100%;
	}

	:global(.hopium-skeleton-skeleton-2) {
		height: 1.5rem;
		width: 75%;
	}

	.column-3 {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.5rem;
	}

	.inline-box-9 {
		position: relative;
		display: flex;
		height: 3rem;
		width: 4rem;
		align-items: flex-end;
		justify-content: center;
	}

	:global(.hopium-skeleton-skeleton-3) {
		height: 2.5rem;
		width: 4rem;
		border-radius: 9999px;
	}

	.overlay {
		position: absolute;
		bottom: 0;
	}

	:global(.hopium-skeleton-skeleton-4) {
		height: 1rem;
		width: 2rem;
	}

	:global(.hopium-skeleton-skeleton-5) {
		height: 0.25rem;
		width: 0.25rem;
		border-radius: 9999px;
	}

	.inline-box-10 {
		margin-top: 0.5rem;
		margin-bottom: 0.5rem;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	:global(.hopium-skeleton-skeleton-6) {
		height: 1.25rem;
		width: 1.25rem;
		border-radius: 9999px;
	}
</style>
