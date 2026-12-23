<script lang="ts">
	import { onSurface } from '$lib/utils/keyboard';
	import PullToRefresh from '$lib/components/self/PullToRefresh.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Popover from '$lib/components/ui/popover';
	import * as Pagination from '$lib/components/ui/pagination';
	import * as Select from '$lib/components/ui/select';
	import { Input } from '$lib/components/ui/input';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import { Label } from '$lib/components/ui/label';
	import CoinIcon from '$lib/components/self/CoinIcon.svelte';
	import Kbd from '$lib/components/self/Kbd.svelte';
	import MarketSkeleton from '$lib/components/self/skeletons/MarketSkeleton.svelte';
	import SEO from '$lib/components/self/SEO.svelte';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Search01Icon,
		Refresh01Icon,
		SlidersHorizontalIcon,
		ArrowLeft01Icon,
		ArrowRight01Icon,
		StarIcon
	} from '@hugeicons/core-free-icons';
	import {
		formatPrice,
		formatMarketCap,
		formatChange,
		debounce,
		formatRelativeTime
	} from '$lib/utils';
	import { USER_DATA } from '$lib/stores/user-data';
	import { WATCHED_SYMBOLS, loadWatchedSymbols, toggleWatched } from '$lib/stores/watchlist';
	import { MediaQuery } from 'svelte/reactivity';
	import type { CoinData, FilterOption, MarketResponse } from '$lib/types/market';
	import { m } from '$lib/paraglide/messages';
	import TradeModal from '$lib/components/self/TradeModal.svelte';
	import { longPress } from '$lib/utils/long-press';
	import { haptic } from '$lib/stores/haptics';
	let { data } = $props();

	let coins = $state<CoinData[]>([]);
	let totalCount = $state(0);
	let loading = $state(true);
	let searchQuery = $state(data.filters.searchQuery);
	let sortBy = $state(data.filters.sortBy);
	let sortOrder = $state(data.filters.sortOrder);
	let priceFilter = $state(data.filters.priceFilter);
	let changeFilter = $state(data.filters.changeFilter);
	let showFilterPopover = $state(false);
	let currentPage = $state(data.filters.page);

	const isDesktop = new MediaQuery('(min-width: 768px)');
	let perPage = $derived(isDesktop.current ? 12 : 9);
	let siblingCount = $derived(isDesktop.current ? 1 : 0);
	const priceFilterOptions: FilterOption[] = [
		{ value: 'all', label: m.all_prices() },
		{ value: 'under1', label: m.under_1() },
		{ value: '1to10', label: m.n_1_10() },
		{ value: '10to100', label: m.n_10_100() },
		{ value: 'over100', label: m.over_100() }
	];

	const changeFilterOptions: FilterOption[] = [
		{ value: 'all', label: m.all_changes() },
		{ value: 'gainers', label: m.gainers_only() },
		{ value: 'losers', label: m.losers_only() },
		{ value: 'hot', label: m.hot_10() },
		{ value: 'wild', label: m.wild_50() }
	];

	const sortOrderOptions: FilterOption[] = [
		{ value: 'desc', label: m.high_to_low() },
		{ value: 'asc', label: m.low_to_high() }
	];

	let searchInput = $state<HTMLInputElement | null>(null);
	let gridElement = $state<HTMLDivElement>();
	let selectedIndex = $state(-1);

	$effect(() => {
		coins;
		selectedIndex = -1;
	});

	function gridColumns(): number {
		const cards = gridElement?.children;
		if (!cards || cards.length === 0) return 1;
		const top = (cards[0] as HTMLElement).offsetTop;
		let columns = 0;
		for (const card of cards) {
			if ((card as HTMLElement).offsetTop !== top) break;
			columns++;
		}
		return Math.max(1, columns);
	}

	function moveSelection(delta: number) {
		if (coins.length === 0) return;
		const next = selectedIndex < 0 ? 0 : selectedIndex + delta;
		if (next < 0 || next >= coins.length) return;
		selectedIndex = next;
		(gridElement?.children[next] as HTMLElement | undefined)?.scrollIntoView({ block: 'nearest' });
	}

	function handleMarketKeydown(event: KeyboardEvent) {
		if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;

		const target = event.target as HTMLElement | null;
		const inSearch = target === searchInput;
		const typingElsewhere =
			!inSearch &&
			!!target?.closest('input, textarea, select, button, [contenteditable="true"], [role="dialog"], [role="listbox"], [role="menu"]');
		if (typingElsewhere || showFilterPopover) return;

		if (event.key === '/' && !inSearch) {
			event.preventDefault();
			searchInput?.focus();
			searchInput?.select();
			return;
		}

		if (event.key === 'Escape' && inSearch) {
			searchInput?.blur();
			return;
		}

		if (loading) return;

		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			const step = selectedIndex < 0 ? 0 : gridColumns();
			moveSelection(event.key === 'ArrowDown' ? step : -step);
		} else if ((event.key === 'ArrowRight' || event.key === 'ArrowLeft') && !inSearch) {
			event.preventDefault();
			moveSelection(event.key === 'ArrowRight' ? 1 : -1);
		} else if (event.key === 'Enter' && selectedIndex >= 0 && coins[selectedIndex]) {
			event.preventDefault();
			goto(`/coin/${coins[selectedIndex].symbol}`);
		}
	}

	const debouncedSearch = debounce(performSearch, 300);
	let previousSearchQueryForEffect = $state(data.filters.searchQuery);

	$effect(() => {
		searchQuery = data.filters.searchQuery;
		sortBy = data.filters.sortBy;
		sortOrder = data.filters.sortOrder;
		priceFilter = data.filters.priceFilter;
		changeFilter = data.filters.changeFilter;
		currentPage = data.filters.page;
		previousSearchQueryForEffect = data.filters.searchQuery;
	});

	onMount(() => {
		fetchMarketData();
		if ($USER_DATA) loadWatchedSymbols();
	});

	function updateURL() {
		const url = new URL($page.url);

		if (searchQuery) {
			url.searchParams.set('search', searchQuery);
		} else {
			url.searchParams.delete('search');
		}

		if (sortBy !== 'currentPrice') {
			url.searchParams.set('sortBy', sortBy);
		} else {
			url.searchParams.delete('sortBy');
		}

		if (sortOrder !== 'desc') {
			url.searchParams.set('sortOrder', sortOrder);
		} else {
			url.searchParams.delete('sortOrder');
		}

		if (priceFilter !== 'all') {
			url.searchParams.set('priceFilter', priceFilter);
		} else {
			url.searchParams.delete('priceFilter');
		}

		if (changeFilter !== 'all') {
			url.searchParams.set('changeFilter', changeFilter);
		} else {
			url.searchParams.delete('changeFilter');
		}

		if (currentPage !== 1) {
			url.searchParams.set('page', currentPage.toString());
		} else {
			url.searchParams.delete('page');
		}

		goto(url.toString(), { noScroll: true, replaceState: true });
	}
	let quickTradeCoin = $state<any>(null);
	let quickTradeHolding = $state(0);
	let quickTradeOpen = $state(false);
	let quickTradeType = $state<'BUY' | 'SELL'>('BUY');

	async function openQuickTrade(symbol: string) {
		if (!$USER_DATA) return;
		haptic.trigger('medium');
		try {
			const [coinResponse, holdingResponse] = await Promise.all([
				fetch(`/api/coin/${encodeURIComponent(symbol)}`),
				fetch(`/api/portfolio/holding/${encodeURIComponent(symbol)}`)
			]);
			if (!coinResponse.ok) throw new Error(m.failed_to_load_coin());
			const { coin: details } = await coinResponse.json();
			const holding = holdingResponse.ok ? await holdingResponse.json() : null;
			quickTradeCoin = details;
			quickTradeHolding = holding?.quantity ?? 0;
			quickTradeType = 'BUY';
			quickTradeOpen = true;
		} catch (e) {
			console.error('Quick trade failed to open:', e);
			toast.error(m.couldnt_open_trading_for_symbol({ symbol }));
		}
	}

	let marketRequest: AbortController | null = null;

	async function fetchMarketData() {
		// Cancel the request in flight so a slow, older response can never land on
		// top of the results for what is typed now.
		marketRequest?.abort();
		const controller = new AbortController();
		marketRequest = controller;

		loading = true;
		try {
			const params = new URLSearchParams({
				search: searchQuery,
				sortBy,
				sortOrder,
				priceFilter,
				changeFilter,
				page: currentPage.toString(),
				limit: perPage.toString()
			});

			const response = await fetch(`/api/market?${params}`, { signal: controller.signal });
			if (response.ok) {
				const result: MarketResponse = await response.json();
				if (controller.signal.aborted) return;
				coins = result.coins;
				totalCount = result.total;
			} else {
				toast.error(m.failed_to_load_market_data());
			}
		} catch (e) {
			if (controller.signal.aborted) return;
			console.error('Failed to fetch market data:', e);
			toast.error(m.failed_to_load_market_data());
		} finally {
			if (marketRequest === controller) loading = false;
		}
	}

	function performSearch() {
		currentPage = 1;
		fetchMarketData();
	}

	function updateSearchUrl() {
		updateURL();
	}

	function handleSearchKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter' && selectedIndex < 0) {
			updateSearchUrl();
		}
	}

	$effect(() => {
		if (searchQuery !== previousSearchQueryForEffect) {
			debouncedSearch();
			previousSearchQueryForEffect = searchQuery;
		}
	});

	function handleSortChange(newSortBy: string) {
		if (sortBy === newSortBy) {
			sortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
		} else {
			sortBy = newSortBy;
			sortOrder = 'desc';
		}
		currentPage = 1;
		updateURL();
		fetchMarketData();
	}

	function handleSortOrderChange() {
		currentPage = 1;
		updateURL();
		fetchMarketData();
	}

	function handlePriceFilterChange() {
		currentPage = 1;
		updateURL();
		fetchMarketData();
	}

	function handleChangeFilterChange() {
		currentPage = 1;
		updateURL();
		fetchMarketData();
	}

	function resetFilters() {
		searchQuery = '';
		sortBy = 'currentPrice';
		sortOrder = 'desc';
		priceFilter = 'all';
		changeFilter = 'all';
		currentPage = 1;

		goto('/market', { noScroll: true, replaceState: true });
		fetchMarketData();
		showFilterPopover = false;
	}

	function applyFilters() {
		currentPage = 1;
		updateURL();
		fetchMarketData();
		showFilterPopover = false;
	}

	let hasActiveFilters = $derived(
		searchQuery !== '' ||
			priceFilter !== 'all' ||
			changeFilter !== 'all' ||
			sortBy !== 'currentPrice' ||
			sortOrder !== 'desc'
	);

	let totalPages = $derived(Math.ceil(totalCount / perPage));
	let startIndex = $derived((currentPage - 1) * perPage + 1);
	let endIndex = $derived(Math.min(currentPage * perPage, totalCount));

	function handlePageChange(page: number) {
		currentPage = page;
		updateURL();
		fetchMarketData();
	}

	let currentPriceFilterLabel = $derived(
		priceFilterOptions.find((option) => option.value === priceFilter)?.label || m.all_prices_2()
	);
	let currentChangeFilterLabel = $derived(
		changeFilterOptions.find((option) => option.value === changeFilter)?.label || m.all_changes_2()
	);
	let currentSortOrderLabel = $derived(
		sortOrderOptions.find((option) => option.value === sortOrder)?.label || m.high_to_low()
	);
</script>

<SEO
	title={m.market_catplay()}
	description="Discover and trade virtual cryptocurrencies in our simulation game. Browse all available simulated coins, filter by price and performance, and more."
	keywords="virtual cryptocurrency market, crypto trading game, coin discovery simulation, market analysis game, trading practice"
/>

<svelte:window onkeydown={handleMarketKeydown} />

<PullToRefresh onRefresh={fetchMarketData} />

<div class="page">
	<header class="header">
		<div>
			<h1 class="input">{m.market()}</h1>
			<p class="note-3">
				{m.discover_coins_track_performance_and_find()}
			</p>

			<div class="inline-box-9">
				<div class="part-6">
					<HugeiconsIcon
						icon={Search01Icon}
						class="icon-3"
					/>
					<Input
						bind:value={searchQuery}
						bind:ref={searchInput}
						placeholder={m.search_coins_by_name_or_symbol()}
						enterkeyhint="search"
						autocapitalize="off"
						autocorrect="off"
						spellcheck="false"
						class="market-input"
						onblur={updateSearchUrl}
						onkeydown={handleSearchKeydown}
					/>
					<Kbd
						class="market-kbd"
					>
						/
					</Kbd>
				</div>

				<Popover.Root bind:open={showFilterPopover}>
					<Popover.Trigger>
						{#snippet child({ props })}
							<Button {...props} variant="outline" size="default" class="inline-box">
							<HugeiconsIcon icon={SlidersHorizontalIcon} class="" />
							{m.filters()}
							{#if hasActiveFilters}
								<Badge variant="secondary" class="market-badge">•</Badge>
							{/if}
						</Button>
						{/snippet}
					</Popover.Trigger>
					<Popover.Content class="market-popover-content" align="end">
						<div class="card-content-2">
							<div class="stack">
								<Label class="user-name">{m.sort_by()}</Label>
								<div class="grid-box-2">
									<Button
										variant={sortBy === 'currentPrice' ? 'default' : 'outline'}
										size="sm"
										onclick={() => handleSortChange('currentPrice')}
									>
										{m.price()}
									</Button>
									<Button
										variant={sortBy === 'marketCap' ? 'default' : 'outline'}
										size="sm"
										onclick={() => handleSortChange('marketCap')}
									>
										{m.market_cap()}
									</Button>
									<Button
										variant={sortBy === 'change24h' ? 'default' : 'outline'}
										size="sm"
										onclick={() => handleSortChange('change24h')}
									>
										{m.change_24h()}
									</Button>
									<Button
										variant={sortBy === 'volume24h' ? 'default' : 'outline'}
										size="sm"
										onclick={() => handleSortChange('volume24h')}
									>
										{m.volume_24h()}
									</Button>
								</div>
							</div>

							<div class="stack">
								<Label class="user-name"
									>{m.sort_order()}</Label
								>
								<Select.Root
									type="single"
									bind:value={sortOrder}
									onValueChange={handleSortOrderChange}
								>
									<Select.Trigger class="button">
										{currentSortOrderLabel}
									</Select.Trigger>
									<Select.Content>
										<Select.Group>
											{#each sortOrderOptions as option}
												<Select.Item value={option.value} label={option.label}>
													{option.label}
												</Select.Item>
											{/each}
										</Select.Group>
									</Select.Content>
								</Select.Root>
							</div>

							<div class="stack">
								<Label class="user-name"
									>{m.price_range()}</Label
								>
								<Select.Root
									type="single"
									bind:value={priceFilter}
									onValueChange={handlePriceFilterChange}
								>
									<Select.Trigger class="button">
										{currentPriceFilterLabel}
									</Select.Trigger>
									<Select.Content>
										<Select.Group>
											{#each priceFilterOptions as option}
												<Select.Item value={option.value} label={option.label}>
													{option.label}
												</Select.Item>
											{/each}
										</Select.Group>
									</Select.Content>
								</Select.Root>
							</div>

							<div class="stack">
								<Label class="user-name"
									>{m.n_24h_change()}</Label
								>
								<Select.Root
									type="single"
									bind:value={changeFilter}
									onValueChange={handleChangeFilterChange}
								>
									<Select.Trigger class="button">
										{currentChangeFilterLabel}
									</Select.Trigger>
									<Select.Content>
										<Select.Group>
											{#each changeFilterOptions as option}
												<Select.Item value={option.value} label={option.label}>
													{option.label}
												</Select.Item>
											{/each}
										</Select.Group>
									</Select.Content>
								</Select.Root>
							</div>

							<div class="inline-box-10">
								<Button variant="outline" size="sm" onclick={resetFilters} class="part">
									{m.reset()}
								</Button>
								<Button size="sm" onclick={applyFilters} class="part">{m.apply()}</Button
								>
							</div>
						</div>
					</Popover.Content>
				</Popover.Root>

				<Button aria-label={m.refresh()} variant="outline" size="default" onclick={fetchMarketData} disabled={loading}>
					<HugeiconsIcon icon={Refresh01Icon} class="" />
				</Button>
			</div>
		</div>
	</header>

	{#if !loading && totalCount > 0}
		<div class="bar-5">
			<div class="note">
				{m.showing_startindex_endindex_of_totalcount_coins({ startIndex: startIndex.toString(), endIndex: endIndex.toString(), totalCount: totalCount.toString() })}
				{#if $USER_DATA}
					<span class="copy-11"> {m.hold_a_coin_to_trade()}</span>
				{/if}
			</div>
			{#if hasActiveFilters}
				<Button variant="link" size="sm" onclick={resetFilters} class="market-button">
					{m.clear_all_filters()}
				</Button>
			{/if}
		</div>
	{/if}

	{#if loading}
		<MarketSkeleton />
	{:else if coins.length === 0}
		<div class="center">
			<div class="part-2">
				<div class="spaced-5">{m.no_coins_found()}</div>
				<div class="note-8">
					{#if searchQuery}
						{m.no_coins_match_your_search_searchquery({ searchQuery })}
					{:else}
						{m.the_market_seems_quiet()} <a href="/coin/create" class="link"
							>{m.create_a_coin_2()}</a
						>? :)
					{/if}
				</div>
				{#if hasActiveFilters}
					<Button variant="outline" onclick={resetFilters}
						>{m.clear_all_filters()}</Button
					>
				{/if}
			</div>
		</div>
	{:else}
		<div
			class="grid-box-5"
			bind:this={gridElement}
		>
			{#each coins as coin, index}
				{@const globalIndex = (currentPage - 1) * perPage + index + 1}
				<Card.Root
					class="group market-card {index ===
					selectedIndex
						? 'market-card-2'
						: ''} market-card-3"
					onclick={onSurface(() => goto(`/coin/${coin.symbol}`))}
					{@attach longPress(() => openQuickTrade(coin.symbol))}
				>
					<Card.Header>
						<div class="bar-7">
							<div class="inline-box-11">
								<CoinIcon icon={coin.icon} symbol={coin.symbol} size={8} class="avatar" />
								<div class="sized-2">
									<h3 class="title-3"><a href="/coin/{coin.symbol}">{coin.name}</a></h3>
									<p class="note-9">*{coin.symbol}</p>
								</div>
							</div>
							<div class="inline-box-12">
								<span class="fine-print-5">#{globalIndex}</span>
								{#if $USER_DATA}
									{@const watched = $WATCHED_SYMBOLS.has(coin.symbol)}
									<button
										class="market-button-2 {watched
											? ''
											: 'market-dimmed'}"
										aria-label={watched ? m.stop_watching_symbol({ symbol: coin.symbol }) : m.watch_symbol({ symbol: coin.symbol })}
										aria-pressed={watched}
										onclick={(event) => {
											event.stopPropagation();
											toggleWatched(coin.symbol);
										}}
									>
										<HugeiconsIcon
											icon={StarIcon}
											class="icon-16 {watched ? 'market-icon' : ''}"
										/>
									</button>
								{/if}
							</div>
						</div>
					</Card.Header>

					<Card.Content>
						<div class="stack-3">
							<div>
								<div class="figure-4">
									${formatPrice(coin.currentPrice)}
								</div>
								<div class="inline-box-13">
									<Badge variant={coin.change24h >= 0 ? 'success' : 'destructive'} class="copy-3">
										{formatChange(coin.change24h)}
									</Badge>
								</div>
							</div>

							<div class="market-stack">
								<div class="bar-2">
									<span class="tone-muted">{m.market_cap()}</span>
									<span class="badge">{formatMarketCap(coin.marketCap)}</span>
								</div>
								<div class="bar-2">
									<span class="tone-muted">{m.volume_24h()}</span>
									<span class="badge">{formatMarketCap(coin.volume24h)}</span>
								</div>
								<div class="bar-2">
									<span class="tone-muted">{m.created_2()}</span>
									<span class="copy-3">{formatRelativeTime(coin.createdAt)}</span>
								</div>
							</div>
						</div>
					</Card.Content>
				</Card.Root>
			{/each}
		</div>

		{#if totalPages > 1}
			<div class="inline-box-14">
				<Pagination.Root
					count={totalCount}
					{perPage}
					{siblingCount}
					page={currentPage}
					onPageChange={handlePageChange}
				>
					{#snippet children({ pages, currentPage: paginationCurrentPage })}
						<Pagination.Content>
							<Pagination.Item>
								<Pagination.PrevButton>
									<HugeiconsIcon icon={ArrowLeft01Icon} class="" />
									<span class="part-5">{m.previous()}</span>
								</Pagination.PrevButton>
							</Pagination.Item>
							{#each pages as page (page.key)}
								{#if page.type === 'ellipsis'}
									<Pagination.Item>
										<Pagination.Ellipsis />
									</Pagination.Item>
								{:else}
									<Pagination.Item>
										<Pagination.Link {page} isActive={paginationCurrentPage === page.value}>
											{page.value}
										</Pagination.Link>
									</Pagination.Item>
								{/if}
							{/each}
							<Pagination.Item>
								<Pagination.NextButton>
									<span class="part-5">{m.next()}</span>
									<HugeiconsIcon icon={ArrowRight01Icon} class="" />
								</Pagination.NextButton>
							</Pagination.Item>
						</Pagination.Content>
					{/snippet}
				</Pagination.Root>
			</div>
		{/if}
	{/if}
</div>

{#if quickTradeCoin}
	<TradeModal
		bind:open={quickTradeOpen}
		bind:type={quickTradeType}
		switchable
		coin={quickTradeCoin}
		userHolding={quickTradeHolding}
		onSuccess={fetchMarketData}
	/>
{/if}

<style>
	.inline-box-9 {
		display: flex;
		max-width: 42rem;
		align-items: center;
		gap: 0.5rem;
	}

	:global(.market-input) {
		padding-right: 2.5rem;
		padding-left: 2.5rem;
	}

	:global(.market-kbd) {
		pointer-events: none;
		position: absolute;
		top: 50%;
		right: 0.75rem;
		display: none;
		translate: 0 -50%;
		color: var(--muted-foreground);
	}

	@media (width >= 64rem) {
		:global(.market-kbd) {
			display: inline-flex;
		}
	}

	:global(.market-badge) {
		height: 1.25rem;
		width: 1.25rem;
		border-radius: 9999px;
		padding: 0;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	:global(.market-popover-content) {
		width: 20rem;
		padding: 1rem;
	}

	.inline-box-10 {
		display: flex;
		gap: 0.5rem;
		padding-top: 0.5rem;
	}

	@media (hover:hover) {
		.copy-11 {
			display: none;
		}
	}

	:global(.market-button) {
		height: auto;
		padding: 0;
	}

	.spaced-5 {
		margin-bottom: 1rem;
		font-size: 1.25rem;
		line-height: 1.4;
	}

	.note-8 {
		margin-bottom: 1rem;
		color: var(--muted-foreground);
	}

	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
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

	@media (width >= 80rem) {
		.grid-box-5 {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}

	:global(.market-card) {
		cursor: pointer;
		gap: 0.25rem;
		transition-property: all;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 200ms;
	}

	@media (hover: hover) {
		:global(.market-card:hover) {
			box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
		}
	}

	@media (pointer: coarse) {
		:global(.market-card:active) {
			scale: 0.98;
			background-color: color-mix(in oklab, var(--muted) 40%, transparent);
		}
	}

	:global(.market-card-3) {
		-webkit-touch-callout: none;
	}

	@media (pointer: coarse) {
		:global(.market-card-3) {
			-webkit-user-select: none;
			user-select: none;
		}
	}

	.bar-7 {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.inline-box-11 {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 0.75rem;
	}

	.title-3 {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 1.125rem;
		line-height: 1.25;
		font-weight: 700;
	}

	.note-9 {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.inline-box-12 {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.25rem;
		text-align: right;
	}

	:global(.market-button-2) {
		margin-block: -0.25rem;
		margin-right: -0.5rem;
		cursor: pointer;
		border-radius: var(--radius-md);
		padding: 0.375rem;
		transition-property: opacity;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		:global(.market-button-2:hover) {
			background-color: var(--muted);
		}
	}

	.figure-4 {
		font-size: 1.5rem;
		line-height: 1.3333;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	.inline-box-13 {
		margin-top: 0.25rem;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	:global(.market-stack) {
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(:where(.market-stack > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	.inline-box-14 {
		margin-top: 2rem;
		display: flex;
		justify-content: center;
	}

	:global(.market-card-2) {
		box-shadow: 0 0 0 2px var(--primary);
	}

	:global(.market-dimmed) {
		opacity: 40%;
	}

	@media (hover: hover) {
		:global(.market-dimmed:is(:where(.group):hover *)) {
			opacity: 100%;
		}
	}

	:global(.market-dimmed:focus-visible) {
		opacity: 100%;
	}

	:global(.market-icon) {
		fill: var(--warning);
		color: var(--warning);
	}
</style>
