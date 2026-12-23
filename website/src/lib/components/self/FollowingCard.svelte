<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import * as Avatar from '$lib/components/ui/avatar';
	import PlayerListDialog from '$lib/components/self/PlayerListDialog.svelte';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import UserName from '$lib/components/self/UserName.svelte';
	import CoinIcon from '$lib/components/self/CoinIcon.svelte';
	import { formatRelativeTime, formatValue, getPublicUrl } from '$lib/utils';

	type Player = {
		id: number;
		name: string;
		username: string;
		image: string | null;
		nameColor?: string | null;
	};

	type Trade = {
		id: number;
		type: 'BUY' | 'SELL';
		totalValue: number;
		timestamp: number;
		name: string;
		username: string;
		image: string | null;
		nameColor?: string | null;
		coinSymbol: string;
		coinName: string;
		coinIcon: string | null;
	};

	let {
		players,
		trades,
		loading = false
	}: { players: Player[]; trades: Trade[]; loading?: boolean } = $props();

	let open = $state(false);
</script>

{#snippet avatar(person: { name: string; image: string | null }, size: string)}
	<Avatar.Root class="{size} avatar">
		<Avatar.Image src={getPublicUrl(person.image)} alt={person.name} />
		<Avatar.Fallback class="following-card-avatar-fallback">
			{person.name?.charAt(0)?.toUpperCase() ?? '?'}
		</Avatar.Fallback>
	</Avatar.Root>
{/snippet}

<section class="panel">
	<div class="bar-7">
		<h2 class="title">{m.following()}</h2>
		<button
			class="button-3"
			onclick={() => (open = true)}
		>
			{players.length}
			{players.length === 1 ? m.player() : m.players()}
		</button>
	</div>

	{#if loading}
		{#each Array(3) as _}
			<div class="inline-box-9">
				<Skeleton class="following-card-skeleton" />
				<div class="following-card-stack">
					<Skeleton class="following-card-skeleton-2" />
					<Skeleton class="following-card-skeleton-3" />
				</div>
			</div>
		{/each}
	{:else if trades.length === 0}
		<p class="fine-print-6">
			{m.no_big_trades_from_players_you()}
		</p>
	{:else}
		<div class="part-9">
			{#each trades as trade (trade.id)}
				<div class="inline-box-10">
					<a href={`/user/${trade.username}`} aria-label={m.name_s_profile({ name: trade.name })}>
						{@render avatar(trade, 'following-card-cell')}
					</a>
					<a href={`/coin/${trade.coinSymbol}`} class="link-2">
						<span class="bar-8">
							<span class="ellipsis-5">
								<UserName name={trade.name} nameColor={trade.nameColor} />
							</span>
							<span class="note-8">
								{formatRelativeTime(new Date(trade.timestamp))}
							</span>
						</span>
						<span class="inline-box-11">
							<span
								class="copy-2 {trade.type === 'BUY' ? 'following-card-tone-up' : 'following-card-tone-down'}"
							>
								{trade.type === 'BUY' ? m.bought() : m.sold()}
							</span>
							<span class="copy-10">{formatValue(trade.totalValue)}</span>
							<span class="tone-muted">{m.of()}</span>
							<CoinIcon
								icon={trade.coinIcon}
								symbol={trade.coinSymbol}
								name={trade.coinName}
								size={4}
								class="following-card-coin-icon"
							/>
							<span class="ellipsis-6">*{trade.coinSymbol}</span>
						</span>
					</a>
				</div>
			{/each}
		</div>
	{/if}
</section>

<PlayerListDialog bind:open title={m.following_count({ count: players.length })} {players} />

<style>
	:global(.following-card-avatar-fallback) {
		font-size: 10px;
	}

	.bar-7 {
		margin-bottom: 0.375rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.button-3 {
		cursor: pointer;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.button-3:hover {
			color: var(--foreground);
		}
	}

	.inline-box-9 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding-block: 0.375rem;
	}

	:global(.following-card-skeleton) {
		height: 1.75rem;
		width: 1.75rem;
		flex-shrink: 0;
		border-radius: 9999px;
	}

	:global(.following-card-stack) {
		flex: 1;
	}

	:global(:where(.following-card-stack > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	:global(.following-card-skeleton-2) {
		height: 0.875rem;
		width: 66.6667%;
	}

	:global(.following-card-skeleton-3) {
		height: 0.75rem;
		width: 50%;
	}

	.fine-print-6 {
		padding-block: 1rem;
		text-align: center;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.part-9 {
		margin-inline: -0.5rem;
	}

	.inline-box-10 {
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
		.inline-box-10:hover {
			background-color: var(--muted);
		}
	}

	.link-2 {
		min-width: 0;
		flex: 1;
		line-height: 1.25;
	}

	.bar-8 {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.ellipsis-5 {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
	}

	.note-8 {
		flex-shrink: 0;
		font-size: 11px;
		color: var(--muted-foreground);
	}

	.inline-box-11 {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	:global(.following-card-coin-icon) {
		flex-shrink: 0;
	}

	:global(.following-card-coin-icon>span) {
		font-size: 7px;
	}

	.ellipsis-6 {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-weight: 500;
	}

	:global(.following-card-cell) {
		height: 1.75rem;
		width: 1.75rem;
	}

	:global(.following-card-tone-up) {
		color: var(--success);
	}

	:global(.following-card-tone-down) {
		color: var(--destructive);
	}
</style>
