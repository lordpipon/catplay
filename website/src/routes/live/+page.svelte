<script lang="ts">
	import { promoSentence } from '$lib/utils/promo';
	import type { LiveTrade } from '$lib/stores/websocket';
	import { m } from '$lib/paraglide/messages';
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui/card';
	import { Badge } from '$lib/components/ui/badge';
	import * as Avatar from '$lib/components/ui/avatar';
	import * as HoverCard from '$lib/components/ui/hover-card';
	import { allTradesStore, isLoadingTrades, loadInitialTrades } from '$lib/stores/websocket';
	import { goto } from '$app/navigation';
	import { formatQuantity, formatRelativeTime, formatValue, getPublicUrl } from '$lib/utils';
	import CoinIcon from '$lib/components/self/CoinIcon.svelte';
	import UserProfilePreview from '$lib/components/self/UserProfilePreview.svelte';
	import LiveTradeSkeleton from '$lib/components/self/skeletons/LiveTradeSkeleton.svelte';
	import SEO from '$lib/components/self/SEO.svelte';
	import { onMount } from 'svelte';

	function handleCoinClick(coinSymbol: string, trade: any) {
		if (trade.type === 'TRANSFER_IN' || trade.type === 'TRANSFER_OUT') {
			goto(`/user/${trade.username}`);
		} else {
			goto(`/coin/${coinSymbol.toLowerCase()}`);
		}
	}

	const tradeSentence = (trade: LiveTrade) =>
		promoSentence(
			trade.username,
			trade.promoCreator,
			trade.totalValue,
			trade.amount,
			trade.coinSymbol
		);

	onMount(() => {
		loadInitialTrades('expanded');
	});
</script>

<SEO
	title={m.live_trades_catplay()}
	description="Watch real-time virtual cryptocurrency trading activity in the Catplay simulation game. See live trades, user activity, and market movements as they happen."
	keywords="live crypto trades game, real-time trading simulation, virtual trading activity, crypto game stream"
/>

<div class="page">
	<header class="header">
		<div>
			<h1>{m.live_trades()}</h1>
			<p class="note-8">
				{m.real_time_trading_activity_for_all()}
			</p>
		</div>
	</header>

	<Card>
		<CardHeader>
			<CardTitle class="live-card-title">
				{m.stream()}
				{#if $allTradesStore.length > 0}
					<Badge variant="secondary" class="live-badge">
						{m.count_tradecount({ count: $allTradesStore.length })}
					</Badge>
				{/if}
			</CardTitle>
		</CardHeader>
		<CardContent>
			<div>
				{#if $isLoadingTrades}
					<LiveTradeSkeleton />
				{:else if $allTradesStore.length === 0}
					<div class="column-3">
						<h3 class="title-3">{m.waiting_for_trades()}</h3>
						<p class="note-8">
							{m.all_trades_will_appear_here_in()}
						</p>
					</div>
				{:else}
					{#each $allTradesStore as trade, index (`${trade.timestamp}-${trade.username}-${trade.coinSymbol}-${trade.type}-${index}`)}
						<div
							class="bar-7"
						>
							<div class="inline-box-9">
								<div class="sized">
									<div class="inline-box-10">
								{#if trade.viaPromo}
										<span class="fine-print-6">{tradeSentence(trade)}</span>
									{:else if trade.type === 'TRANSFER_IN' || trade.type === 'TRANSFER_OUT'}
										{#if trade.coinSymbol === 'gems'}
											<span class="copy-11">
												{m.amount_gems({ amount: trade.amount })}
											</span>
											<span class="fine-print-6">
												{trade.type === 'TRANSFER_IN' ? m.received_by() : m.sent_by()}
											</span>
										{:else if trade.amount > 0}
											<button
												onclick={() => handleCoinClick(trade.coinSymbol, trade)}
												class="button-3"
											>
												<CoinIcon
													icon={trade.coinIcon}
													symbol={trade.coinSymbol}
													name={trade.coinName || trade.coinSymbol}
													size={5}
													class="live-coin-icon"
												/>
												<span class="copy-11">
													{formatQuantity(trade.amount)} *{trade.coinSymbol}
												</span>
											</button>
											<span class="fine-print-6">
												{trade.type === 'TRANSFER_IN' ? m.received_by() : m.sent_by()}
											</span>
										{:else}
											<span class="copy-11">
												{formatValue(trade.totalValue)}
											</span>
											<span class="fine-print-6">
												{trade.type === 'TRANSFER_IN' ? m.received_by() : m.sent_by()}
											</span>
										{/if}
										{:else}
											<button
												onclick={() => handleCoinClick(trade.coinSymbol, trade)}
												class="button-3"
											>
												<CoinIcon
													icon={trade.coinIcon}
													symbol={trade.coinSymbol}
													name={trade.coinName || trade.coinSymbol}
													size={5}
													class="live-coin-icon"
												/>
												<span class="copy-11">
													{formatQuantity(trade.amount)} *{trade.coinSymbol}
												</span>
											</button>
											<span class="fine-print-6">
												{trade.type === 'BUY'
													? m.bought_by()
													: trade.type === 'BURN'
														? m.burned_by()
														: m.sold_by()}
											</span>
										{/if}

										<HoverCard.Root>
											<HoverCard.Trigger
												class="live-hover-card-trigger"
												href="/user/{trade.username}"
											>
												<div class="inline-box-4">
													<Avatar.Root class="live-avatar">
														<Avatar.Image
															src={getPublicUrl(trade.userImage ?? null)}
															alt={trade.username}
														/>
														<Avatar.Fallback class="copy-3"
															>{trade.username.charAt(0).toUpperCase()}</Avatar.Fallback
														>
													</Avatar.Root>
													<span class="ellipsis-5"
														>@{trade.username}</span
													>
												</div>
											</HoverCard.Trigger>
											<HoverCard.Content class="hover-card-content" side="top" sideOffset={3}>
												<UserProfilePreview userId={parseInt(trade.userId)} />
											</HoverCard.Content>
										</HoverCard.Root>
									</div>
								</div>
							</div>

							<div class="bar-8">
								<div class="inline-box-11">
									{#if trade.type === 'TRANSFER_IN' || trade.type === 'TRANSFER_OUT'}
										<span class="tone-info">
											{trade.type === 'TRANSFER_IN' ? m.received() : m.sent_2()}
										</span>
										{#if trade.coinSymbol === 'gems'}
											<span>{m.amount_gems({ amount: trade.amount })}</span>
										{:else}
											<span>{formatValue(trade.totalValue)}</span>
										{/if}
									{:else if trade.type === 'BUY'}
										<span class="tone-up">{m.buy_2()}</span>
										<span>{formatValue(trade.totalValue)}</span>
									{:else if trade.type === 'SELL'}
										<span class="tone-down">{m.sell_2()}</span>
										<span>{formatValue(trade.totalValue)}</span>
									{:else}
										<span class="tone-warning">{m.burn()}</span>
									{/if}
								</div>

								<div
									class="inline-box-12"
								>
									<span class="copy-12"
										>{formatRelativeTime(new Date(trade.timestamp))}</span
									>
								</div>
							</div>
						</div>
					{/each}
				{/if}
			</div>
		</CardContent>
	</Card>
</div>

<style>
	.note-8 {
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		.note-8 {
			font-size: 1rem;
			line-height: 1.5;
		}
	}

	:global(.live-card-title) {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	@media (width >= 40rem) {
		:global(.live-card-title) {
			flex-direction: row;
			align-items: center;
			gap: 0.5rem;
		}
	}

	:global(.live-badge) {
		width: fit-content;
	}

	@media (width >= 40rem) {
		:global(.live-badge) {
			margin-left: auto;
		}
	}

	.column-3 {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding-block: 3rem;
		text-align: center;
	}

	@media (width >= 40rem) {
		.column-3 {
			padding-block: 4rem;
		}
	}

	.title-3 {
		margin-bottom: 0.5rem;
		font-size: 1rem;
		line-height: 1.5;
		font-weight: 700;
	}

	@media (width >= 40rem) {
		.title-3 {
			font-size: 1.125rem;
			line-height: 1.5556;
		}
	}

	.bar-7 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		column-gap: 0.75rem;
		row-gap: 0.25rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding-block: 0.625rem;
	}

	@media (hover: hover) {
		.bar-7:hover {
			background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		}
	}

	@media (pointer: coarse) {
		.bar-7:active {
			background-color: color-mix(in oklab, var(--muted) 60%, transparent);
		}
	}

	.inline-box-9 {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 0.75rem;
	}

	@media (width >= 40rem) {
		.inline-box-9 {
			flex: 1;
			gap: 1rem;
		}
	}

	.inline-box-10 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem;
	}

	@media (width >= 40rem) {
		.inline-box-10 {
			gap: 0.5rem;
		}
	}

	.copy-11 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 40rem) {
		.copy-11 {
			font-size: 1rem;
			line-height: 1.5;
		}
	}

	.fine-print-6 {
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		.fine-print-6 {
			font-size: 0.875rem;
			line-height: 1.4286;
		}
	}

	.button-3 {
		display: flex;
		cursor: pointer;
		align-items: center;
		gap: 0.375rem;
		transition-property: opacity;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.button-3:hover {
			text-decoration-line: underline;
			opacity: 80%;
		}
	}

	@media (width >= 40rem) {
		:global(.live-coin-icon) {
			width: 1.5rem;
			height: 1.5rem;
		}
	}

	:global(.live-hover-card-trigger) {
		cursor: pointer;
		font-weight: 500;
		text-underline-offset: 4px;
	}

	@media (hover: hover) {
		:global(.live-hover-card-trigger:hover) {
			text-decoration-line: underline;
		}
	}

	:global(.live-avatar) {
		height: 1rem;
		width: 1rem;
	}

	@media (width >= 40rem) {
		:global(.live-avatar) {
			height: 1.25rem;
			width: 1.25rem;
		}
	}

	.ellipsis-5 {
		max-width: 120px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	@media (width >= 40rem) {
		.ellipsis-5 {
			max-width: 200px;
			font-size: 0.875rem;
			line-height: 1.4286;
		}
	}

	.bar-8 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	@media (width >= 40rem) {
		.bar-8 {
			flex-shrink: 0;
		}
	}

	.inline-box-11 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 40rem) {
		.inline-box-11 {
			font-size: 0.875rem;
			line-height: 1.4286;
		}
	}

	.tone-info {
		color: var(--info);
	}

	.inline-box-12 {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		.inline-box-12 {
			gap: 0.25rem;
			font-size: 0.875rem;
			line-height: 1.4286;
		}
	}

	.copy-12 {
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
</style>
