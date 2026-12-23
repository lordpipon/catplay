<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import { Separator } from '$lib/components/ui/separator';
	import { Skeleton } from '$lib/components/ui/skeleton';
</script>

<div class="inline-box-2">
	<div class="spaced-5">
		<Skeleton class="hopium-question-skeleton-skeleton" />
	</div>
	<div class="part">
		<Skeleton class="hopium-question-skeleton-skeleton-2" />
		<Skeleton class="hopium-question-skeleton-skeleton-3" />
	</div>
</div>

<div class="inline-box-9">
	<Skeleton class="skeleton-4" />
	<Skeleton class="hopium-question-skeleton-skeleton-4" />
	<Skeleton class="hopium-question-skeleton-skeleton-5" />
</div>

<div class="grid-box-5">
	<div class="grid-box-6">
		<div class="part-7">
			<Card.Root class="hopium-question-skeleton-card">
				<Card.Header>
					<div class="bar">
						<div class="inline-box-2">
							<Skeleton class="avatar-2" />
							<Skeleton class="hopium-question-skeleton-skeleton-6" />
						</div>
						<div class="part-4">
							<Skeleton class="hopium-question-skeleton-skeleton-7" />
							<Skeleton class="skeleton" />
						</div>
					</div>
				</Card.Header>
				<Card.Content>
					<Skeleton class="hopium-question-skeleton-skeleton-8" />
				</Card.Content>
			</Card.Root>
		</div>

		<div class="hopium-question-skeleton-stack">
			<Card.Root>
				<Card.Header>
					<Skeleton class="hopium-question-skeleton-skeleton-9" />
				</Card.Header>
				<Card.Content class="card-content-3">
					<div class="grid-box-7">
						<Skeleton class="hopium-question-skeleton-skeleton-10" />
						<Skeleton class="hopium-question-skeleton-skeleton-10" />
					</div>

					<Skeleton class="hopium-question-skeleton-skeleton-11" />

					<div class="inline-box-3">
						<Skeleton class="hopium-question-skeleton-skeleton-12" />
						<Skeleton class="hopium-question-skeleton-skeleton-12" />
						<Skeleton class="hopium-question-skeleton-skeleton-12" />
						<Skeleton class="hopium-question-skeleton-skeleton-12" />
					</div>

					<div class="stack">
						<div class="bar-2">
							<Skeleton class="skeleton" />
							<Skeleton class="skeleton-3" />
						</div>
						<div class="bar-2">
							<Skeleton class="skeleton" />
							<Skeleton class="skeleton-3" />
						</div>
					</div>

					<Skeleton class="hopium-question-skeleton-skeleton-10" />
				</Card.Content>
			</Card.Root>
		</div>
	</div>

	<div class="grid-box-8">
		<Card.Root class="card-4">
			<Card.Header>
				<div class="inline-box-2">
					<div class="spaced-6">
						<Skeleton class="icon-20" />
					</div>
					<Skeleton class="hopium-question-skeleton-skeleton-13" />
				</div>
			</Card.Header>
			<Card.Content class="card-header">
				<div class="stack-3">
					<div class="bar">
						<div>
							<Skeleton class="hopium-question-skeleton-skeleton-14" />
							<Skeleton class="hopium-question-skeleton-skeleton-15" />
						</div>
						<Skeleton class="hopium-question-skeleton-skeleton-6" />
					</div>
					<div class="bar">
						<div>
							<Skeleton class="hopium-question-skeleton-skeleton-16" />
							<Skeleton class="hopium-question-skeleton-skeleton-15" />
						</div>
						<Skeleton class="hopium-question-skeleton-skeleton-6" />
					</div>
					<Separator />
					<div class="bar">
						<Skeleton class="skeleton-5" />
						<Skeleton class="hopium-question-skeleton-skeleton-6" />
					</div>
				</div>
			</Card.Content>
		</Card.Root>

		<Card.Root class="card-4">
			<Card.Header>
				<div class="inline-box-2">
					<div class="spaced-6">
						<Skeleton class="icon-20" />
					</div>
					<Skeleton class="hopium-question-skeleton-skeleton-17" />
				</div>
			</Card.Header>
			<Card.Content>
				<div class="stack">
					<div class="bar-2">
						<Skeleton class="skeleton-2" />
						<Skeleton class="skeleton" />
					</div>
					<div class="bar-2">
						<Skeleton class="skeleton" />
						<Skeleton class="hopium-question-skeleton-skeleton-18" />
					</div>
					<div class="bar-2">
						<Skeleton class="hopium-question-skeleton-skeleton-19" />
						<Skeleton class="skeleton-2" />
					</div>
					<div class="bar-2">
						<Skeleton class="skeleton" />
						<Skeleton class="skeleton-2" />
					</div>
				</div>
			</Card.Content>
		</Card.Root>
	</div>

	<Card.Root class="hopium-question-skeleton-card">
		<Card.Header>
			<div class="inline-box-2">
				<div class="spaced-6">
					<Skeleton class="avatar-2" />
				</div>
				<Skeleton class="hopium-question-skeleton-skeleton-13" />
			</div>
		</Card.Header>
		<Card.Content class="hopium-question-skeleton-card-content">
			<div class="card-content-2">
				{#each Array(3) as _}
					<div class="bar-7">
						<div class="inline-box-8">
							<Skeleton class="hopium-question-skeleton-skeleton-20" />
							<div>
								<Skeleton class="hopium-question-skeleton-skeleton-21" />
								<Skeleton class="skeleton-4" />
							</div>
							<Skeleton class="hopium-question-skeleton-skeleton-22" />
						</div>
						<div class="part-4">
							<Skeleton class="hopium-question-skeleton-skeleton-23" />
							<Skeleton class="skeleton-4" />
						</div>
					</div>
				{/each}
			</div>
		</Card.Content>
	</Card.Root>
</div>

<style>
	.spaced-5 {
		border-radius: var(--radius);
		background-color: var(--muted);
		padding: 1rem;
	}

	:global(.hopium-question-skeleton-skeleton) {
		height: 3.5rem;
		width: 3.5rem;
	}

	:global(.hopium-question-skeleton-skeleton-2) {
		margin-bottom: 0.5rem;
		height: 2rem;
		width: 75%;
	}

	:global(.hopium-question-skeleton-skeleton-3) {
		height: 1rem;
		width: 33.3333%;
	}

	.inline-box-9 {
		margin-top: 0.75rem;
		margin-bottom: 1rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem;
	}

	:global(.hopium-question-skeleton-skeleton-4) {
		height: 1rem;
		width: 1rem;
		border-radius: 9999px;
	}

	:global(.hopium-question-skeleton-skeleton-5) {
		height: 1rem;
		width: 8rem;
	}

	.grid-box-5 {
		display: grid;
		gap: 2rem;
	}

	.grid-box-6 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 2rem;
	}

	@media (width >= 64rem) {
		.grid-box-6 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	:global(.hopium-question-skeleton-card) {
		box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
	}

	:global(.hopium-question-skeleton-skeleton-6) {
		height: 1.5rem;
		width: 4rem;
	}

	:global(.hopium-question-skeleton-skeleton-7) {
		margin-bottom: 0.25rem;
		height: 2.5rem;
		width: 5rem;
	}

	:global(.hopium-question-skeleton-skeleton-8) {
		height: 400px;
		width: 100%;
		border-radius: var(--radius);
	}

	:global(:where(.hopium-question-skeleton-stack > :not(:last-child))) {
		margin-bottom: 1.5rem;
	}

	@media (width >= 64rem) {
		:global(.hopium-question-skeleton-stack) {
			grid-column: span 1 / span 1;
		}
	}

	:global(.hopium-question-skeleton-skeleton-9) {
		height: 1.5rem;
		width: 5rem;
	}

	.grid-box-7 {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1rem;
	}

	:global(.hopium-question-skeleton-skeleton-10) {
		height: 3rem;
		width: 100%;
		border-radius: var(--radius-md);
	}

	:global(.hopium-question-skeleton-skeleton-11) {
		height: 2.5rem;
		width: 100%;
		border-radius: var(--radius-md);
	}

	:global(.hopium-question-skeleton-skeleton-12) {
		height: 2.25rem;
		flex: 1;
		border-radius: var(--radius-md);
	}

	.grid-box-8 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 1.5rem;
	}

	@media (width >= 64rem) {
		.grid-box-8 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	.spaced-6 {
		border-radius: 9999px;
		background-color: var(--muted);
		padding: 0.5rem;
	}

	:global(.hopium-question-skeleton-skeleton-13) {
		height: 1.5rem;
		width: 8rem;
	}

	:global(.hopium-question-skeleton-skeleton-14) {
		margin-bottom: 0.25rem;
		height: 1rem;
		width: 4rem;
	}

	:global(.hopium-question-skeleton-skeleton-15) {
		height: 0.75rem;
		width: 5rem;
	}

	:global(.hopium-question-skeleton-skeleton-16) {
		margin-bottom: 0.25rem;
		height: 1rem;
		width: 3.5rem;
	}

	:global(.hopium-question-skeleton-skeleton-17) {
		height: 1.5rem;
		width: 7rem;
	}

	:global(.hopium-question-skeleton-skeleton-18) {
		height: 1rem;
		width: 2rem;
	}

	:global(.hopium-question-skeleton-skeleton-19) {
		height: 1rem;
		width: 3.5rem;
	}

	:global(.hopium-question-skeleton-card-content) {
		padding-bottom: 1.5rem;
	}

	.bar-7 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		border-radius: var(--radius-xl);
		border-style: solid;
		border-width: 1px;
		padding: 1rem;
	}

	:global(.hopium-question-skeleton-skeleton-20) {
		height: 2.5rem;
		width: 2.5rem;
		border-radius: 9999px;
	}

	:global(.hopium-question-skeleton-skeleton-21) {
		margin-bottom: 0.25rem;
		height: 1rem;
		width: 6rem;
	}

	:global(.hopium-question-skeleton-skeleton-22) {
		height: 1.25rem;
		width: 2rem;
		border-radius: 9999px;
	}

	:global(.hopium-question-skeleton-skeleton-23) {
		margin-bottom: 0.25rem;
		height: 1.25rem;
		width: 3rem;
	}
</style>
