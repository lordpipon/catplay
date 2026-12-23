<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { currentLocale, translateText } from '$lib/i18n';
	import { onMount } from 'svelte';
	// @ts-ignore
	import { chart } from 'svelte-apexcharts?client';
	// it doens't have types idk
	import { Skeleton } from '$lib/components/ui/skeleton';
	import * as Card from '$lib/components/ui/card';
	import { Badge } from '$lib/components/ui/badge';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Activity01Icon, ChartColumnIcon, FullScreenIcon } from '@hugeicons/core-free-icons';
	import { formatValue } from '$lib/utils';
	import { allTradesStore } from '$lib/stores/websocket';
	import { Button } from '$lib/components/ui/button';
	import SEO from '$lib/components/self/SEO.svelte';
	import { goto } from '$app/navigation';

	interface CoinData {
		symbol: string;
		name: string;
		currentPrice: number;
		marketCap: number;
		priceChange24h: number;
		volume24h: number;
	}

	let coins: CoinData[] = $state([]);
	let isLoading = $state(true);
	let error = $state<string | null>(null);
	let lastUpdated = $state<Date>(new Date());
	let isLiveUpdatesEnabled = $state(true);
	let isFullscreen = $state(false);
	let fullscreenContainer: HTMLDivElement;

	let treemapOptions = $derived({
		series: [
			{
				data: coins.map((coin) => {
					const change = coin.priceChange24h;

					if (Math.abs(change) < 0.5) {
						return { x: coin.symbol, y: coin.currentPrice, fillColor: 'rgba(107,114,128,0.3)' };
					}

					const intensity = Math.min(Math.abs(change) / 100, 1);
					const alpha = 0.3 + intensity * 0.7;

					const base = change >= 0 ? '16,163,74' : '220,38,38';
					return { x: coin.symbol, y: coin.currentPrice, fillColor: `rgba(${base},${alpha})` };
				})
			}
		],
		chart: {
			height: isFullscreen ? window.innerHeight - 300 : 600,
			type: 'treemap',
			toolbar: {
				show: false
			},
			background: 'transparent',
			animations: {
				enabled: true,
				easing: 'easeinout',
				speed: 200
			},
			events: {
				dataPointSelection: (_event: any, _chartContext: any, config: any) => {
					const coin = coins[config.dataPointIndex];
					if (coin) {
						goto(`/coin/${coin.symbol}`);
					}
				}
			}
		},
		dataLabels: {
			enabled: true,
			style: {
				fontSize: '12px',
				fontWeight: 'bold',
				colors: ['#16181a']
			},
			formatter: function (text: string, op: any) {
				const coin = coins.find((c) => c.symbol === text);
				if (!coin) return [text];
				const changeSign = coin.priceChange24h >= 0 ? '+' : '';
				return [text, `${changeSign}${coin.priceChange24h.toFixed(2)}%`];
			},
			offsetY: -4
		},
		plotOptions: {
			treemap: {
				distributed: true,
				enableShades: false
			}
		},
		legend: {
			show: false
		},
		tooltip: {
			enabled: true,
			custom: function ({ seriesIndex, dataPointIndex }: any) {
				const coin = coins[dataPointIndex];
				if (!coin) return '';

				const changeColor = coin.priceChange24h >= 0 ? '#22c55e' : '#ef4444';
				const changeSign = coin.priceChange24h >= 0 ? '+' : '';

				return `
					<div class="coin-tip">
						<div class="coin-tip-symbol">*${coin.symbol}</div>
						<div class="coin-tip-name">${coin.name}</div>
						<div class="coin-tip-stats">
							<div>${m.price()}: <span>${formatValue(coin.currentPrice)}</span></div>
							<div>${m.market_cap()}: <span>${formatValue(coin.marketCap)}</span></div>
							<div>${m.volume_24h()}: <span>${formatValue(coin.volume24h)}</span></div>
							<div>${m.n_24h_change()}: <span style="color: ${changeColor}">${changeSign}${coin.priceChange24h.toFixed(2)}%</span></div>
						</div>
					</div>
				`;
			}
		},
		theme: {
			mode: 'light'
		}
	});

	$effect(() => {
		if ($allTradesStore.length > 0 && isLiveUpdatesEnabled) {
			const timeoutId = setTimeout(() => {
				fetchCoins();
			}, 2000);

			return () => clearTimeout(timeoutId);
		}
	});

	$effect(() => {
		function handleFullscreenChange() {
			isFullscreen = !!document.fullscreenElement;
		}

		document.addEventListener('fullscreenchange', handleFullscreenChange);
		document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
		document.addEventListener('mozfullscreenchange', handleFullscreenChange);
		document.addEventListener('MSFullscreenChange', handleFullscreenChange);

		return () => {
			document.removeEventListener('fullscreenchange', handleFullscreenChange);
			document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
			document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
			document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
		};
	});

	async function toggleFullscreen() {
		if (!document.fullscreenElement) {
			try {
				await fullscreenContainer.requestFullscreen();
			} catch (err) {
				console.error('Error attempting to enable fullscreen:', err);
			}
		} else {
			try {
				await document.exitFullscreen();
			} catch (err) {
				console.error('Error attempting to exit fullscreen:', err);
			}
		}
	}

	async function fetchCoins() {
		try {
			if (coins.length === 0) {
				isLoading = true;
			}
			error = null;

			const response = await fetch('/api/market?limit=100');
			if (!response.ok) {
				throw new Error(m.failed_to_fetch_coins_data());
			}

			const data = await response.json();
			coins =
				data.coins.map((coin: any) => ({
					symbol: coin.symbol,
					name: coin.name,
					currentPrice: coin.currentPrice,
					marketCap: coin.marketCap,
					priceChange24h: coin.change24h,
					volume24h: coin.volume24h
				})) || [];

			lastUpdated = new Date();
		} catch (err) {
			error = err instanceof Error ? err.message : m.an_error_occurred();
			console.error('Error fetching coins:', err);
		} finally {
			isLoading = false;
		}
	}

	onMount(() => {
		fetchCoins();
	});
</script>

<SEO
	title={m.treemap_catplay()}
	description="Interactive virtual cryptocurrency market treemap visualization. View simulated market cap and 24h price changes for all coins in our trading game's visual treemap format."
	keywords="virtual cryptocurrency treemap, market visualization game, crypto market cap simulation, price changes game, market analysis simulator"
/>

<div
	bind:this={fullscreenContainer}
	class="treemap-container {isFullscreen ? 'fullscreen-mode' : ''}"
>
	<div class="page {isFullscreen ? 'fullscreen-content' : ''}">
		<div class="treemap-intro card-2">
			<div class="bar-7">
				<div class="inline-box-9">
					<h1>{m.market_treemap()}</h1>
				</div>
				<div class="inline-box">
					<Button
						variant="outline"
						size="sm"
						onclick={() => (isLiveUpdatesEnabled = !isLiveUpdatesEnabled)}
						class={isLiveUpdatesEnabled
							? 'treemap-button'
							: 'treemap-button-2'}
					>
						{#if isLiveUpdatesEnabled}
							<HugeiconsIcon icon={Activity01Icon} class="" />
							{m.live()}
						{:else}
							<HugeiconsIcon icon={Activity01Icon} class="" />
							{m.paused()}
						{/if}
					</Button>
					<Button
						variant="outline"
						size="sm"
						onclick={toggleFullscreen}
						aria-label={isFullscreen ? m.exit_fullscreen() : m.fullscreen()}
					>
						<HugeiconsIcon icon={FullScreenIcon} class="" />
						<span class="copy-11">{isFullscreen ? m.exit_fullscreen_2() : m.fullscreen()}</span>
					</Button>
				</div>
			</div>
			<p class="tone-muted">
				{m.visual_representation_of_the_cryptocurrency_mark()}
			</p>
			{#if coins.length > 0}
				<p class="note-6">
					{m.last_updated_lastupdated({ lastUpdated: lastUpdated.toLocaleTimeString(currentLocale()) })}
				</p>
			{/if}
		</div>

		{#if isLoading && coins.length === 0}
			<Card.Root>
				<Card.Header>
					<Card.Title>
						<Skeleton class="icon-20" />
						<Skeleton class="treemap-skeleton" />
					</Card.Title>
					<Card.Description>
						<Skeleton class="treemap-skeleton-2" />
					</Card.Description>
				</Card.Header>
				<Card.Content>
					<Skeleton class="treemap-skeleton-3" />
				</Card.Content>
			</Card.Root>
		{:else if error}
			<Card.Root>
				<Card.Content class="treemap-card-content">
					<div class="note-8">
						<HugeiconsIcon icon={ChartColumnIcon} class="treemap-icon-48" />
						<p class="copy-12">{m.failed_to_load_treemap()}</p>
						<p class="title">{translateText(error)}</p>
					</div>
					<Button onclick={fetchCoins}>{m.try_again()}</Button>
				</Card.Content>
			</Card.Root>
		{:else if coins.length === 0}
			<Card.Root>
				<Card.Content class="treemap-card-content">
					<div class="tone-muted">
						<HugeiconsIcon icon={ChartColumnIcon} class="treemap-icon-48" />
						<p class="copy-12">{m.no_coins_available()}</p>
						<p class="title">{m.create_some_coins_to_see_the()}</p>
					</div>
				</Card.Content>
			</Card.Root>
		{:else}
			<Card.Root>
				<Card.Content>
					<div class="inline-box-10">
						<div class="inline-box">
							<div class="sized-3"></div>
							<span>{m.positive_24h_change()}</span>
						</div>
						<div class="inline-box">
							<div class="sized-4"></div>
							<span>{m.negative_24h_change()}</span>
						</div>
						<Badge variant="outline" class="treemap-badge">
							{m.count_coins({ count: coins.length })}
						</Badge>
					</div>
					<div use:chart={treemapOptions} aria-hidden="true"></div>
					<!-- The blocks above only take a pointer; these reach the same pages by keyboard. -->
					<ul class="coin-links">
						{#each coins as coin (coin.symbol)}
							<li>
								<a href="/coin/{coin.symbol}"
									>*{coin.symbol} {coin.priceChange24h >= 0 ? '+' : ''}{coin.priceChange24h.toFixed(2)}%</a
								>
							</li>
						{/each}
					</ul>
				</Card.Content>
			</Card.Root>
		{/if}
	</div>
</div>

<style>
	.coin-links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1rem;
		margin-top: 1rem;
		font-size: 0.875rem;
		color: var(--muted-foreground);
	}

	.coin-links a:hover {
		color: var(--foreground);
		text-decoration: underline;
	}

	.bar-7 {
		margin-bottom: 0.5rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.inline-box-9 {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 0.75rem;
	}

	.copy-11 {
		display: none;
	}

	@media (width >= 40rem) {
		.copy-11 {
			display: inline;
		}
	}

	:global(.treemap-skeleton) {
		height: 1.5rem;
		width: 12rem;
	}

	:global(.treemap-skeleton-2) {
		height: 1rem;
		width: 16rem;
	}

	:global(.treemap-skeleton-3) {
		height: 600px;
		width: 100%;
	}

	:global(.treemap-card-content) {
		padding: 2rem;
		text-align: center;
	}

	.note-8 {
		margin-bottom: 1rem;
		color: var(--muted-foreground);
	}

	:global(.treemap-icon-48) {
		margin-inline: auto;
		margin-bottom: 0.5rem;
		height: 3rem;
		width: 3rem;
		opacity: 50%;
	}

	.copy-12 {
		font-size: 1.125rem;
		line-height: 1.5556;
		font-weight: 500;
	}

	.inline-box-10 {
		margin-bottom: 1rem;
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.sized-3 {
		height: 0.75rem;
		width: 0.75rem;
		border-radius: 0.25rem;
		background-color: var(--success);
	}

	.sized-4 {
		height: 0.75rem;
		width: 0.75rem;
		border-radius: 0.25rem;
		background-color: var(--destructive);
	}

	:global(.treemap-badge) {
		margin-left: auto;
	}

	:global(.treemap-button) {
		border-color: var(--success);
		color: var(--success);
	}

	:global(.treemap-button-2) {
		border-color: var(--destructive);
		color: var(--destructive);
	}

	.treemap-container.fullscreen-mode {
		background: hsl(var(--background));
		padding: 1rem;
		height: 100vh;
		overflow: hidden;
	}

	.treemap-container.fullscreen-mode .fullscreen-content {
		height: 100%;
		display: flex;
		flex-direction: column;
		padding: 1rem 0;
	}

	.treemap-container.fullscreen-mode .treemap-intro {
		margin-bottom: 1rem;
		flex-shrink: 0;
	}

	.treemap-container.fullscreen-mode :global(.card) {
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	.treemap-container.fullscreen-mode :global(.card .card-content) {
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	:global(.fullscreen-mode) {
		z-index: 9999;
	}

	:global(.apexcharts-treemap-rect) {
		cursor: pointer;
	}

	:global(.coin-tip) {
		padding: 0.75rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--card);
	}

	:global(.coin-tip-symbol) {
		margin-bottom: 0.25rem;
		font-size: 1.125rem;
		font-weight: 700;
	}

	:global(.coin-tip-name) {
		margin-bottom: 0.25rem;
		color: var(--muted-foreground);
		font-size: 0.875rem;
	}

	:global(.coin-tip-stats) {
		display: grid;
		gap: 0.25rem;
		font-size: 0.75rem;
		font-variant-numeric: tabular-nums;
	}
</style>
