<script lang="ts">
	import { promoSentence } from '$lib/utils/promo';
	import { onSurface } from '$lib/utils/keyboard';
	import { getTimeBasedGreeting, formatPrice, formatMarketCap, formatChange, formatValue } from '$lib/utils';
	import { USER_DATA } from '$lib/stores/user-data';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';
	import CoinIcon from '$lib/components/self/CoinIcon.svelte';
	import HomeSkeleton from '$lib/components/self/skeletons/HomeSkeleton.svelte';
	import HomeSeasonSkeleton from '$lib/components/self/skeletons/HomeSeasonSkeleton.svelte';
	import SeasonCard from '$lib/components/self/SeasonCard.svelte';
	import SEO from '$lib/components/self/SEO.svelte';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { m } from '$lib/paraglide/messages';
	import Sparkline from '$lib/components/self/Sparkline.svelte';
	import FollowingCard from '$lib/components/self/FollowingCard.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Table from '$lib/components/ui/table';
	import { PORTFOLIO_SUMMARY } from '$lib/stores/portfolio-data';
	import { GEMS_BALANCE } from '$lib/stores/gems';
	import { liveTradesStore, isLoadingTrades } from '$lib/stores/websocket';

	let shouldSignIn = $state(false);
	let coins = $state<any[]>([]);
	let loading = $state(true);
	let seasonData = $state<any>(null);
	let seasonLoading = $state(true);
	let watchlist = $state<any[]>([]);
	let following = $state<any[]>([]);
	let followingTrades = $state<any[]>([]);
	let followingTradesLoading = $state(true);

	onMount(() => {
		const controller = new AbortController();
		const options = { signal: controller.signal };

		fetch('/api/coins/top', options)
			.then(async (response) => {
				if (!response.ok) throw new Error(m.failed_to_load_coins());
				const result = await response.json();
				if (!controller.signal.aborted) coins = result.coins;
			})
			.catch((error) => {
				if (controller.signal.aborted) return;
				console.error('Failed to fetch coins:', error);
				toast.error(m.failed_to_load_coins());
			})
			.finally(() => {
				if (!controller.signal.aborted) loading = false;
			});

		fetch('/api/season', options)
			.then(async (response) => {
				const result = response.ok ? await response.json() : null;
				if (!controller.signal.aborted) seasonData = result;
			})
			.catch((error) => {
				if (!controller.signal.aborted) console.error('Failed to fetch season:', error);
			})
			.finally(() => {
				if (!controller.signal.aborted) seasonLoading = false;
			});

		if ($USER_DATA) {
			fetch('/api/watchlist', options)
				.then(async (response) => {
					const result = response.ok ? await response.json() : null;
					if (result && !controller.signal.aborted) watchlist = result.coins;
				})
				.catch(() => {});

			fetch('/api/following', options)
				.then(async (response) => {
					const result = response.ok ? await response.json() : null;
					if (result && !controller.signal.aborted) following = result.players;
				})
				.catch(() => {});

			fetch('/api/following/trades?limit=4', options)
				.then(async (response) => {
					const result = response.ok ? await response.json() : null;
					if (result && !controller.signal.aborted) followingTrades = result.trades;
				})
				.catch(() => {})
				.finally(() => {
					if (!controller.signal.aborted) followingTradesLoading = false;
				});
		}

		return () => controller.abort();
	});

	const MOVER_ROWS = 5;
	const TABLE_PREVIEW_ROWS = 10;

	let showAllCoins = $state(false);
	let tableCoins = $derived(showAllCoins ? coins : coins.slice(0, TABLE_PREVIEW_ROWS));

	let movers = $derived([
		{
			id: 'gainers',
			title: m.top_gainers(),
			empty: m.nothing_is_up_today(),
			coins: coins
				.filter((c) => c.change24h > 0)
				.sort((a, b) => b.change24h - a.change24h)
				.slice(0, MOVER_ROWS)
		},
		{
			id: 'losers',
			title: m.top_losers(),
			empty: m.nothing_is_down_today(),
			coins: coins
				.filter((c) => c.change24h < 0)
				.sort((a, b) => a.change24h - b.change24h)
				.slice(0, MOVER_ROWS)
		},
		{
			id: 'volume',
			title: m.most_traded(),
			empty: m.no_trades_in_the_last_24h(),
			coins: coins
				.filter((c) => c.volume24h > 0)
				.sort((a, b) => b.volume24h - a.volume24h)
				.slice(0, MOVER_ROWS)
		}
	]);

	let greeting = $derived.by(() => {
		const name = $USER_DATA?.name ?? '';
		switch (getTimeBasedGreeting()) {
			case 'good_morning':
				return m.good_morning_name({ name: name });
			case 'good_afternoon':
				return m.good_afternoon_name({ name: name });
			case 'good_evening':
				return m.good_evening_name({ name: name });
			default:
				return m.good_night_name({ name: name });
		}
	});
</script>

<SEO
	title="Catplay"
	description="A realistic crypto trading simulator that lets you experience the risks and mechanics of decentralized exchanges without real financial consequences. Create coins, trade with liquidity pools, and learn about 'rug pulls' in a safe environment."
	keywords="crypto simulation game, trading practice game, rug pull simulation, virtual cryptocurrency game"
/>

<SignInConfirmDialog bind:open={shouldSignIn} />

{#snippet change(value: number)}
	<span class="copy-7 {value >= 0 ? 'home-tone-up' : 'home-tone-down'}">
		{formatChange(value)}
	</span>
{/snippet}

<div class="page">
	{#if $USER_DATA}
		<header class="header-2">
			<h1>
				{greeting}
			</h1>
			<div
				class="inline-box-9"
			>
				{#if $PORTFOLIO_SUMMARY}
					<a href="/portfolio" class="link-2">
						<span class="figure-4">
							{formatValue($PORTFOLIO_SUMMARY.totalValue)}
						</span>
						<span class="title">{m.total_value_2()}</span>
					</a>
					<p class="link-2">
						<span class="copy-11">
							{formatValue($PORTFOLIO_SUMMARY.totalCoinValue)}
						</span>
						<span class="title">{m.in_coins()}</span>
					</p>
					{#if $GEMS_BALANCE !== null}
						<a href="/shop" class="link-2">
							<span class="copy-11">{$GEMS_BALANCE.toLocaleString()}</span>
							<span class="title">{m.gems_2()}</span>
						</a>
					{/if}
				{:else}
					<div class="sized-3"></div>
				{/if}
			</div>
		</header>
	{:else}
		<header class="header-3">
			<h1 class="title-3">{m.trade_made_up_coins_against_real()}</h1>
			<p class="copy-12">
				{m.launch_a_coin_ride_it_up()}
			</p>
			<Button
				size="lg"
				onclick={() => (shouldSignIn = true)}
			>
				{m.start_with_100()}
			</Button>
		</header>
	{/if}

	{#if watchlist.length > 0}
		<section class="panel section" aria-label={m.watchlist()}>
			<div class="scrollbar-none inline-box-10">
				<h2 class="title-4">{m.watchlist()}</h2>
				{#each watchlist as coin (coin.symbol)}
					<a href="/coin/{coin.symbol}" class="link-3">
						<span class="copy-2">*{coin.symbol}</span>
						<span class="note-8">${formatPrice(coin.price)}</span>
						{@render change(coin.change24h)}
					</a>
				{/each}
			</div>
		</section>
	{/if}

	{#if loading}
		<HomeSkeleton />
	{:else if coins.length === 0}
		<h2 class="title-5">{m.no_coins_yet()}</h2>
		<p class="note-9">{m.the_market_is_empty_the_first()}</p>
		<Button href="/coin/create">{m.create_a_coin()}</Button>
	{:else}
		<div class="grid-box-5">
			<div class="home-stack">
				<section class="panel">
					<div class="bar-7">
						<h2 class="title-5">{m.market_overview()}</h2>
						<a href="/market" class="link-4">{m.all_coins()}</a>
					</div>
					<Table.Root>
						<Table.Header>
							<Table.Row>
								<Table.Head>{m.name()}</Table.Head>
								<Table.Head class="home-table-head"><span class="sr-only">{m.last_24_hours()}</span></Table.Head>
								<Table.Head class="part-4">{m.price()}</Table.Head>
								<Table.Head class="part-4">24h</Table.Head>
								<Table.Head class="home-table-head-2">{m.market_cap()}</Table.Head>
								<Table.Head class="home-table-head-3">{m.volume_24h()}</Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each tableCoins as coin (coin.symbol)}
								<Table.Row class="home-table-row" onclick={onSurface(() => goto(`/coin/${coin.symbol}`))}>
									<Table.Cell>
										<a href="/coin/{coin.symbol}" class="link-5">
											<CoinIcon icon={coin.icon} symbol={coin.symbol} name={coin.name} size={6} class="avatar" />
											<span class="ellipsis-5">{coin.name}</span>
											<span class="note-10">*{coin.symbol}</span>
										</a>
									</Table.Cell>
									<Table.Cell class="home-table-cell">
										{#if coin.sparkline}
											<Sparkline points={coin.sparkline} positive={coin.change24h >= 0} class="home-sparkline" />
										{/if}
									</Table.Cell>
									<Table.Cell class="part-4">${formatPrice(coin.price)}</Table.Cell>
									<Table.Cell class="part-4">{@render change(coin.change24h)}</Table.Cell>
									<Table.Cell class="home-table-head-2">{formatMarketCap(coin.marketCap)}</Table.Cell>
									<Table.Cell class="home-table-head-3">{formatMarketCap(coin.volume24h)}</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
					{#if coins.length > TABLE_PREVIEW_ROWS}
						<Button variant="link" class="home-button" onclick={() => (showAllCoins = !showAllCoins)}>
							{showAllCoins ? m.show_fewer() : m.show_all_count({ count: coins.length })}
						</Button>
					{/if}
				</section>

				<div class="grid-box-6">
					{#each movers as group (group.id)}
						<section class="panel">
							<h2 class="title-6">{group.title}</h2>
							{#each group.coins as coin (coin.symbol)}
								<a
									href="/coin/{coin.symbol}"
									class="link-6"
								>
									<CoinIcon icon={coin.icon} symbol={coin.symbol} name={coin.name} size={5} class="avatar" />
									<span class="ellipsis-6">*{coin.symbol}</span>
									{#if group.id === 'volume'}
										<span class="copy-7">{formatMarketCap(coin.volume24h)}</span>
									{:else}
										{@render change(coin.change24h)}
									{/if}
								</a>
							{:else}
								<p class="note-11">{group.empty}</p>
							{/each}
						</section>
					{/each}
				</div>
			</div>

			<aside class="card-content-3">
				{#if seasonLoading}
					<HomeSeasonSkeleton />
				{:else if seasonData?.season}
					<SeasonCard data={seasonData} fill={false} />
				{/if}
				<section class="panel">
					<div class="bar-8">
						<h2>{m.live_trades()}</h2>
						<a href="/live" class="link-4">{m.all()}</a>
					</div>
					{#each $liveTradesStore.slice(0, 6) as trade, index (`${trade.timestamp}-${trade.username}-${index}`)}
						{@const transfer = trade.type === 'TRANSFER_IN' || trade.type === 'TRANSFER_OUT'}
						<a
							href={transfer ? `/user/${trade.username}` : `/coin/${trade.coinSymbol.toLowerCase()}`}
							class="link-7"
						>
							{#if trade.viaPromo}
								<span class="home-tone-muted">{promoSentence(trade.username, trade.promoCreator, trade.totalValue, trade.amount, trade.coinSymbol)}</span>
							{:else}
							<span class="ellipsis-7">
								@{trade.username}
								<span
									class={transfer
										? 'home-tone-muted'
										: trade.type === 'BUY'
											? 'home-tone-up'
											: 'home-tone-down'}
								>
									{transfer ? m.transferred() : trade.type === 'BUY' ? m.bought_2() : m.sold_2()}
								</span>
								{trade.coinSymbol === 'gems' ? m.gems_3() : `*${trade.coinSymbol}`}
							</span>
							<span class="copy-7">
								{trade.coinSymbol === 'gems' ? trade.totalValue : formatValue(trade.totalValue)}
							</span>
							{/if}
						</a>
					{:else}
						<p class="note-11">
							{$isLoadingTrades ? m.loading_trades() : m.no_big_trades_yet_2()}
						</p>
					{/each}
				</section>
				{#if following.length > 0}
					<FollowingCard players={following} trades={followingTrades} loading={followingTradesLoading} />
				{/if}
			</aside>
		</div>
	{/if}
</div>

<style>
	.header-2 {
		margin-bottom: 2rem;
		display: grid;
		gap: 1rem;
	}

	@media (width >= 64rem) {
		.header-2 {
			grid-template-columns: minmax(0,1fr) auto;
			align-items: flex-end;
		}
	}

	.inline-box-9 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: 2rem;
		row-gap: 0.75rem;
		border-radius: var(--radius-2xl);
		background-color: var(--highlight);
		padding-inline: 1.25rem;
		padding-block: 0.875rem;
		color: var(--highlight-foreground);
	}

	.link-2 {
		line-height: 1.25;
	}

	.figure-4 {
		display: block;
		font-size: 1.5rem;
		line-height: 1.3333;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	.copy-11 {
		display: block;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	.sized-3 {
		height: 2.75rem;
		width: 12rem;
	}

	.header-3 {
		margin-bottom: 2rem;
		border-radius: var(--radius-2xl);
		background-color: var(--highlight);
		padding-inline: 1.25rem;
		padding-block: 2rem;
		color: var(--highlight-foreground);
	}

	@media (width >= 40rem) {
		.header-3 {
			padding-inline: 2rem;
			padding-block: 3rem;
		}
	}

	.title-3 {
		max-width: 36rem;
	}

	.copy-12 {
		margin-top: 0.75rem;
		margin-bottom: 1.25rem;
		max-width: 32rem;
	}

	.section {
		margin-bottom: 1.5rem;
		padding-block: 0.625rem !important;
	}

	.inline-box-10 {
		display: flex;
		gap: 1.5rem;
		overflow-x: auto;
	}

	.title-4 {
		flex-shrink: 0;
		padding-block: 0.25rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.link-3 {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.5rem;
		padding-block: 0.25rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	@media (hover: hover) {
		.link-3:hover {
			text-decoration-line: underline;
		}
	}

	.note-8 {
		color: var(--muted-foreground);
		font-variant-numeric: tabular-nums;
	}

	.title-5 {
		font-size: 1.125rem;
		line-height: 1.5556;
	}

	.note-9 {
		margin-top: 0.25rem;
		margin-bottom: 1rem;
		color: var(--muted-foreground);
	}

	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 1.5rem;
	}

	@media (width >= 64rem) {
		.grid-box-5 {
			grid-template-columns: minmax(0,1fr) 19rem;
		}
	}

	:global(.home-stack) {
		min-width: 0;
	}

	:global(:where(.home-stack > :not(:last-child))) {
		margin-bottom: 1.5rem;
	}

	.bar-7 {
		margin-bottom: 0.25rem;
		display: flex;
		align-items: baseline;
		justify-content: space-between;
	}

	.link-4 {
		font-size: 0.875rem;
		line-height: 1.4286;
		text-decoration-line: underline;
		text-underline-offset: 4px;
	}

	:global(.home-table-head) {
		display: none;
		width: 7rem;
	}

	@media (width >= 80rem) {
		:global(.home-table-head) {
			display: table-cell;
		}
	}

	:global(.home-table-head-2) {
		display: none;
		text-align: right;
	}

	@media (width >= 40rem) {
		@media (width < 64rem) {
			:global(.home-table-head-2) {
				display: table-cell;
			}
		}
	}

	@media (width >= 96rem) {
		:global(.home-table-head-2) {
			display: table-cell;
		}
	}

	:global(.home-table-head-3) {
		display: none;
		text-align: right;
	}

	@media (width >= 48rem) {
		@media (width < 64rem) {
			:global(.home-table-head-3) {
				display: table-cell;
			}
		}
	}

	@media (width >= 96rem) {
		:global(.home-table-head-3) {
			display: table-cell;
		}
	}

	:global(.home-table-row) {
		cursor: pointer;
	}

	.link-5 {
		display: flex;
		align-items: center;
		gap: 0.625rem;
	}

	.ellipsis-5 {
		max-width: 9rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-weight: 500;
	}

	@media (width >= 40rem) {
		.ellipsis-5 {
			max-width: 14rem;
		}
	}

	.note-10 {
		color: var(--muted-foreground);
	}

	@media (width < 40rem) {
		.note-10 {
			display: none;
		}
	}

	:global(.home-table-cell) {
		display: none;
	}

	@media (width >= 80rem) {
		:global(.home-table-cell) {
			display: table-cell;
		}
	}

	:global(.home-sparkline) {
		height: 1.5rem;
		width: 6rem;
	}

	:global(.home-button) {
		margin-top: 0.25rem;
		padding-inline: 0;
	}

	.grid-box-6 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 1.5rem;
	}

	@media (width >= 48rem) {
		.grid-box-6 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.title-6 {
		margin-bottom: 0.25rem;
	}

	.link-6 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding-block: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.link-6:last-child {
		border-style: solid;
		border-width: 0px;
	}

	@media (hover: hover) {
		.link-6:hover {
			background-color: var(--muted);
		}
	}

	.ellipsis-6 {
		min-width: 0;
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-weight: 500;
	}

	.note-11 {
		padding-block: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.bar-8 {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
	}

	.link-7 {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding-block: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.link-7:last-child {
		border-style: solid;
		border-width: 0px;
	}

	@media (hover: hover) {
		.link-7:hover {
			background-color: var(--muted);
		}
	}

	.ellipsis-7 {
		min-width: 0;
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	:global(.home-tone-up) {
		color: var(--success);
	}

	:global(.home-tone-down) {
		color: var(--destructive);
	}

	:global(.home-tone-muted) {
		color: var(--muted-foreground);
	}
</style>
