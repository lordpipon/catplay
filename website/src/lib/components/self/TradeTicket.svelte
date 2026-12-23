<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { translateText } from '$lib/i18n';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import HoldButton from './HoldButton.svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Loading03Icon, Coins01Icon, Dollar02Icon } from '@hugeicons/core-free-icons';
	import { PORTFOLIO_SUMMARY } from '$lib/stores/portfolio-data';
	import { SWAP_FEE_RATE } from '$lib/data/constants';
	import { toast } from 'svelte-sonner';
	import { haptic } from '$lib/stores/haptics';

	let {
		type = $bindable(),
		coin,
		userHolding = 0,
		switchable = false,
		disabled = false,
		onSuccess
	} : {
		type: 'BUY' | 'SELL' | 'BURN';
		coin: any;
		userHolding?: number;
		switchable?: boolean;
		disabled?: boolean;
		onSuccess?: () => void;
	}= $props();

	const inputId = $props.id();

	function switchType(next: 'BUY' | 'SELL') {
		if (next === type || loading) return;
		if (next === 'SELL' && userHolding <= 0) return;
		haptic.trigger('selection');
		amount = '';
		type = next;
	}

	let amount = $state('');
	let loading = $state(false);
	const SELL_MODE_KEY = 'rugplay:sell-by-dollar';

	function preferredSellByDollar(): boolean {
		try {
			return localStorage.getItem(SELL_MODE_KEY) === '1';
		} catch {
			return false;
		}
	}

	let sellByDollar = $state(false);

	let numericAmount = $derived(parseFloat(amount) || 0);
	let currentPrice = $derived(coin.currentPrice || 0);

	let poolTokensAfterBurn = $derived(() => {
		if (type !== 'BURN' || numericAmount <= 0) return numericAmount;
		const poolCoin = Number(coin.poolCoinAmount);
		let finalTokenCount = poolCoin - numericAmount;
		if (finalTokenCount != 0) return finalTokenCount;
	});

	let maxSellableAmount = $derived(
		type === 'SELL' && coin
			? Math.min(userHolding, Math.floor(Number(coin.poolCoinAmount) * 0.995))
			: userHolding
	);

	let effectiveSellCoinAmount = $derived(() => {
		if (type !== 'SELL' || !sellByDollar || numericAmount <= 0) return numericAmount;
		const poolCoin = Number(coin.poolCoinAmount);
		const poolBase = Number(coin.poolBaseCurrencyAmount);
		if (poolCoin <= 0 || poolBase <= 0) return 0;
		const k = poolCoin * poolBase;

		const targetBase = poolBase - numericAmount;
		if (targetBase <= 0) return maxSellableAmount;
		const requiredCoins = k / targetBase - poolCoin;
		return Math.max(0, requiredCoins);
	});

	let estimatedResult = $derived(
		sellByDollar && type === 'SELL'
			? calculateEstimate(effectiveSellCoinAmount(), type, currentPrice)
			: calculateEstimate(numericAmount, type, currentPrice)
	);
	let hasValidAmount = $derived(numericAmount > 0);
	let userBalance = $derived($PORTFOLIO_SUMMARY ? $PORTFOLIO_SUMMARY.baseCurrencyBalance : 0);
	let hasEnoughFunds = $derived(() => {
		if (type === 'BUY') return numericAmount <= userBalance;
		if (sellByDollar) {
			return effectiveSellCoinAmount() <= userHolding;
		}
		return numericAmount <= userHolding;
	});
	let canTrade = $derived(hasValidAmount && hasEnoughFunds() && !loading);

	let priceImpact = $derived.by(() => {
		if (!hasValidAmount) return 0;
		const poolCoin = Number(coin.poolCoinAmount);
		const poolBase = Number(coin.poolBaseCurrencyAmount);
		if (poolCoin <= 0 || poolBase <= 0) return 0;
		const k = poolCoin * poolBase;

		let newPoolCoin: number;
		let newPoolBase: number;
		if (type === 'BUY') {
			newPoolBase = poolBase + numericAmount * (1 - SWAP_FEE_RATE);
			newPoolCoin = k / newPoolBase;
		} else {
			newPoolCoin = poolCoin + (sellByDollar ? effectiveSellCoinAmount() : numericAmount);
			newPoolBase = k / newPoolCoin;
		}

		const impact = (newPoolBase / newPoolCoin / (poolBase / poolCoin) - 1) * 100;
		return Number.isFinite(impact) ? impact : 0;
	});
	let priceImpactSeverity = $derived(
		Math.abs(priceImpact) >= 15 ? 'high' : Math.abs(priceImpact) >= 5 ? 'medium' : 'low'
	);

	const QUICK_AMOUNTS = [
		{ label: '25%', fraction: 0.25 },
		{ label: '50%', fraction: 0.5 },
		{ label: '75%', fraction: 0.75 },
		{ label: m.max(), fraction: 1 }
	];

	$effect(() => {
		if (type === 'SELL') {
			sellByDollar = preferredSellByDollar();
		}
	});

	function calculateEstimate(amount: number, tradeType: 'BUY' | 'SELL' | 'BURN', price: number) {
		if (!amount || !price || !coin) return { result: 0, fee: 0 };

		const poolCoin = Number(coin.poolCoinAmount);
		const poolBase = Number(coin.poolBaseCurrencyAmount);

		if (poolCoin <= 0 || poolBase <= 0) return { result: 0, fee: 0 };

		const k = poolCoin * poolBase;

		if (tradeType === 'BUY') {
			// AMM formula: how many coins for spending 'amount' dollars
			const newPoolBase = poolBase + amount;
			const newPoolCoin = k / newPoolBase;
			return { result: poolCoin - newPoolCoin, fee: amount * SWAP_FEE_RATE };
		} else {
			// AMM formula: how many dollars for selling 'amount' coins
			const newPoolCoin = poolCoin + amount;
			const newPoolBase = k / newPoolCoin;
			const result = poolBase - newPoolBase;
			return { result, fee: result * SWAP_FEE_RATE };
		}
	}

	async function handleTrade() {
		if (!canTrade || disabled) return;

		loading = true;
		try {
			const tradeAmount =
				type === 'SELL' && sellByDollar ? effectiveSellCoinAmount() : numericAmount;

			const response = await fetch(`/api/coin/${coin.symbol}/trade`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					type,
					amount: tradeAmount
				})
			});

			const result = await response.json();

			if (!response.ok) {
				throw new Error(result.message || m.trade_failed());
			}

			haptic.trigger('success');
			toast.success(
				m.type_successfully({ type: type === 'BUY' ? m.bought() : type === 'SELL' ? m.sold() : m.burned() }),
				{
					description:
						type === 'BUY'
							? m.purchased_coinsbought_symbol_for_totalcost({ coinsBought: result.coinsBought.toFixed(6), symbol: coin.symbol, totalCost: result.totalCost.toFixed(6) })
							: type === 'SELL'
								? m.sold_coinssold_symbol_for_totalreceived({ coinsSold: result.coinsSold.toFixed(6), symbol: coin.symbol, totalReceived: result.totalReceived.toFixed(6) })
								: m.burned_coinsburned_symbol({ coinsBurned: result.coinsBurned.toFixed(6), symbol: coin.symbol })
				}
			);

			onSuccess?.();
			amount = '';
		} catch (e) {
			haptic.trigger('error');
			toast.error(m.trade_failed(), {
				description: translateText((e as Error).message)
			});
		} finally {
			loading = false;
		}
	}

	function setQuickAmount(fraction: number) {
		haptic.trigger('selection');
		if (fraction >= 1) {
			setMaxAmount();
			return;
		}

		if (type === 'BUY') {
			amount = (Math.floor(userBalance * fraction * 100) / 100).toFixed(2);
		} else if (sellByDollar) {
			const est = calculateEstimate(maxSellableAmount * fraction, 'SELL', currentPrice);
			amount = (Math.floor(est.result * 100) / 100).toFixed(2);
		} else {
			amount = Number((maxSellableAmount * fraction).toFixed(8)).toString();
		}
	}

	function toggleSellMode() {
		haptic.trigger('selection');
		sellByDollar = !sellByDollar;
		amount = '';
		try {
			localStorage.setItem(SELL_MODE_KEY, sellByDollar ? '1' : '0');
		} catch {
		}
	}

	function handleAmountKeydown(event: KeyboardEvent) {
		if (type !== 'BURN' && event.key === 'Enter' && !event.isComposing) {
			event.preventDefault();
			handleTrade();
		}
	}

	function setMaxAmount() {
		if (type === 'SELL') {
			if (sellByDollar) {
				const est = calculateEstimate(maxSellableAmount, 'SELL', currentPrice);
				amount = (Math.floor(est.result * 100) / 100).toFixed(2);
			} else {
				amount = maxSellableAmount.toString();
			}
		} else if (type === 'BURN') {
			amount = userHolding.toString();
		} else if ($PORTFOLIO_SUMMARY) {
			amount = userBalance.toString();
		}
	}

</script>

<div class="card-content-2">
	{#if switchable}
		<div role="tablist" aria-label={m.trade_side()} class="grid-box-5">
			<button
				type="button"
				role="tab"
				aria-selected={type === 'BUY'}
				class="button-3 {type === 'BUY'
					? 'highlighted'
					: 'highlighted-2'}"
				onclick={() => switchType('BUY')}
			>
				{m.buy_2()}
			</button>
			<button
				type="button"
				role="tab"
				aria-selected={type === 'SELL'}
				disabled={userHolding <= 0}
				class="button-4 {type ===
				'SELL'
					? 'highlighted-3'
					: 'highlighted-2'}"
				onclick={() => switchType('SELL')}
			>
				{m.sell_2()}
			</button>
		</div>
	{/if}

	<div class="stack">
		<Label for={inputId}>
			{type === 'BUY'
				? m.amount_to_spend()
				: sellByDollar
					? m.dollar_amount_to_receive()
					: m.amount_symbol({ symbol: coin.symbol })}
		</Label>
		<div class="inline-box-3">
			<Input
				id={inputId}
				type="number"
				inputmode="decimal"
				step={type === 'BUY' || sellByDollar ? '0.01' : '1'}
				min="0"
				bind:value={amount}
				placeholder="0.00"
				class="trade-ticket-input"
				onkeydown={handleAmountKeydown}
			/>
			{#if type === 'SELL'}
				<Button variant="outline" size="icon" class="trade-ticket-button" aria-label={sellByDollar ? m.enter_amount_in_coins() : m.enter_amount_in_dollars()} onclick={toggleSellMode}>
					{#key sellByDollar}
						<HugeiconsIcon icon={sellByDollar ? Dollar02Icon : Coins01Icon} class="" />
					{/key}
				</Button>
			{/if}
		</div>
		<div class="grid-box">
			{#each QUICK_AMOUNTS as quick (quick.label)}
				<Button
					variant="outline"
					size="sm"
					class="trade-ticket-button-2"
					disabled={loading}
					onclick={() => setQuickAmount(quick.fraction)}
				>
					{quick.label}
				</Button>
			{/each}
		</div>
		{#if type === 'SELL'}
			<p class="fine-print">
				{m.available_userholding_symbol({ userHolding: userHolding.toFixed(6), symbol: coin.symbol })}
				{#if maxSellableAmount < userHolding}
					<br />{m.max_sellable_maxsellableamount_symbol_pool_limit({ maxSellableAmount: maxSellableAmount.toFixed(0), symbol: coin.symbol })}
				{/if}
			</p>
		{:else if type === 'BURN'}
			<p class="fine-print">
				{m.available_userholding_symbol({ userHolding: userHolding.toFixed(6), symbol: coin.symbol })}
			</p>
		{:else if $PORTFOLIO_SUMMARY}
			<p class="fine-print">
				{m.balance_userbalance({ userBalance: userBalance.toFixed(6) })}
			</p>
		{/if}
	</div>

	{#if hasValidAmount && type !== 'BURN'}
		<div class="box">
			<div class="bar">
				<span class="user-name">
					{type === 'BUY'
						? m.symbol_youll_get({ symbol: coin.symbol })
						: sellByDollar
							? m.symbol_to_sell({ symbol: coin.symbol })
							: m.youll_receive()}
				</span>
				<span class="copy-4">
					{#if type === 'BUY'}
						~{estimatedResult.result.toFixed(6)} {coin.symbol}
					{:else if sellByDollar}
						~{effectiveSellCoinAmount().toFixed(6)} {coin.symbol}
					{:else}
						~${estimatedResult.result.toFixed(6)}
					{/if}
				</span>
			</div>
			<div class="bar-7">
				<span class="fine-print">
					{m.trading_fee_swap_fee_rate({ SWAP_FEE_RATE: (SWAP_FEE_RATE * 100).toFixed(1) })}
				</span>
				<span class="fine-print">
					-${(estimatedResult.fee ?? 0).toFixed(6)}
				</span>
			</div>
			<div class="bar-7">
				<span class="fine-print">{m.price_impact()}</span>
				<span
					class="copy-3 {priceImpactSeverity === 'high'
						? 'trade-ticket-state'
						: priceImpactSeverity === 'medium'
							? 'trade-ticket-state-2'
							: 'trade-ticket-tone-muted'}"
				>
					{priceImpact >= 0 ? '+' : ''}{priceImpact.toFixed(2)}%
				</span>
			</div>
		</div>
	{/if}

	{#if !hasEnoughFunds() && hasValidAmount}
		<p class="copy-11" role="alert">
			{type === 'BUY' ? m.insufficient_funds() : m.insufficient_coins()}
		</p>
	{/if}

	{#if type === 'BURN'}
		<HoldButton disabled={!canTrade || disabled} onComplete={handleTrade}>
			{loading ? m.burning() : m.hold_to_burn_symbol({ symbol: coin.symbol })}
		</HoldButton>
	{:else}
		<Button
			class="trade-ticket-button-3"
			onclick={handleTrade}
			disabled={!canTrade || disabled}
			variant={type === 'BUY' ? 'buy' : 'destructive'}
		>
			{#if loading}
				<HugeiconsIcon icon={Loading03Icon} class="icon" />
				{m.processing()}
			{:else}
				{type === 'BUY' ? m.buy_2() : m.sell_2()} {coin.symbol}
			{/if}
		</Button>
	{/if}
</div>

<style>
	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		border-bottom-style: solid;
		border-bottom-width: 1px;
	}

	.button-3 {
		margin-bottom: -1px;
		border-bottom-style: solid;
		border-bottom-width: 2px;
		padding-block: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	.button-4 {
		margin-bottom: -1px;
		border-bottom-style: solid;
		border-bottom-width: 2px;
		padding-block: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	.button-4:disabled {
		opacity: 40%;
	}

	:global(.trade-ticket-input) {
		height: 2.75rem;
		flex: 1;
		font-size: 1.125rem;
		line-height: 1.5556;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 48rem) {
		:global(.trade-ticket-input) {
			font-size: 1.125rem;
			line-height: 1.5556;
		}
	}

	:global(.trade-ticket-button) {
		width: 2.75rem;
		height: 2.75rem;
		flex-shrink: 0;
	}

	:global(.trade-ticket-button-2) {
		height: 2.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	@media (width >= 40rem) {
		:global(.trade-ticket-button-2) {
			height: 1.75rem;
			font-size: 0.75rem;
			line-height: 1.3333;
		}
	}

	.box {
		border-block-style: solid;
		border-block-width: 1px;
		padding-block: 0.75rem;
	}

	.bar-7 {
		margin-top: 0.25rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.copy-11 {
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--destructive);
	}

	:global(.trade-ticket-button-3) {
		height: 2.75rem;
		width: 100%;
		font-size: 1rem;
		line-height: 1.5;
	}

	.highlighted {
		border-color: var(--success);
		color: var(--success);
	}

	.highlighted-2 {
		border-color: transparent;
		color: var(--muted-foreground);
	}

	.highlighted-3 {
		border-color: var(--destructive);
		color: var(--destructive);
	}

	:global(.trade-ticket-state) {
		font-weight: 700;
		color: var(--destructive);
	}

	:global(.trade-ticket-state-2) {
		font-weight: 500;
		color: var(--warning);
	}

	:global(.trade-ticket-tone-muted) {
		color: var(--muted-foreground);
	}
</style>
