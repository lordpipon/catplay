<script lang="ts">
	import { handleChartKey } from '$lib/utils/keyboard';
	import { translateText } from '$lib/i18n';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as HoverCard from '$lib/components/ui/hover-card';
	import TradeTicket from '$lib/components/self/TradeTicket.svelte';
	import TradeModal from '$lib/components/self/TradeModal.svelte';
	import CommentSection from '$lib/components/self/CommentSection.svelte';
	import UserProfilePreview from '$lib/components/self/UserProfilePreview.svelte';
	import UserName from '$lib/components/self/UserName.svelte';
	import TopHolders from '$lib/components/self/TopHolders.svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { StarIcon } from '@hugeicons/core-free-icons';
	import { mode } from 'mode-watcher';
	import { browser } from '$app/environment';
	import { haptic } from '$lib/stores/haptics';
	import {
		createChart,
		ColorType,
		type IChartApi,
		CandlestickSeries,
		HistogramSeries
	} from 'lightweight-charts';
	import { onMount, untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import CoinIcon from '$lib/components/self/CoinIcon.svelte';
	import { USER_DATA } from '$lib/stores/user-data';
	import { fetchPortfolioSummary } from '$lib/stores/portfolio-data';
	import { getPublicUrl, getTimeframeInSeconds, timeToLocal } from '$lib/utils.js';
	import { websocketController, type PriceUpdate } from '$lib/stores/websocket';
	import SEO from '$lib/components/self/SEO.svelte';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';
	import { m } from '$lib/paraglide/messages';
	const { data } = $props();
	let coinSymbol = $derived(data.coinSymbol);
	let coin = $state(untrack(() => data.coin));
	let chartLoading = $state(false);
	let holdersRefreshKey = $state(0);
	let chartData = $state(untrack(() => data.chartData));
	let volumeData = $state(untrack(() => data.volumeData));
	let oldestTimestamp = $state<number | null>(untrack(() => data.oldestTimestamp ?? null));
	let isLoadingHistory = $state(false);
	let noMoreHistory = $state(false);
	let userHolding = $state(0);
	let userCostBasis = $state(0);
	let chartRevision = $state(0);
	let burnModalOpen = $state(false);
	let tradeOpen = $state(false);
	let ticketElement = $state<HTMLDivElement>();
	let tradeType = $state<'BUY' | 'SELL'>('BUY');

	function openTrade(side: 'BUY' | 'SELL') {
		tradeType = side;
		if (window.matchMedia('(min-width: 1024px)').matches) {
			ticketElement?.querySelector('input')?.focus();
		} else {
			tradeOpen = true;
		}
	}
	let selectedTimeframe = $state(untrack(() => data.timeframe || '1m'));
	let lastPriceUpdateTime = 0;
	let shouldSignIn = $state(false);

	let previousCoinSymbol = $state<string | null>(null);
	let watched = $state(false);
	let watchBusy = $state(false);

	let countdown = $state<number | null>(null);
	let countdownInterval = $state<NodeJS.Timeout | null>(null);

	const timeframeOptions = [
		{ value: '1m', label: m.n_1_minute() },
		{ value: '5m', label: m.n_5_minutes() },
		{ value: '15m', label: m.n_15_minutes() },
		{ value: '1h', label: m.n_1_hour() },
		{ value: '4h', label: m.n_4_hours() },
		{ value: '1d', label: m.n_1_day() }
	];

	$effect(() => {
		coin = data.coin;
		chartData = data.chartData;
		volumeData = data.volumeData;
		oldestTimestamp = data.oldestTimestamp ?? null;
		noMoreHistory = false;
		selectedTimeframe = data.timeframe || '1m';
	});

	onMount(async () => {
		await loadUserHolding();

		websocketController.setCoin(coinSymbol.toUpperCase());
		websocketController.subscribeToPriceUpdates(coinSymbol.toUpperCase(), handlePriceUpdate);

		previousCoinSymbol = coinSymbol;
	});

	$effect(() => {
		return () => {
			if (previousCoinSymbol) {
				websocketController.unsubscribeFromPriceUpdates(previousCoinSymbol.toUpperCase());
			}
		};
	});

	$effect(() => {
		userHolding = 0;
		userCostBasis = 0;
		void loadUserHolding();
	});

	$effect(() => {
		const symbol = coinSymbol;
		watched = false;
		if (!$USER_DATA?.id) return;

		const controller = new AbortController();
		fetch(`/api/watchlist/${encodeURIComponent(symbol)}`, { signal: controller.signal })
			.then((response) => (response.ok ? response.json() : null))
			.then((result) => {
				if (result && !controller.signal.aborted) watched = result.watched;
			})
			.catch(() => {});
		return () => controller.abort();
	});

	async function toggleWatch() {
		if (!$USER_DATA) {
			shouldSignIn = true;
			return;
		}
		if (watchBusy) return;

		const symbol = coinSymbol;
		const next = !watched;
		watchBusy = true;
		watched = next;
		haptic.trigger('selection');
		try {
			const response = await fetch(`/api/watchlist/${encodeURIComponent(symbol)}`, {
				method: next ? 'POST' : 'DELETE'
			});
			if (!response.ok) {
				const result = await response.json().catch(() => null);
				throw new Error(result?.message || m.failed_to_update_watchlist());
			}
			if (symbol === coinSymbol) {
				toast.success(
					translateText(next
						? m.added_symbol_to_your_watchlist({ symbol: coin.symbol })
						: m.removed_symbol_from_your_watchlist({ symbol: coin.symbol }))
				);
			}
		} catch (e) {
			if (symbol === coinSymbol) watched = !next;
			toast.error(translateText((e as Error).message));
		} finally {
			watchBusy = false;
		}
	}

	$effect(() => {
		if (coin?.isLocked && coin?.tradingUnlocksAt) {
			const unlockTime = new Date(coin.tradingUnlocksAt).getTime();

			const updateCountdown = () => {
				const now = Date.now();
				const remaining = Math.max(0, Math.ceil((unlockTime - now) / 1000));
				countdown = remaining;

				if (remaining === 0 && countdownInterval) {
					clearInterval(countdownInterval);
					countdownInterval = null;
					if (coin) {
						coin = { ...coin, isLocked: false };
					}
				}
			};

			updateCountdown();
			countdownInterval = setInterval(updateCountdown, 1000);
		} else {
			countdown = null;
			if (countdownInterval) {
				clearInterval(countdownInterval);
				countdownInterval = null;
			}
		}

		return () => {
			if (countdownInterval) {
				clearInterval(countdownInterval);
			}
		};
	});

	function formatCompactChartPrice(price: number): string {
		const abs = Math.abs(price);
		if (abs >= 1000) return formatPrice(price);
		if (abs >= 1) return price.toFixed(2);
		if (abs === 0) return '0';
		return Number(price.toPrecision(4)).toString();
	}

	async function loadCoinData({ recreateChart = false } = {}) {
		const symbol = coinSymbol;
		try {
			const response = await fetch(`/api/coin/${coinSymbol}?timeframe=${selectedTimeframe}`);

			if (!response.ok) {
				toast.error(translateText(response.status === 404 ? m.coin_not_found() : m.failed_to_load_coin_data()));
				return;
			}

			const result = await response.json();
			if (symbol !== coinSymbol) return;
			coin = result.coin;
			chartData = result.candlestickData || [];
			volumeData = result.volumeData || [];
			oldestTimestamp = result.oldestTimestamp ?? null;
			noMoreHistory = false;
			if (!recreateChart && chart && candlestickSeries && volumeSeries) {
				candlestickSeries.setData(processCandles(chartData));
				volumeSeries.setData(generateVolumeData(chartData, volumeData));
			} else {
				chartRevision += 1;
			}
		} catch (e) {
			console.error('Failed to fetch coin data:', e);
			toast.error(m.failed_to_load_coin_data());
		}
	}

	async function loadUserHolding() {
		if (!$USER_DATA) return;

		try {
			const response = await fetch('/api/portfolio/total');
			if (response.ok) {
				const result = await response.json();
				const holding = result.coinHoldings.find((h: any) => h.symbol === coinSymbol.toUpperCase());
				userHolding = holding ? holding.quantity : 0;
				userCostBasis = holding ? (holding.costBasis ?? 0) : 0;
			}
		} catch (e) {
			console.error('Failed to load user holding:', e);
		}
	}
	async function handleTradeSuccess() {
		holdersRefreshKey += 1;
		await Promise.all([loadCoinData(), loadUserHolding(), fetchPortfolioSummary()]);
	}
	async function handleBurnSuccess() {
		await Promise.all([loadCoinData(), loadUserHolding(), fetchPortfolioSummary()]);
	}
	function handlePriceUpdate(priceUpdate: PriceUpdate) {
		if (coin && priceUpdate.coinSymbol === coinSymbol.toUpperCase()) {
			// throttle updates to prevent excessive UI updates, 1s interval
			const now = Date.now();
			if (now - lastPriceUpdateTime < 1000) {
				return;
			}
			lastPriceUpdateTime = now;

			coin = {
				...coin,
				currentPrice: priceUpdate.currentPrice,
				marketCap: priceUpdate.marketCap,
				change24h: priceUpdate.change24h,
				volume24h: priceUpdate.volume24h,
				...(priceUpdate.poolCoinAmount !== undefined && {
					poolCoinAmount: priceUpdate.poolCoinAmount
				}),
				...(priceUpdate.poolBaseCurrencyAmount !== undefined && {
					poolBaseCurrencyAmount: priceUpdate.poolBaseCurrencyAmount
				})
			};

			updateChartRealtime(priceUpdate.currentPrice);
		}
	}

	function updateChartRealtime(newPrice: number) {
		if (!candlestickSeries || !chart || chartData.length === 0) return;

		const timeframeSeconds = getTimeframeInSeconds(selectedTimeframe);
		const currentTime = Math.floor(Date.now() / 1000);

		const currentCandleTime = Math.floor(currentTime / timeframeSeconds) * timeframeSeconds;
		const localCandleTime = timeToLocal(currentCandleTime);

		const lastCandle = chartData[chartData.length - 1];

		if (lastCandle && lastCandle.time === localCandleTime) {
			const updatedCandle = {
				time: localCandleTime,
				open: lastCandle.open,
				high: Math.max(lastCandle.high, newPrice),
				low: Math.min(lastCandle.low, newPrice),
				close: newPrice
			};

			candlestickSeries.update(updatedCandle);
			chartData[chartData.length - 1] = updatedCandle;
		} else if (localCandleTime > (lastCandle?.time || 0)) {
			const newCandle = {
				time: localCandleTime,
				open: newPrice,
				high: newPrice,
				low: newPrice,
				close: newPrice
			};

			candlestickSeries.update(newCandle);
			chartData.push(newCandle);
		}
	}

	async function handleTimeframeChange(timeframe: string) {
		selectedTimeframe = timeframe;
		document.cookie = `chart_timeframe=${timeframe}; path=/; max-age=31536000; samesite=lax`;
		chartLoading = true;
		try {
			await loadCoinData({ recreateChart: true });
		} finally {
			chartLoading = false;
		}
	}

	async function loadOlderChartData() {
		if (isLoadingHistory || noMoreHistory || !oldestTimestamp || !candlestickSeries || !chart)
			return;

		isLoadingHistory = true;
		try {
			const response = await fetch(
				`/api/coin/${coinSymbol}/chart-history?timeframe=${selectedTimeframe}&before=${oldestTimestamp}`
			);

			if (!response.ok) return;

			const result = await response.json();

			if (result.noMoreData || result.candlestickData.length === 0) {
				noMoreHistory = true;
				return;
			}

			const newCandlestick: any[] = result.candlestickData;
			const newVolume: any[] = result.volumeData;

			// Filter out any duplicates based on time
			const existingTimes = new Set(chartData.map((c: any) => c.time));
			const uniqueNewCandles = newCandlestick.filter((c) => !existingTimes.has(c.time));

			if (uniqueNewCandles.length === 0) {
				noMoreHistory = true;
				return;
			}

			const existingVolumeTimes = new Set(volumeData.map((v: any) => v.time));
			const uniqueNewVolume = newVolume.filter((v) => !existingVolumeTimes.has(v.time));

			// Save current scroll position before modifying data
			const currentRange = chart.timeScale().getVisibleLogicalRange();
			const addedCount = uniqueNewCandles.length;

			// Prepend older data
			chartData = [...uniqueNewCandles, ...chartData];
			volumeData = [...uniqueNewVolume, ...volumeData];
			oldestTimestamp = result.oldestTimestamp ?? oldestTimestamp;

			candlestickSeries.setData(processCandles(chartData));
			volumeSeries.setData(generateVolumeData(chartData, volumeData));

			// Restore scroll position, shifted by the number of prepended candles
			if (currentRange) {
				chart.timeScale().setVisibleLogicalRange({
					from: currentRange.from + addedCount,
					to: currentRange.to + addedCount
				});
			}
		} catch (e) {
			console.error('Failed to load older chart data:', e);
		} finally {
			isLoadingHistory = false;
		}
	}

	let chartContainer = $state<HTMLDivElement>();
	let chart: IChartApi | null = null;
	let candlestickSeries: any = null;
	let volumeSeries: any = null;
	let hasChartData = $derived(chartData.length > 0);

	function chartColors(isDark: boolean) {
		return isDark
			? { grid: '#26292c', border: '#33383a', text: '#a0a6a5' }
			: { grid: '#eceeea', border: '#dcdfda', text: '#5d6266' };
	}

	$effect(() => {
		const colors = chartColors(mode.current !== 'light');
		chartRevision;
		if (!chart) return;
		chart.applyOptions({
			layout: { textColor: colors.text, panes: { separatorColor: colors.grid } },
			grid: { vertLines: { color: colors.grid }, horzLines: { color: colors.grid } }
		});
		candlestickSeries?.priceScale().applyOptions({ borderColor: colors.border });
		volumeSeries?.priceScale().applyOptions({ borderColor: colors.border });
		chart.timeScale().applyOptions({ borderColor: colors.border });
	});

	function processCandles(candles: typeof chartData) {
		return candles.map((candle: { open: number; close: number; high: number; low: number }) => {
			if (candle.open !== candle.close) return candle;
			const variation = candle.open * 0.001;
			return {
				...candle,
				high: Math.max(candle.high, candle.open + variation),
				low: Math.min(candle.low, candle.open - variation)
			};
		});
	}

	$effect(() => {
		const container = chartContainer;
		const symbol = coinSymbol;
		const hasData = hasChartData;
		const revision = chartRevision;
		void revision;

		if (!container || !hasData || !symbol) return;

		chart?.remove();
		chart = null;
		candlestickSeries = null;
		volumeSeries = null;

		const initialChartData = untrack(() => chartData);
		const initialVolumeData = untrack(() => volumeData);
		const colors = untrack(() => chartColors(mode.current !== 'light'));
		const activeChart = createChart(container, {
			layout: {
				textColor: colors.text,
				background: { type: ColorType.Solid, color: 'transparent' },
				attributionLogo: false,
				panes: {
					separatorColor: colors.grid,
					separatorHoverColor: 'rgba(120, 126, 124, 0.3)',
					enableResize: true
				}
			},
			grid: {
				vertLines: { color: colors.grid },
				horzLines: { color: colors.grid }
			},
			rightPriceScale: {
				borderVisible: false,
				scaleMargins: { top: 0.1, bottom: 0.1 },
				alignLabels: true,
				entireTextOnly: false
			},
			timeScale: {
				borderVisible: false,
				timeVisible: true,
				barSpacing: 20,
				rightOffset: 5,
				minBarSpacing: 8
			},
			// Let vertical swipes over the chart scroll the page on touch screens
			handleScroll: { vertTouchDrag: false },
			crosshair: {
				mode: 1,
				vertLine: { color: '#878d8b', width: 1, style: 2, visible: true, labelVisible: true },
				horzLine: { color: '#878d8b', width: 1, style: 2, visible: true, labelVisible: true }
			}
		});
		chart = activeChart;

		candlestickSeries = activeChart.addSeries(CandlestickSeries, {
			upColor: '#1f9d5b',
			downColor: '#dd4437',
			borderVisible: true,
			borderUpColor: '#1f9d5b',
			borderDownColor: '#dd4437',
			wickUpColor: '#1f9d5b',
			wickDownColor: '#dd4437',
			priceFormat: window.matchMedia('(max-width: 639px)').matches
				? { type: 'custom', minMove: 0.00000001, formatter: formatCompactChartPrice }
				: { type: 'price', precision: 8, minMove: 0.00000001 }
		});

		volumeSeries = activeChart.addSeries(
			HistogramSeries,
			{
				priceFormat: { type: 'volume' },
				priceScaleId: 'volume'
			},
			1
		);

		candlestickSeries.setData(processCandles(initialChartData));
		volumeSeries.setData(generateVolumeData(initialChartData, initialVolumeData));

		const volumePane = activeChart.panes()[1];
		if (volumePane) volumePane.setHeight(100);

		activeChart.timeScale().fitContent();

		const handleResize = () => activeChart.applyOptions({ width: container.clientWidth });
		const resizeObserver = new ResizeObserver(handleResize);
		resizeObserver.observe(container);
		handleResize();

		candlestickSeries.priceScale().applyOptions({ borderColor: colors.border });
		volumeSeries.priceScale().applyOptions({ borderColor: colors.border });
		activeChart.timeScale().applyOptions({ borderColor: colors.border });

		const timeScale = activeChart.timeScale();
		const handleVisibleRangeChange = () => {
			const logicalRange = timeScale.getVisibleLogicalRange();
			if (logicalRange && logicalRange.from < 5) {
				loadOlderChartData();
			}
		};
		timeScale.subscribeVisibleLogicalRangeChange(handleVisibleRangeChange);

		return () => {
			timeScale.unsubscribeVisibleLogicalRangeChange(handleVisibleRangeChange);
			resizeObserver.disconnect();
			if (chart === activeChart) {
				activeChart.remove();
				chart = null;
				candlestickSeries = null;
				volumeSeries = null;
			}
		};
	});

	function formatPrice(price: number): string {
		if (price >= 1e18) return `${(price / 1e18).toFixed(2)}Qi`;
		if (price >= 1e15) return `${(price / 1e15).toFixed(2)}Qa`;
		if (price >= 1e12) return `${(price / 1e12).toFixed(2)}T`;
		if (price >= 1e9) return `${(price / 1e9).toFixed(2)}B`;
		if (price >= 1e6) return `${(price / 1e6).toFixed(2)}M`;
		if (price >= 1e3) return `${(price / 1e3).toFixed(2)}K`;
		if (price < 0.000001) {
			return price.toFixed(8);
		} else if (price < 0.01) {
			return price.toFixed(6);
		} else if (price < 1) {
			return price.toFixed(4);
		} else {
			return price.toFixed(2);
		}
	}

	function formatMarketCap(value: number): string {
		const num = Number(value);
		if (isNaN(num)) return '$0.00';
		if (num >= 1e21) return `$${(num / 1e21).toFixed(2)}Sx`;
		if (num >= 1e18) return `$${(num / 1e18).toFixed(2)}Qi`;
		if (num >= 1e15) return `$${(num / 1e15).toFixed(2)}Qa`;
		if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
		if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
		if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
		if (num >= 1e3) return `$${(num / 1e3).toFixed(2)}K`;
		return `$${num.toFixed(2)}`;
	}

	function formatSupply(value: number): string {
		const num = Number(value);
		if (isNaN(num)) return '0';
		if (num >= 1e21) return `${(num / 1e21).toFixed(2)}Sx`;
		if (num >= 1e18) return `${(num / 1e18).toFixed(2)}Qi`;
		if (num >= 1e15) return `${(num / 1e15).toFixed(2)}Qa`;
		if (num >= 1e12) return `${(num / 1e12).toFixed(2)}T`;
		if (num >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
		if (num >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
		if (num >= 1e3) return `${(num / 1e3).toFixed(2)}K`;
		return num.toLocaleString();
	}

	function generateVolumeData(candlestickData: any[], volumeData: any[]) {
		const volumeByTime = new Map<number, number>();
		for (const point of volumeData) {
			if (!volumeByTime.has(point.time)) volumeByTime.set(point.time, point.volume);
		}

		return candlestickData.map((candle) => {
			return {
				time: candle.time,
				value: volumeByTime.get(candle.time) ?? 0,
				color: candle.close >= candle.open ? '#1f9d5b' : '#dd4437'
			};
		});
	}

	function formatCountdown(seconds: number): string {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${mins}:${secs.toString().padStart(2, '0')}`;
	}

	let isCreator = $derived(coin && $USER_DATA && coin.creatorId === Number($USER_DATA.id));


	let isTradingLocked = $derived(coin?.isLocked && countdown !== null && countdown > 0);
	let canTrade = $derived(!isTradingLocked || isCreator);

	let positionValue = $derived(userHolding * (coin?.currentPrice ?? 0));
	let positionProfit = $derived(userCostBasis > 0 ? positionValue - userCostBasis : null);
	let positionProfitPercent = $derived(
		positionProfit !== null ? (positionProfit / userCostBasis) * 100 : null
	);
	let canBuy = $derived(!!$USER_DATA && !!coin?.isListed && canTrade);
	let canSell = $derived(canBuy && userHolding > 0);

	let stats = $derived(
		coin
			? [
					{ label: m.market_cap_2(), value: formatMarketCap(coin.marketCap) },
					{ label: m.volume_24h_2(), value: formatMarketCap(coin.volume24h) },
					{ label: m.liquidity(), value: formatMarketCap(Number(coin.poolBaseCurrencyAmount) * 2) },
					{ label: m.circulating(), value: formatSupply(coin.circulatingSupply) },
					{ label: m.in_the_pool(), value: formatSupply(coin.poolCoinAmount) },
					{ label: m.burned(), value: formatSupply(coin.initialSupply - coin.circulatingSupply) }
				]
			: []
	);

	function handleShortcut(event: KeyboardEvent) {
		if (event.defaultPrevented || event.repeat) return;
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		if (tradeOpen) return;

		const target = event.target as HTMLElement | null;
		if (
			target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], [role="listbox"], [role="menu"]')
		) {
			return;
		}

		const key = event.key.toLowerCase();
		if (key === 'b' && canBuy) {
			event.preventDefault();
			openTrade('BUY');
		} else if (key === 's' && canSell) {
			event.preventDefault();
			openTrade('SELL');
		}
	}
</script>

<SEO
	title={coin
		? browser
			? m.currentprice_symbol_name_catplay({ currentPrice: formatPrice(coin.currentPrice), symbol: coin.symbol, name: coin.name })
			: m.name_symbol_catplay({ name: coin.name, symbol: coin.symbol })
		: m.loading_coinsymbol_catplay({ coinSymbol: coinSymbol.toUpperCase() })}
	description={coin
		? `Trade ${coin.name} (*${coin.symbol}) in the Catplay simulation game. Current price: $${formatPrice(coin.currentPrice)}, Market cap: ${formatMarketCap(coin.marketCap)}, 24h change: ${coin.change24h >= 0 ? '+' : ''}${coin.change24h.toFixed(2)}%.`
		: `Virtual cryptocurrency trading page for ${coinSymbol.toUpperCase()} in the Catplay simulation game.`}
	keywords={coin
		? `${coin.name} cryptocurrency game, *${coin.symbol} virtual trading, ${coin.symbol} price simulation, cryptocurrency trading game, virtual coin ${coin.symbol}`
		: `${coinSymbol} virtual cryptocurrency, crypto trading simulation, virtual coin trading`}
	image={coin?.icon ? getPublicUrl(coin.icon) : '/apple-touch-icon.png'}
	imageAlt={coin ? `${coin.name} (${coin.symbol}) logo` : `${coinSymbol} cryptocurrency logo`}
	twitterCard="summary"
/>

<svelte:window onkeydown={handleShortcut} />

<SignInConfirmDialog bind:open={shouldSignIn} />

{#if coin}
	<TradeModal
		bind:open={tradeOpen}
		bind:type={tradeType}
		switchable
		{coin}
		{userHolding}
		onSuccess={handleTradeSuccess}
	/>
	<TradeModal
		bind:open={burnModalOpen}
		type="BURN"
		{coin}
		{userHolding}
		onSuccess={handleBurnSuccess}
	/>
{/if}
<div class="page">
	{#if !coin}
		<h1>{m.coin_not_found()}</h1>
		<p class="note-8">{m.nothing_trades_under_coinsymbol({ coinSymbol: coinSymbol.toUpperCase() })}</p>
		<Button href="/market">{m.browse_coins_2()}</Button>
	{:else}
		<header class="header-2">
			<div class="inline-box-9">
				<CoinIcon icon={coin.icon} symbol={coin.symbol} name={coin.name} size={12} class="avatar" />
				<div class="sized-2">
					<h1 class="ellipsis-2">{coin.name}</h1>
					<p class="inline-box-10">
						<span class="copy-11">*{coin.symbol}</span>
						{#if coin.creatorName}
							<span>{m.created_by()}</span>
							<HoverCard.Root>
								<HoverCard.Trigger
									href="/user/{coin.creatorUsername}"
									class="coin-coin-symbol-hover-card-trigger"
								>
									<UserName
										name={coin.creatorName}
										nameColor={coin.creatorNameColor}
										username={coin.creatorUsername}
									/>
								</HoverCard.Trigger>
								<HoverCard.Content class="hover-card-content" side="bottom" sideOffset={3}>
									<UserProfilePreview userId={coin.creatorId} />
								</HoverCard.Content>
							</HoverCard.Root>
						{/if}
						{#if !coin.isListed}
							<Badge variant="destructive">{m.delisted()}</Badge>
						{/if}
						<button
							type="button"
							class="button-3"
							aria-pressed={watched}
							disabled={watchBusy}
							onclick={toggleWatch}
						>
							<HugeiconsIcon
								icon={StarIcon}
								class="coin-coin-symbol-icon-16 {watched ? 'coin-coin-symbol-icon' : ''}"
							/>
							{watched ? m.watching() : m.watch()}
						</button>
					</p>
				</div>
			</div>
			<p class="copy-12">
				<span class="figure-4">
					${formatPrice(coin.currentPrice)}
				</span>
				<span
					class="copy-13 {coin.change24h >= 0
						? 'tone-up-2'
						: 'tone-down-2'}"
				>
					{m.change24h_change24h2_in_24h({ change24h: coin.change24h >= 0 ? '+' : '', change24h2: Number(coin.change24h).toFixed(2) })}
				</span>
			</p>
		</header>

		<div class="grid-box-5">
			<div class="coin-coin-symbol-stack">
				<section class="panel" aria-label={m.price_chart()}>
					<div class="inline-box-11" role="group" aria-label={m.candle_size()}>
						{#each timeframeOptions as option (option.value)}
							<button
								type="button"
								class="button-4 {selectedTimeframe ===
								option.value
									? 'highlighted'
									: 'state'}"
								aria-pressed={selectedTimeframe === option.value}
								aria-label="{option.value} ({option.label})"
								disabled={chartLoading}
								onclick={() => handleTimeframeChange(option.value)}
							>
								{option.value}
							</button>
						{/each}
					</div>
					{#if chartData.length === 0}
						<p class="inline-box-12">
							{m.no_trading_data_available_yet()}
						</p>
					{:else}
						<div
							class="coin-coin-symbol-sized {chartLoading
								? 'coin-coin-symbol-dimmed'
								: ''}"
							aria-busy={chartLoading}
							bind:this={chartContainer}
							role="application"
							tabindex="0"
							aria-label={m.price_chart()}
							onkeydown={(event) => handleChartKey(event, chart)}
						></div>
					{/if}
				</section>

				<dl class="panel facts">
					{#each stats as stat (stat.label)}
						<div class="bar-7">
							<dt class="tone-muted">{stat.label}</dt>
							<dd class="copy-7">{stat.value}</dd>
						</div>
					{/each}
				</dl>

				<CommentSection {coinSymbol} />
			</div>

			<aside class="card-content-3">
				<section
					class="panel {userHolding > 0 || isTradingLocked
						? ''
						: 'coin-coin-symbol-state'}"
				>
					{#if userHolding > 0}
						<div class="spaced-5">
							<p class="bar-8">
								<span class="figure-5">{formatMarketCap(positionValue)}</span>
								{#if positionProfit !== null && positionProfitPercent !== null}
									<span class="copy-8">
										{positionProfit >= 0 ? '+' : '-'}{formatMarketCap(Math.abs(positionProfit))}
										({positionProfit >= 0 ? '+' : ''}{positionProfitPercent.toFixed(2)}%)
									</span>
								{/if}
							</p>
							<p class="title">
								{formatSupply(userHolding)} {coin.symbol}{#if userCostBasis > 0}{m.bought_at_usercostbasis({ userCostBasis: formatPrice( userCostBasis / userHolding ) })}{/if}
							</p>
						</div>
					{/if}
					{#if isTradingLocked}
						<p class="note-2">
							{isCreator ? m.creator_only_period_time_remaining({ time: countdown != null ? formatCountdown(countdown) : '0:00' }) : m.trading_unlocks_in_time({ time: countdown != null ? formatCountdown(countdown) : '0:00' })}
						</p>
					{/if}
					<div class="part-9">
						{#if $USER_DATA}
							<div bind:this={ticketElement}>
								<TradeTicket
									bind:type={tradeType}
									switchable
									{coin}
									{userHolding}
									disabled={!canBuy}
									onSuccess={handleTradeSuccess}
								/>
							</div>
							{#if userHolding > 0 && canBuy}
								<Button variant="link" size="sm" class="coin-coin-symbol-button" onclick={() => (burnModalOpen = true)}>
									{m.burn_symbol_tokens({ symbol: coin.symbol })}
								</Button>
							{/if}
						{:else}
							<p class="note-2">{m.sign_in_to_start_trading()}</p>
							<Button class="button" onclick={() => (shouldSignIn = true)}>{m.sign_in()}</Button>
						{/if}
					</div>
				</section>
				<TopHolders coinSymbol={coin.symbol} refreshKey={holdersRefreshKey} />
			</aside>
		</div>

		<div
			class="coin-coin-symbol-box"
		>
			{#if isTradingLocked && !isCreator}
				<p class="note-9">
					{m.trading_unlocks_in_countdown({ countdown: countdown !== null ? formatCountdown(countdown) : '' })}
				</p>
			{/if}
			<div class="inline-box-3">
				{#if $USER_DATA}
					<Button variant="outline" class="coin-coin-symbol-button-2" disabled={!canSell} onclick={() => openTrade('SELL')}>
						{m.sell_2()}
					</Button>
					<Button variant="buy" class="coin-coin-symbol-button-2" disabled={!canBuy} onclick={() => openTrade('BUY')}>
						{m.buy_2()}
					</Button>
				{:else}
					<Button class="coin-coin-symbol-button-2" onclick={() => (shouldSignIn = true)}>{m.sign_in_to_trade()}</Button>
				{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	.note-8 {
		margin-top: 0.5rem;
		margin-bottom: 1rem;
		color: var(--muted-foreground);
	}

	.header-2 {
		margin-bottom: 1.25rem;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		column-gap: 2rem;
		row-gap: 1rem;
	}

	.inline-box-9 {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 0.75rem;
	}

	.inline-box-10 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.copy-11 {
		font-weight: 500;
		color: var(--foreground);
	}

	:global(.coin-coin-symbol-hover-card-trigger) {
		max-width: 15rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		text-underline-offset: 4px;
	}

	@media (hover: hover) {
		:global(.coin-coin-symbol-hover-card-trigger:hover) {
			text-decoration-line: underline;
		}
	}

	.button-3 {
		display: flex;
		cursor: pointer;
		align-items: center;
		gap: 0.25rem;
	}

	@media (hover: hover) {
		.button-3:hover {
			color: var(--foreground);
		}
	}

	:global(.coin-coin-symbol-icon-16) {
		width: 1rem;
		height: 1rem;
	}

	.copy-12 {
		text-align: right;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}

	.figure-4 {
		display: block;
		font-size: 1.875rem;
		line-height: 1.2;
		font-weight: 700;
		letter-spacing: -0.025em;
	}

	@media (width >= 40rem) {
		.figure-4 {
			font-size: 2.25rem;
			line-height: 1.1111;
		}
	}

	.copy-13 {
		margin-top: 0.375rem;
		display: block;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
	}

	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 1.5rem;
	}

	@media (width >= 64rem) {
		.grid-box-5 {
			grid-template-columns: minmax(0,1fr) 20rem;
		}
	}

	:global(.coin-coin-symbol-stack) {
		min-width: 0;
	}

	:global(:where(.coin-coin-symbol-stack > :not(:last-child))) {
		margin-bottom: 1.5rem;
	}

	.inline-box-11 {
		margin-bottom: 0.75rem;
		display: flex;
		gap: 0.25rem;
	}

	.button-4 {
		cursor: pointer;
		border-radius: 9999px;
		padding-inline: 0.75rem;
		padding-block: 0.25rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
	}

	.button-4:disabled {
		cursor: default;
	}

	.inline-box-12 {
		display: flex;
		height: 20rem;
		align-items: center;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		.inline-box-12 {
			height: 30rem;
		}
	}

	:global(.coin-coin-symbol-sized) {
		height: 20rem;
		width: 100%;
		transition-property: opacity;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (width >= 40rem) {
		:global(.coin-coin-symbol-sized) {
			height: 30rem;
		}
	}

	.facts {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: 2rem;
		padding-block: 0.5rem !important;
	}

	@media (width >= 40rem) {
		.facts {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.bar-7 {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		column-gap: 0.75rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding-block: 0.625rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.spaced-5 {
		margin-bottom: 1rem;
		border-radius: var(--radius);
		background-color: var(--highlight);
		padding-inline: 0.875rem;
		padding-block: 0.625rem;
		color: var(--highlight-foreground);
	}

	.bar-8 {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.figure-5 {
		font-size: 1.25rem;
		line-height: 1.4;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	@media (width < 64rem) {
		.part-9 {
			display: none;
		}
	}

	:global(.coin-coin-symbol-button) {
		margin-top: 0.25rem;
		padding-inline: 0;
	}

	:global(.coin-coin-symbol-box) {
		position: sticky;
		bottom: 0;
		z-index: 20;
		margin-inline: -1rem;
		margin-top: 1.5rem;
		border-top-style: solid;
		border-top-width: 1px;
		background-color: var(--background);
		padding-inline: 1rem;
		padding-block: 0.75rem;
	}

	@media (width < 48rem) {
		:global(.coin-coin-symbol-box) {
			bottom: calc(3.5rem + env(safe-area-inset-bottom));
		}
	}

	@media (width >= 64rem) {
		:global(.coin-coin-symbol-box) {
			display: none;
		}
	}

	:global(:root[data-typing] .coin-coin-symbol-box) {
		display: none;
	}

	.note-9 {
		margin-bottom: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(.coin-coin-symbol-button-2) {
		height: 2.75rem;
		flex: 1;
	}

	:global(.coin-coin-symbol-icon) {
		fill: var(--highlight);
		color: var(--foreground);
	}

	.tone-up-2 {
		color: var(--success);
	}

	.tone-down-2 {
		color: var(--destructive);
	}

	.highlighted {
		background-color: var(--accent);
		color: var(--accent-foreground);
	}

	.state {
		color: var(--muted-foreground);
	}

	@media (hover: hover) {
		.state:hover {
			color: var(--foreground);
		}
	}

	:global(.coin-coin-symbol-dimmed) {
		pointer-events: none;
		opacity: 40%;
	}

	@media (width < 64rem) {
		:global(.coin-coin-symbol-state) {
			display: none;
		}
	}
</style>
