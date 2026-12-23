<script lang="ts">
	import { transactionNote } from '$lib/utils/promo';
	import { translateText } from '$lib/i18n';
	import PullToRefresh from '$lib/components/self/PullToRefresh.svelte';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import DataTable from '$lib/components/self/DataTable.svelte';
	import PortfolioSkeleton from '$lib/components/self/skeletons/PortfolioSkeleton.svelte';
	import SEO from '$lib/components/self/SEO.svelte';
	import { formatPrice, formatValue, formatQuantity, formatDate } from '$lib/utils';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Wallet01Icon, Invoice03Icon, SentIcon } from '@hugeicons/core-free-icons';
	import { goto } from '$app/navigation';
	import { USER_DATA } from '$lib/stores/user-data';
	import { PORTFOLIO_DATA, fetchPortfolioData } from '$lib/stores/portfolio-data';
	import SendMoneyModal from '$lib/components/self/SendMoneyModal.svelte';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';
	import { m } from '$lib/paraglide/messages';
	// TODO: add type definitions
	let transactions = $state<any[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let sendMoneyModalOpen = $state(false);
	let shouldSignIn = $state(false);

	const REFRESH_INTERVAL_MS = 15_000;

	onMount(() => {
		Promise.all([loadPortfolioData(), fetchRecentTransactions()]).then(() => {
			loading = false;
		});

		const refresh = () => {
			if (document.visibilityState !== 'visible' || !$USER_DATA || loading) return;
			void fetchPortfolioData();
		};
		const interval = setInterval(refresh, REFRESH_INTERVAL_MS);
		document.addEventListener('visibilitychange', refresh);

		return () => {
			clearInterval(interval);
			document.removeEventListener('visibilitychange', refresh);
		};
	});

	async function loadPortfolioData() {
		try {
			const data = await fetchPortfolioData();
			if (!data) {
				error = m.failed_to_load_portfolio_data();
				toast.error(m.failed_to_load_portfolio_data());
			} else {
				error = null;
			}
		} catch (e) {
			console.error('Failed to fetch portfolio data:', e);
			error = m.failed_to_load_portfolio_data();
			toast.error(m.failed_to_load_portfolio_data());
		}
	}

	async function fetchRecentTransactions() {
		try {
			const response = await fetch('/api/transactions');
			if (response.ok) {
				const result = await response.json();
				transactions = result.transactions.slice(0, 10); // Show last 10 transactions
			} else {
				toast.error(m.failed_to_load_transactions());
			}
		} catch (e) {
			console.error('Failed to fetch transactions:', e);
			toast.error(m.failed_to_load_transactions());
		}
	}

	async function retryFetch() {
		loading = true;
		error = null;
		await Promise.all([loadPortfolioData(), fetchRecentTransactions()]);
		loading = false;
	}

	let portfolioData = $derived($PORTFOLIO_DATA);
	let totalPortfolioValue = $derived(portfolioData ? portfolioData.totalValue : 0);
	let hasHoldings = $derived(portfolioData && portfolioData.coinHoldings.length > 0);
	let hasTransactions = $derived(transactions.length > 0);

	let holdingsRows = $derived(
		(portfolioData?.coinHoldings ?? []).map((holding) => ({
			...holding,
			profit: holding.costBasis && holding.costBasis > 0 ? holding.value - holding.costBasis : null
		}))
	);

	let holdingsColumns = $derived([
		{
			key: 'coin',
			label: m.coin(),
			class: 'portfolio-cell',
			render: (value: any, row: any) => ({
				component: 'coin',
				icon: row.icon,
				symbol: row.symbol,
				name: `*${row.symbol}`,
				size: 6
			})
		},
		{
			key: 'quantity',
			label: m.quantity(),
			class: 'portfolio-cell-2',
			sortable: true,
			render: (value: any) => formatQuantity(value)
		},
		{
			key: 'currentPrice',
			label: m.price(),
			class: 'portfolio-cell-3',
			sortable: true,
			render: (value: any) => `$${formatPrice(value)}`
		},
		{
			key: 'percentageChange',
			label: 'P&L %',
			class: 'portfolio-cell-4',
			sortable: true,
			render: (value: any) => ({
				component: 'badge',
				variant: value >= 0 ? 'success' : 'destructive',
				text: `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
			})
		},
		{
			key: 'profit',
			label: 'P&L',
			class: 'portfolio-cell-5',
			sortable: true,
			render: (value: any) => ({
				component: 'text',
				text: value === null ? '-' : `${value >= 0 ? '+' : ''}${formatValue(value)}`,
				class: value === null ? 'tone-muted' : value >= 0 ? 'tone-up' : 'tone-down'
			})
		},
		{
			key: 'change24h',
			label: m.n_24h_change_2(),
			class: 'portfolio-cell-4',
			sortable: true,
			render: (value: any) => ({
				component: 'badge',
				variant: value >= 0 ? 'success' : 'destructive',
				text: `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
			})
		},
		{
			key: 'value',
			label: m.value(),
			class: 'portfolio-cell-6',
			sortable: true,
			defaultSort: true,
			render: (value: any) => formatValue(value)
		},
		{
			key: 'portfolioPercent',
			label: m.portfolio_2(),
			class: 'portfolio-cell-7',
			render: (value: any, row: any) => ({
				component: 'badge',
				variant: 'outline',
				text: `${((row.value / totalPortfolioValue) * 100).toFixed(1)}%`
			})
		}
	]);

	// Column configurations for transactions table
	let transactionsColumns = $derived([
		{
			key: 'type',
			label: m.type(),
			class: 'portfolio-cell-8',
			render: (value: any, row: any) => {
				if (row.isTransfer) {
					return {
						component: 'badge',
						variant: 'default',
						text: row.isIncoming ? m.received() : m.sent_2(),
						class: 'copy-3'
					};
				}
				return {
					component: 'badge',
					variant: value === 'BUY' ? 'success' : 'destructive',
					text: value === 'BUY' ? m.buy_2() : m.sell_2(),
					class: 'copy-3'
				};
			}
		},
		{
			key: 'coin',
			label: m.coin(),
			class: 'portfolio-cell-9',
			render: (value: any, row: any) => {
				if (row.isTransfer) {
					if (row.isCoinTransfer && row.coin) {
						return {
							component: 'coin',
							icon: row.coin.icon,
							symbol: row.coin.symbol,
							name: `*${row.coin.symbol}`,
							size: 4
						};
					}
					return { component: 'text', text: '-' };
				}
				return {
					component: 'coin',
					icon: row.coin.icon,
					symbol: row.coin.symbol,
					name: `*${row.coin.symbol}`,
					size: 4
				};
			}
		},
		{
			key: 'sender',
			label: m.sender(),
			class: 'portfolio-cell-10',
			render: (value: any, row: any) => ({
				component: 'text',
				text: row.isTransfer ? row.sender || m.unknown() : '-',
				class:
					row.isTransfer && row.sender && row.sender !== 'Unknown'
						? 'copy-2'
						: 'tone-muted'
			})
		},
		{
			key: 'recipient',
			label: m.receiver(),
			class: 'portfolio-cell-10',
			render: (value: any, row: any) => ({
				component: 'text',
				text: row.isTransfer ? row.recipient || m.unknown() : '-',
				class:
					row.isTransfer && row.recipient && row.recipient !== 'Unknown'
						? 'copy-2'
						: 'tone-muted'
			})
		},
		{
			key: 'quantity',
			label: m.quantity(),
			class: 'portfolio-cell-11',
			render: (value: any, row: any) =>
				row.isTransfer && value === 0 ? '-' : formatQuantity(value)
		},
		{
			key: 'totalBaseCurrencyAmount',
			label: m.amount_2(),
			class: 'portfolio-cell-12',
			render: (value: any, row: any) =>
				row.currencyType === 'gems' ? m.value_gems({ value }) : formatValue(value)
		},
		{
			key: 'timestamp',
			label: m.date(),
			class: 'portfolio-cell-13',
			render: (value: any) => formatDate(value)
		},
		{
			key: 'note',
			label: m.note(),
			class: 'portfolio-cell-14',
			render: (value: any, row: any) => {
				const isTransfer =
					row.isTransfer || row.type === 'TRANSFER_IN' || row.type === 'TRANSFER_OUT';
				const note = transactionNote(row);
				if (!isTransfer || !note) {
					return { component: 'text', text: '-', class: 'tone-muted' };
				}
				return { component: 'text', text: note, class: 'portfolio-cell-15' };
			}
		}
	]);

	async function handleTransferSuccess() {
		await Promise.all([loadPortfolioData(), fetchRecentTransactions()]);
	}
</script>

<SEO
	title={m.portfolio_catplay()}
	description="View your virtual cryptocurrency portfolio, simulated holdings, and trading performance in the Catplay simulation game platform."
	noindex={true}
	keywords="virtual portfolio management, crypto holdings game, trading performance simulator, investment tracking game"
/>

<SendMoneyModal bind:open={sendMoneyModalOpen} onSuccess={handleTransferSuccess} />
<SignInConfirmDialog bind:open={shouldSignIn} />

<PullToRefresh onRefresh={() => Promise.all([loadPortfolioData(), fetchRecentTransactions()])} />

<div class="page">
	<div class="column-3">
		<div>
			<h1>{m.portfolio()}</h1>
			<p class="tone-muted">{m.manage_your_investments_and_transactions()}</p>
		</div>
		{#if $USER_DATA}
			<div class="inline-box-3">
				<Button onclick={() => (sendMoneyModalOpen = true)}>
					<HugeiconsIcon icon={SentIcon} class="" />
					{m.send_currency()}
				</Button>
			</div>
		{/if}
	</div>

	{#if loading}
		<PortfolioSkeleton />
	{:else if !$USER_DATA}
		<div class="center">
			<div class="part-2">
				<div class="note-4">
					{m.you_need_to_be_logged_in()}
				</div>
				<Button onclick={() => (shouldSignIn = true)}>
					{m.sign_in()}</Button
				>
			</div>
		</div>
	{:else if error}
		<div class="center">
			<div class="part-2">
				<div class="note-4">{translateText(error)}</div>
				<Button onclick={retryFetch}>{m.try_again()}</Button>
			</div>
		</div>
	{:else}
		<div class="header">
			<dl
				class="facts"
			>
				<div>
					<dt class="title">{m.total()}</dt>
					<dd class="value">{formatValue(totalPortfolioValue)}</dd>
				</div>
				<div>
					<dt class="title">{m.cash_balance()}</dt>
					<dd class="value-2">
						{formatValue(portfolioData?.baseCurrencyBalance || 0)}
					</dd>
				</div>
				<div>
					<dt class="title">
						{m.coin_holdings()} ({portfolioData?.coinHoldings.length || 0})
					</dt>
					<dd class="value-2">{formatValue(portfolioData?.totalCoinValue || 0)}</dd>
				</div>
			</dl>

			{#if !hasHoldings}
				<Card.Root>
					<Card.Content class="spaced-3">
						<div
							class="center-3"
						>
							<HugeiconsIcon icon={Wallet01Icon} class="portfolio-icon-32" />
						</div>
						<h3 class="title-2">{m.no_coin_holdings()}</h3>
						<p class="note-3">
							{m.you_havent_invested_in_any_coins()}
						</p>
						<div class="inline-box-9">
							<Button variant="outline" onclick={() => goto('/')}
								>{m.browse_coins()}</Button
							>
						</div>
					</Card.Content>
				</Card.Root>
			{:else}
				<Card.Root>
					<Card.Header>
						<Card.Title>{m.your_holdings()}</Card.Title>
						<Card.Description>{m.current_positions_in_your_portfolio()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<DataTable
							columns={holdingsColumns}
							mobileColumnOrder={['coin', 'value', 'percentageChange', 'change24h']}
							data={holdingsRows}
							onRowClick={(holding) => goto(`/coin/${holding.symbol}`)}
						/>
					</Card.Content>
				</Card.Root>
			{/if}

			<Card.Root class="portfolio-card">
				<Card.Header>
					<div class="bar">
						<div>
							<Card.Title>{m.recent_transactions()}</Card.Title>
							<Card.Description>
								{m.your_latest_trading_activity()}</Card.Description
							>
						</div>
						{#if hasTransactions}
							<Button variant="outline" size="sm" onclick={() => goto('/transactions')}>
								{m.view_all()}
							</Button>
						{/if}
					</div>
				</Card.Header>
				<Card.Content>
					<DataTable
						columns={transactionsColumns}
						mobileColumnOrder={['type', 'coin', 'totalBaseCurrencyAmount']}
						data={transactions}
						onRowClick={(tx) => !tx.isTransfer && goto(`/coin/${tx.coin.symbol}`)}
						emptyIcon={Invoice03Icon}
						emptyTitle={m.no_transactions_yet()}
						emptyDescription={m.you_havent_made_any_trades_yet()}
					/>
				</Card.Content>
			</Card.Root>
		</div>
	{/if}
</div>

<style>
	.column-3 {
		margin-bottom: 1.5rem;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
	}

	@media (width >= 40rem) {
		.column-3 {
			flex-direction: row;
			align-items: center;
		}
	}

	.facts {
		margin-bottom: 1.5rem;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		column-gap: 3rem;
		row-gap: 1rem;
		border-radius: var(--radius-2xl);
		background-color: var(--highlight);
		padding-inline: 1.5rem;
		padding-block: 1rem;
		color: var(--highlight-foreground);
	}

	.value {
		font-size: 1.875rem;
		line-height: 1.2;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 40rem) {
		.value {
			font-size: 2.25rem;
			line-height: 1.1111;
		}
	}

	.value-2 {
		font-size: 1.25rem;
		line-height: 1.4;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	.center-3 {
		margin-inline: auto;
		margin-bottom: 1rem;
		display: flex;
		height: 4rem;
		width: 4rem;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background-color: var(--muted);
	}

	:global(.portfolio-icon-32) {
		height: 2rem;
		width: 2rem;
		color: var(--muted-foreground);
	}

	.inline-box-9 {
		display: flex;
		justify-content: center;
	}

	:global(.portfolio-card) {
		margin-top: 2rem;
	}

	:global(.portfolio-cell) {
		width: 25%;
		min-width: 120px;
	}

	@media (width >= 48rem) {
		:global(.portfolio-cell) {
			width: 12%;
		}
	}

	:global(.portfolio-cell-2) {
		width: 15%;
		min-width: 80px;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 48rem) {
		:global(.portfolio-cell-2) {
			width: 10%;
		}
	}

	:global(.portfolio-cell-3) {
		width: 12%;
		min-width: 70px;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 48rem) {
		:global(.portfolio-cell-3) {
			width: 10%;
		}
	}

	:global(.portfolio-cell-4) {
		width: 15%;
		min-width: 80px;
	}

	@media (width >= 48rem) {
		:global(.portfolio-cell-4) {
			width: 12%;
		}
	}

	:global(.portfolio-cell-5) {
		display: none;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 48rem) {
		:global(.portfolio-cell-5) {
			display: table-cell;
			width: 10%;
		}
	}

	:global(.portfolio-cell-6) {
		width: 12%;
		min-width: 70px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 48rem) {
		:global(.portfolio-cell-6) {
			width: 10%;
		}
	}

	:global(.portfolio-cell-7) {
		display: none;
	}

	@media (width >= 48rem) {
		:global(.portfolio-cell-7) {
			display: table-cell;
			width: 12%;
		}
	}

	:global(.portfolio-cell-8) {
		width: 12%;
		min-width: 60px;
	}

	@media (width >= 48rem) {
		:global(.portfolio-cell-8) {
			width: 8%;
		}
	}

	:global(.portfolio-cell-9) {
		width: 20%;
		min-width: 100px;
	}

	@media (width >= 48rem) {
		:global(.portfolio-cell-9) {
			width: 12%;
		}
	}

	:global(.portfolio-cell-10) {
		width: 12%;
		min-width: 70px;
	}

	@media (width >= 48rem) {
		:global(.portfolio-cell-10) {
			width: 10%;
		}
	}

	:global(.portfolio-cell-11) {
		width: 12%;
		min-width: 70px;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 48rem) {
		:global(.portfolio-cell-11) {
			width: 10%;
		}
	}

	:global(.portfolio-cell-12) {
		width: 12%;
		min-width: 70px;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 48rem) {
		:global(.portfolio-cell-12) {
			width: 10%;
		}
	}

	:global(.portfolio-cell-13) {
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	@media (width >= 48rem) {
		:global(.portfolio-cell-13) {
			width: 18%;
		}
	}

	:global(.portfolio-cell-14) {
		display: none;
		width: 20%;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	@media (width >= 64rem) {
		:global(.portfolio-cell-14) {
			display: table-cell;
		}
	}

	:global(.portfolio-cell-15) {
		max-width: 180px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-style: italic;
	}
</style>
