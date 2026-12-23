<script lang="ts">
	import { translateText } from '$lib/i18n';
	import { m } from '$lib/paraglide/messages';
	import * as Card from '$lib/components/ui/card';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Button } from '$lib/components/ui/button';
	import * as HoverCard from '$lib/components/ui/hover-card';
	import { formatValue, getPublicUrl } from '$lib/utils';
	import UserProfilePreview from '$lib/components/self/UserProfilePreview.svelte';
	import UserName from '$lib/components/self/UserName.svelte';
	import { onMount, onDestroy } from 'svelte';
	import { goto } from '$app/navigation';

	let {
		data = null,
		limit = 5,
		fill = true
	} = $props<{ data?: any; limit?: number; fill?: boolean }>();

	let now = $state(Date.now());
	let timer: ReturnType<typeof setInterval> | undefined;

	onMount(() => {
		timer = setInterval(() => (now = Date.now()), 1000);
	});
	onDestroy(() => clearInterval(timer));

	let season = $derived(data?.season ?? null);
	let leaderboard = $derived(data?.leaderboard ?? []);
	let me = $derived(data?.me ?? null);

	let endsAt = $derived(season ? new Date(season.endsAt).getTime() : 0);
	let msLeft = $derived(Math.max(0, endsAt - now));

	let countdown = $derived.by(() => {
		const total = Math.floor(msLeft / 1000);
		const days = Math.floor(total / 86400);
		const hours = Math.floor((total % 86400) / 3600);
		const mins = Math.floor((total % 3600) / 60);
		const secs = total % 60;
		if (days > 0) return `${days}d ${hours}h`;
		if (hours > 0) return `${hours}h ${mins}m`;
		return `${mins}m ${secs}s`;
	});

	let top = $derived(leaderboard.slice(0, limit));

	let showOwnRow = $derived(
		me?.joined && me?.rank != null && !top.some((e: any) => e.userId === me.userId)
	);
</script>

{#snippet score(value: number, growth: number)}
	<span class="copy-11">
		<span class="copy-12">{formatValue(value)}</span>
		<span
			class="copy-13 {growth >= 1
				? 'tone-up-2'
				: 'tone-down-2'}"
		>
			{growth.toFixed(2)}x
		</span>
	</span>
{/snippet}

{#if season}
	<Card.Root class="card-5 {fill ? 'season-card-card' : ''}">
		<Card.Header>
			<div class="bar-7">
				<Card.Title class="season-card-card-title">{translateText(season.name)}</Card.Title>
				<span class="note-8">{m.countdown_left({ countdown })}</span>
			</div>
		</Card.Header>

		<Card.Content class="season-card-card-content">
			{#if top.length > 0}
				<div class="part-9">
					{#each top as entry (entry.userId)}
						<HoverCard.Root openDelay={200} closeDelay={100}>
							<HoverCard.Trigger
								href={`/user/${entry.username}`}
								class="season-card-hover-card-trigger"
							>
								<span class="inline-box-9">
									<span class="fine-print-6">{entry.rank}</span>
								</span>
								<Avatar.Root class="season-card-avatar">
									<Avatar.Image src={getPublicUrl(entry.image)} alt={entry.name ?? entry.username} />
									<Avatar.Fallback class="season-card-avatar-fallback">
										{(entry.name ?? entry.username ?? '?').charAt(0).toUpperCase()}
									</Avatar.Fallback>
								</Avatar.Root>
								<span class="ellipsis-3">
									<UserName name={entry.name ?? entry.username} nameColor={entry.nameColor} />
									<span class="tone-muted">(@{entry.username})</span>
								</span>
								{@render score(entry.score, entry.growth)}
							</HoverCard.Trigger>
							<HoverCard.Content class="hover-card-content" side="top" sideOffset={14}>
								<UserProfilePreview userId={entry.userId} />
							</HoverCard.Content>
						</HoverCard.Root>
					{/each}

					{#if showOwnRow}
						<a
							href="/season"
							class="link-2"
						>
							<span class="fine-print-7">
								{me.rank}
							</span>
							<span class="ellipsis-3">{m.you()}</span>
							{@render score(me.score, me.growth)}
						</a>
					{/if}
				</div>
			{:else}
				<p class="center-3">
					{m.no_one_has_entered_yet_be()}
				</p>
			{/if}

			<Button size="sm" class="button" onclick={() => goto('/season')}>
				{me?.joined ? m.view_more() : m.enter_ranked()}
			</Button>
		</Card.Content>
	</Card.Root>
{/if}

<style>
	.copy-11 {
		flex-shrink: 0;
		text-align: right;
		line-height: 1.25;
	}

	.copy-12 {
		display: block;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	.copy-13 {
		display: block;
		font-size: 10px;
		font-variant-numeric: tabular-nums;
	}

	.bar-7 {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.5rem;
	}

	:global(.season-card-card-title) {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.note-8 {
		flex-shrink: 0;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
		font-variant-numeric: tabular-nums;
	}

	:global(.season-card-card-content) {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 0.75rem;
	}

	.part-9 {
		margin-inline: -0.5rem;
		flex: 1;
	}

	:global(.season-card-hover-card-trigger) {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		border-radius: var(--radius-md);
		padding-inline: 0.5rem;
		padding-block: 0.25rem;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		:global(.season-card-hover-card-trigger:hover) {
			background-color: color-mix(in oklab, var(--muted) 60%, transparent);
		}
	}

	.inline-box-9 {
		display: flex;
		width: 1.25rem;
		flex-shrink: 0;
		justify-content: center;
	}

	.fine-print-6 {
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 700;
		color: var(--muted-foreground);
		font-variant-numeric: tabular-nums;
	}

	:global(.season-card-avatar) {
		height: 1.5rem;
		width: 1.5rem;
		flex-shrink: 0;
	}

	:global(.season-card-avatar-fallback) {
		font-size: 10px;
	}

	.link-2 {
		margin-top: 0.25rem;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		border-radius: var(--radius-md);
		border-top-style: solid;
		border-top-width: 1px;
		background-color: color-mix(in oklab, var(--muted) 40%, transparent);
		padding-inline: 0.5rem;
		padding-block: 0.375rem;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.link-2:hover {
			background-color: color-mix(in oklab, var(--muted) 70%, transparent);
		}
	}

	.fine-print-7 {
		width: 1rem;
		flex-shrink: 0;
		text-align: center;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 700;
		color: var(--muted-foreground);
		font-variant-numeric: tabular-nums;
	}

	.center-3 {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		padding-block: 0.5rem;
		text-align: center;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.tone-up-2 {
		color: var(--success);
	}

	.tone-down-2 {
		color: var(--destructive);
	}

	:global(.season-card-card) {
		height: 100%;
	}
</style>
