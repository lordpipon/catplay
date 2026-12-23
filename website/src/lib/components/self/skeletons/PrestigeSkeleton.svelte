<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import * as Avatar from '$lib/components/ui/avatar';
</script>

<div class="grid-box-4">
	<div class="column-3">
		<Card.Root class="prestige-skeleton-card">
			<Card.Header class="prestige-skeleton-card-header">
				<Card.Title class="prestige-skeleton-card-title">How</Card.Title>
			</Card.Header>
			<Card.Content class="card-content-2">
				<div class="grid-box-5">
					{#each Array(3) as _, i}
						<div class="inline-box-5">
							<div
								class="center-3"
							>
								{i + 1}
							</div>
							<div class="stack-5">
								<Skeleton class="skeleton-5" />
								<Skeleton class="prestige-skeleton-skeleton" />
								<Skeleton class="prestige-skeleton-skeleton-2" />
							</div>
						</div>
					{/each}
				</div>
			</Card.Content>
		</Card.Root>

		<Card.Root class="prestige-skeleton-card-2">
			<Card.Header>
				<Card.Title class="inline-box">
					Progress
				</Card.Title>
			</Card.Header>
			<Card.Content class="prestige-skeleton-card-content">
				<div class="card-content-3">
					<div class="stack">
						<div class="bar-7">
							<Skeleton class="prestige-skeleton-skeleton-3" />
							<Skeleton class="skeleton-3" />
						</div>
						<Skeleton class="prestige-skeleton-skeleton-4" />
					</div>

					<div class="part-9">
						<table class="table-box">
							<tbody class="part-8">
								{#each Array(3) as _}
									<tr>
										<td class="cell">
											<Skeleton class="skeleton-2" />
										</td>
										<td class="cell-2">
											<Skeleton class="prestige-skeleton-skeleton-5" />
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</div>

				<Skeleton class="prestige-skeleton-skeleton-6" />

				<Skeleton class="prestige-skeleton-skeleton-7" />
			</Card.Content>
		</Card.Root>
	</div>

	<div class="column">
		<Card.Root class="prestige-skeleton-card-3">
			<Card.Header class="prestige-skeleton-card-header">
				<Card.Title class="prestige-skeleton-card-title">Preview</Card.Title>
			</Card.Header>
			<Card.Content class="card-content-2">
				<div class="stack">
					<Skeleton class="skeleton-6" />
					<div class="inline-box-9">
						<Avatar.Root class="prestige-skeleton-avatar">
							<Avatar.Fallback>
								<Skeleton class="prestige-skeleton-skeleton-8" />
							</Avatar.Fallback>
						</Avatar.Root>
						<div class="stack-4">
							<div class="inline-box-6">
								<Skeleton class="skeleton-2" />
								<Skeleton class="skeleton" />
							</div>
							<Skeleton class="skeleton-4" />
						</div>
					</div>
				</div>

				<div class="stack">
					<Skeleton class="prestige-skeleton-skeleton-9" />
					<div
						class="prestige-skeleton-inline"
					>
						<Avatar.Root class="prestige-skeleton-avatar">
							<Avatar.Fallback>
								<Skeleton class="prestige-skeleton-skeleton-8" />
							</Avatar.Fallback>
						</Avatar.Root>
						<div class="stack-4">
							<div class="inline-box-6">
								<Skeleton class="skeleton-2" />
								<Skeleton class="skeleton-2" />
							</div>
							<Skeleton class="skeleton-4" />
						</div>
					</div>
				</div>
			</Card.Content>
		</Card.Root>

		<Card.Root class="prestige-skeleton-card-3">
			<Card.Header class="prestige-skeleton-card-header">
				<Card.Title class="prestige-skeleton-card-title">Levels</Card.Title>
			</Card.Header>
			<Card.Content class="stack-2">
				{#each Array(5) as _}
					<div class="bar-8">
						<div class="inline-box">
							<Skeleton class="icon-16" />
							<Skeleton class="skeleton-2" />
						</div>
						<Skeleton class="skeleton-4" />
					</div>
				{/each}
			</Card.Content>
		</Card.Root>
	</div>
</div>

<style>
	.column-3 {
		display: flex;
		flex-direction: column;
	}

	@media (width >= 64rem) {
		.column-3 {
			grid-column: span 2 / span 2;
		}
	}

	:global(.prestige-skeleton-card) {
		margin-bottom: 1.5rem;
		gap: 0.25rem;
	}

	:global(.prestige-skeleton-card-header) {
		padding-bottom: 0.5rem;
	}

	:global(.prestige-skeleton-card-title) {
		font-size: 1rem;
		line-height: 1.5;
	}

	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 1rem;
	}

	@media (width >= 48rem) {
		.grid-box-5 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.center-3 {
		display: flex;
		height: 1.5rem;
		width: 1.5rem;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background-color: color-mix(in oklab, var(--primary) 10%, transparent);
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		color: var(--primary);
	}

	:global(.prestige-skeleton-skeleton) {
		height: 0.75rem;
		width: 100%;
	}

	:global(.prestige-skeleton-skeleton-2) {
		height: 0.75rem;
		width: 75%;
	}

	:global(.prestige-skeleton-card-2) {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 0.25rem;
	}

	:global(.prestige-skeleton-card-content) {
		display: flex;
		flex: 1;
		flex-direction: column;
	}

	:global(:where(.prestige-skeleton-card-content > :not(:last-child))) {
		margin-bottom: 1.5rem;
	}

	.bar-7 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(.prestige-skeleton-skeleton-3) {
		height: 1rem;
		width: 8rem;
	}

	:global(.prestige-skeleton-skeleton-4) {
		height: 0.5rem;
		width: 100%;
		border-radius: 9999px;
	}

	.part-9 {
		overflow: hidden;
		border-radius: var(--radius-xl);
		border-style: solid;
		border-width: 1px;
	}

	.table-box {
		width: 100%;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.cell {
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
	}

	.cell-2 {
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
		text-align: right;
	}

	:global(.prestige-skeleton-skeleton-5) {
		margin-left: auto;
		height: 1rem;
		width: 6rem;
	}

	:global(.prestige-skeleton-skeleton-6) {
		height: 1rem;
		width: 10rem;
	}

	:global(.prestige-skeleton-skeleton-7) {
		height: 3rem;
		width: 100%;
		border-radius: var(--radius);
	}

	:global(.prestige-skeleton-card-3) {
		flex: 1;
		gap: 0.25rem;
	}

	.inline-box-9 {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding: 0.75rem;
	}

	:global(.prestige-skeleton-avatar) {
		height: 2.5rem;
		width: 2.5rem;
		flex-shrink: 0;
	}

	:global(.prestige-skeleton-skeleton-8) {
		height: 100%;
		width: 100%;
		border-radius: 9999px;
	}

	:global(.prestige-skeleton-skeleton-9) {
		height: 0.75rem;
		width: 2.5rem;
	}

	:global(.prestige-skeleton-inline) {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 2px;
		border-color: color-mix(in oklab, var(--warning) 30%, transparent);
		background-color: color-mix(in oklab, var(--warning) 50%, transparent);
		padding: 0.75rem;
	}

	:global(.prestige-skeleton-inline:is(.dark *)) {
		background-color: color-mix(in oklab, var(--warning) 20%, transparent);
	}

	.bar-8 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-block: 0.25rem;
	}
</style>
