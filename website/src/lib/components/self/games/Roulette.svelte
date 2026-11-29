<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '$lib/components/ui/card';
	import { toast } from 'svelte-sonner';
	import { formatValue, playSound } from '$lib/utils';
	import { volumeSettings } from '$lib/stores/volume-settings';
	import { onMount } from 'svelte';
	import { fetchPortfolioSummary } from '$lib/stores/portfolio-data';
	import { haptic } from '$lib/stores/haptics';

	const RED_NUMBERS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
	const WHEEL_ORDER = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

	const WHEEL_COLORS = {
		red: '#b9463f',
		black: '#22242a',
		green: '#2f6b50',
		accent: '#d4b678'
	};

	interface RouletteResult {
		won: boolean;
		spinResult: number;
		color: string;
		multiplier: number;
		newBalance: number;
		payout: number;
		amountWagered: number;
	}

	const MAX_BET_AMOUNT = 1000000000000;

	const BET_OPTIONS = [
		{ id: 'red',   label: 'Red',    payout: '1.8x', colorClass: 'bg-[#b9463f]' },
		{ id: 'black', label: 'Black',  payout: '1.8x', colorClass: 'bg-[#22242a] ring-1 ring-white/25' },
		{ id: 'green', label: 'Green',  payout: '8x',   colorClass: 'bg-[#2f6b50]' },
		{ id: 'odd',   label: 'Odd',    payout: '1.8x', colorClass: '' },
		{ id: 'even',  label: 'Even',   payout: '1.8x', colorClass: '' },
		{ id: '1-18',  label: '1–18',   payout: '1.8x', colorClass: '' },
		{ id: '19-36', label: '19–36',  payout: '1.8x', colorClass: '' },
		{ id: '1st12', label: '1st 12', payout: '2.5x', colorClass: '' },
		{ id: '2nd12', label: '2nd 12', payout: '2.5x', colorClass: '' },
		{ id: '3rd12', label: '3rd 12', payout: '2.5x', colorClass: '' },
	];

	let {
		balance = $bindable(),
		onBalanceUpdate
	}: {
		balance: number;
		onBalanceUpdate?: (newBalance: number) => void;
	} = $props();

	let betAmount = $state(10);
	let betAmountDisplay = $state('10');
	let selectedBet = $state('red');
	let numberBetInput = $state('');
	let isSpinning = $state(false);
	let lastResult = $state<RouletteResult | null>(null);
	let wheelRotation = $state(0);

	let canBet = $derived(betAmount > 0 && betAmount <= balance && betAmount <= MAX_BET_AMOUNT && !isSpinning);

	function setBetAmount(amount: number) {
		const clamped = Math.min(amount, Math.min(balance, MAX_BET_AMOUNT));
		betAmount = clamped;
		betAmountDisplay = clamped.toLocaleString();
	}

	function handleBetAmountInput(event: Event) {
		const target = event.target as HTMLInputElement;
		const value = target.value.replace(/,/g, '');
		betAmount = Math.min(parseFloat(value) || 0, Math.min(balance, MAX_BET_AMOUNT));
		betAmountDisplay = target.value;
	}

	function handleBetAmountBlur() {
		betAmountDisplay = betAmount.toLocaleString();
	}

	function handleNumberInput(event: Event) {
		const target = event.target as HTMLInputElement;
		const v = parseInt(target.value);
		if (!isNaN(v) && v >= 0 && v <= 36) {
			selectedBet = String(v);
			numberBetInput = target.value;
			haptic.trigger('selection');
		}
	}

	async function spin() {
		if (!canBet) return;
		isSpinning = true;
		lastResult = null;

		try {
			const response = await fetch('/api/arcade/roulette', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ bet: selectedBet, amount: betAmount })
			});

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || 'Failed to place bet');
			}

			const resultData: RouletteResult = await response.json();

			// Land the winning pocket exactly under the top pointer — no visual jitter.
			const seg = 360 / WHEEL_ORDER.length;
			const segIdx = WHEEL_ORDER.indexOf(resultData.spinResult);
			const targetMod = (((360 - (segIdx * seg + seg / 2)) % 360) + 360) % 360;
			const currentMod = (((wheelRotation % 360) + 360) % 360);
			let delta = targetMod - currentMod;
			if (delta <= 0) delta += 360;
			wheelRotation += 5 * 360 + delta;

			playSound('click');

			setTimeout(() => {
				balance = resultData.newBalance;
				lastResult = resultData;
				onBalanceUpdate?.(resultData.newBalance);
				isSpinning = false;

				if (resultData.won) {
					haptic.trigger('success');
				} else {
					haptic.trigger('error');
					playSound('lose');
				}
			}, 4000);
		} catch (error) {
			console.error('Roulette error:', error);
			haptic.trigger('error');
			toast.error('Spin failed', {
				description: error instanceof Error ? error.message : 'Unknown error occurred'
			});
			isSpinning = false;
		}
	}

	onMount(async () => {
		volumeSettings.load();
		try {
			const data = await fetchPortfolioSummary();
			if (data) {
				balance = data.baseCurrencyBalance;
				onBalanceUpdate?.(data.baseCurrencyBalance);
			}
		} catch (error) {
			console.error('Failed to fetch balance:', error);
		}
	});
</script>

<Card>
	<CardHeader class="pb-4">
		<CardTitle class="text-base tracking-tight">Roulette</CardTitle>
		<CardDescription>Red or black pays 1.8x · green 8x · a single number 25x.</CardDescription>
	</CardHeader>
	<CardContent class="pt-0">
		<div class="grid gap-5 md:grid-cols-[minmax(0,232px)_minmax(0,1fr)] md:gap-7">
			<!-- Wheel + outcome -->
			<div class="flex min-w-0 flex-col items-center gap-3">
				<div class="flex w-full items-center justify-between rounded-md border border-border/60 bg-muted/30 px-3 py-2">
					<span class="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Balance</span>
					<span class="font-mono text-sm font-semibold tabular-nums">{formatValue(balance)}</span>
				</div>

				<div class="relative shrink-0" style="width:188px;height:188px;">
					<div class="absolute inset-0 rounded-full bg-[#24262b] ring-1 ring-white/10"></div>
					<div class="absolute inset-[7px] rounded-full border" style="border-color:{WHEEL_COLORS.accent}80;"></div>
					<div
						class="wheel-disc absolute inset-[10px] overflow-hidden rounded-full"
						style="transform:rotate({wheelRotation}deg);"
					>
						<svg viewBox="0 0 200 200" class="h-full w-full" aria-hidden="true">
							{#each WHEEL_ORDER as num, i}
								{@const angle = (360 / WHEEL_ORDER.length) * i}
								{@const startAngle = (angle - 90) * (Math.PI / 180)}
								{@const endAngle = (angle - 90 + 360 / WHEEL_ORDER.length) * (Math.PI / 180)}
								{@const x1 = 100 + 100 * Math.cos(startAngle)}
								{@const y1 = 100 + 100 * Math.sin(startAngle)}
								{@const x2 = 100 + 100 * Math.cos(endAngle)}
								{@const y2 = 100 + 100 * Math.sin(endAngle)}
								{@const midAngle = (startAngle + endAngle) / 2}
								{@const tx = 100 + 76 * Math.cos(midAngle)}
								{@const ty = 100 + 76 * Math.sin(midAngle)}
								{@const labelAngle = angle + 360 / WHEEL_ORDER.length / 2}
								{@const readableAngle = labelAngle > 90 && labelAngle < 270 ? labelAngle + 180 : labelAngle}
								{@const fillColor = num === 0 ? WHEEL_COLORS.green : RED_NUMBERS.includes(num) ? WHEEL_COLORS.red : WHEEL_COLORS.black}
								<path
									d="M100,100 L{x1},{y1} A100,100 0 0,1 {x2},{y2} Z"
									fill={fillColor}
									stroke="#e8e4da"
									stroke-opacity="0.45"
									stroke-width="0.5"
								/>
								<text
									x={tx}
									y={ty}
									fill="#f5f2ea"
									font-size="8"
									font-weight="600"
									text-anchor="middle"
									dominant-baseline="middle"
									transform="rotate({readableAngle},{tx},{ty})"
								>{num}</text>
							{/each}
							<circle cx="100" cy="100" r="19" fill="#1b1d21" stroke={WHEEL_COLORS.accent} stroke-width="1" />
							<circle cx="100" cy="100" r="3" fill={WHEEL_COLORS.accent} />
						</svg>
					</div>
					<div class="pointer absolute left-1/2 top-0 z-10" class:settled={!!lastResult && !isSpinning}>
						<div class="h-0 w-0 border-x-[6px] border-t-[14px] border-x-transparent" style="border-top-color:{WHEEL_COLORS.accent};"></div>
					</div>
				</div>

				<div class="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
					<span class="status-dot h-1.5 w-1.5 rounded-full bg-current" class:active={isSpinning}></span>
					{isSpinning ? 'Wheel in motion' : lastResult ? 'Result locked' : 'Ready to spin'}
				</div>

				<div class="w-full" aria-live="polite">
					{#if lastResult && !isSpinning}
						{@const resultColor = lastResult.color === 'red' ? WHEEL_COLORS.red : lastResult.color === 'green' ? WHEEL_COLORS.green : WHEEL_COLORS.black}
						<div class="result-card {lastResult.won ? 'result-win' : 'result-loss'}">
							<span class="result-number" style="background:{resultColor};">{lastResult.spinResult}</span>
							<div class="min-w-0">
								<p class="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{lastResult.color} pocket</p>
								<p class="truncate text-sm font-semibold">
									{lastResult.won ? `Win · ${lastResult.multiplier}x` : 'No win'}
								</p>
							</div>
							<span
								class="ml-auto shrink-0 font-mono text-sm font-semibold tabular-nums {lastResult.won ? 'text-success' : 'text-destructive'}"
							>
								{lastResult.won ? '+' : '-'}{formatValue(lastResult.won ? lastResult.payout - lastResult.amountWagered : lastResult.amountWagered)}
							</span>
						</div>
					{:else}
						<div class="h-[58px] rounded-md border border-dashed border-border/60"></div>
					{/if}
				</div>
			</div>

			<!-- Controls -->
			<div class="flex min-w-0 flex-col gap-3.5">
				<div>
					<div class="mb-1.5 flex items-baseline justify-between">
						<span class="text-xs font-medium">Bet type</span>
						<span class="text-[10px] text-muted-foreground">Odds shown</span>
					</div>
					<div class="grid grid-cols-5 gap-1.5">
						{#each BET_OPTIONS as opt, i}
							<button
								type="button"
								aria-pressed={selectedBet === opt.id}
								disabled={isSpinning}
								class="bet-cell"
								class:bet-cell-active={selectedBet === opt.id}
								onclick={() => { if (!isSpinning) { selectedBet = opt.id; numberBetInput = ''; haptic.trigger('selection'); } }}
							>
								<span class="flex items-center justify-center gap-1 whitespace-nowrap">
									{#if i < 3}
										<span class="h-2 w-2 shrink-0 rounded-full {opt.colorClass}"></span>
									{/if}
									{opt.label}
								</span>
								<span class="text-[10px] text-muted-foreground">{opt.payout}</span>
							</button>
						{/each}
					</div>
				</div>

				<div class="grid gap-2.5 sm:grid-cols-2">
					<div class="min-w-0">
						<label for="roulette-number" class="mb-1 block text-xs font-medium">
							Number <span class="font-normal text-muted-foreground">0–36 · 25x</span>
						</label>
						<Input
							id="roulette-number"
							type="number"
							min="0"
							max="36"
							placeholder="0–36"
							value={numberBetInput}
							disabled={isSpinning}
							oninput={handleNumberInput}
						/>
						{#if /^\d+$/.test(selectedBet)}
							<p class="mt-1 text-[10px] text-muted-foreground">Selected number: {selectedBet}</p>
						{/if}
					</div>
					<div class="min-w-0">
						<label for="roulette-amount" class="mb-1 block text-xs font-medium">Bet amount</label>
						<Input
							id="roulette-amount"
							type="text"
							inputmode="decimal"
							value={betAmountDisplay}
							oninput={handleBetAmountInput}
							onblur={handleBetAmountBlur}
							disabled={isSpinning}
							placeholder="Enter bet amount"
							class="font-mono"
						/>
						<p class="mt-1 text-[10px] text-muted-foreground">Max {formatValue(MAX_BET_AMOUNT)}</p>
					</div>
				</div>

				<div class="grid grid-cols-4 gap-1.5">
					{#each [0.25, 0.5, 0.75, 1] as pct}
						<button
							type="button"
							class="quick-bet"
							disabled={isSpinning}
							onclick={() => setBetAmount(Math.floor(Math.min(balance, MAX_BET_AMOUNT) * pct))}
						>
							{pct === 1 ? 'Max' : `${pct * 100}%`}
						</button>
					{/each}
				</div>

				<Button class="h-10 w-full text-sm font-semibold" onclick={spin} disabled={!canBet} aria-busy={isSpinning}>
					{isSpinning ? 'Spinning…' : 'Spin'}
				</Button>
			</div>
		</div>
	</CardContent>
</Card>

<style>
	.wheel-disc {
		transition: transform 4s cubic-bezier(0.12, 0.72, 0.1, 1);
		will-change: transform;
	}

	.pointer {
		transform: translateX(-50%);
		transform-origin: 50% 0;
	}

	.pointer.settled {
		animation: pointer-tap 320ms ease-out;
	}

	.status-dot {
		opacity: 0.45;
	}

	.status-dot.active {
		opacity: 1;
		animation: status-breathe 1.2s ease-in-out infinite;
	}

	.result-card {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 58px;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		animation: result-in 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.result-win {
		border-color: color-mix(in srgb, var(--success) 45%, var(--border));
		background: color-mix(in srgb, var(--success) 8%, var(--card));
	}

	.result-loss {
		border-color: color-mix(in srgb, var(--destructive) 35%, var(--border));
		background: color-mix(in srgb, var(--destructive) 6%, var(--card));
	}

	.result-number {
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		flex-shrink: 0;
		border-radius: 0.375rem;
		color: #f5f2ea;
		font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 0.875rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	.bet-cell,
	.quick-bet {
		border: 1px solid var(--border);
		border-radius: 0.375rem;
		background: color-mix(in srgb, var(--muted) 30%, transparent);
		color: var(--foreground);
		transition:
			background-color 140ms ease,
			border-color 140ms ease,
			color 140ms ease;
	}

	.bet-cell {
		display: flex;
		min-width: 0;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 1px;
		height: 2.25rem;
		font-size: 0.6875rem;
		line-height: 1.1;
	}

	.bet-cell:hover:not(:disabled),
	.quick-bet:hover:not(:disabled) {
		background: color-mix(in srgb, var(--muted) 75%, transparent);
	}

	.bet-cell-active {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--primary-foreground);
	}

	.bet-cell-active:hover:not(:disabled) {
		background: var(--primary);
	}

	.bet-cell-active .text-muted-foreground {
		color: color-mix(in srgb, var(--primary-foreground) 60%, transparent);
	}

	.quick-bet {
		height: 2rem;
		font-size: 0.6875rem;
		font-variant-numeric: tabular-nums;
	}

	.bet-cell:disabled,
	.quick-bet:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	@keyframes pointer-tap {
		0%, 100% { transform: translateX(-50%) rotate(0deg); }
		45% { transform: translateX(-50%) rotate(-9deg); }
	}

	@keyframes status-breathe {
		0%, 100% { opacity: 0.45; }
		50% { opacity: 1; }
	}

	@keyframes result-in {
		from { opacity: 0; transform: translateY(4px); }
		to { opacity: 1; transform: translateY(0); }
	}

	@media (prefers-reduced-motion: reduce) {
		.wheel-disc { transition-duration: 0.01ms; }
		.pointer.settled,
		.status-dot.active,
		.result-card { animation: none; }
	}
</style>
