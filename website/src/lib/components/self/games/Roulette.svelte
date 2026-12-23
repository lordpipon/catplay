<script lang="ts">
	import { m } from '$lib/paraglide/messages';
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
		{ id: 'red',   label: m.red(),    payout: '1.8x', colorClass: 'roulette-cell' },
		{ id: 'black', label: m.black(),  payout: '1.8x', colorClass: 'roulette-cell-2' },
		{ id: 'green', label: m.green(),  payout: '8x',   colorClass: 'roulette-cell-3' },
		{ id: 'odd',   label: m.odd(),    payout: '1.8x', colorClass: '' },
		{ id: 'even',  label: m.even(),   payout: '1.8x', colorClass: '' },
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
				throw new Error(errorData.error || m.failed_to_place_bet());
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
			toast.error(m.spin_failed(), {
				description: error instanceof Error ? error.message : m.unknown_error_occurred()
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
	<CardHeader class="card-header">
		<CardTitle class="roulette-card-title">{m.roulette()}</CardTitle>
		<CardDescription>{m.red_or_black_pays_1_8x()}</CardDescription>
	</CardHeader>
	<CardContent class="roulette-card-content">
		<div class="grid-box-5">
			<div class="column-3">
				<div class="bar-7">
					<span class="note-8">{m.balance()}</span>
					<span class="copy-8">{formatValue(balance)}</span>
				</div>

				<div class="part-9" style="width:188px;height:188px;">
					<div class="overlay"></div>
					<div class="overlay-2" style="border-color:{WHEEL_COLORS.accent}80;"></div>
					<div
						class="wheel-disc overlay-3"
						style="transform:rotate({wheelRotation}deg);"
					>
						<svg viewBox="0 0 200 200" class="icon-4" aria-hidden="true">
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
					<div class="pointer overlay-4" class:settled={!!lastResult && !isSpinning}>
						<div class="sized-3" style="border-top-color:{WHEEL_COLORS.accent};"></div>
					</div>
				</div>

				<div class="inline-box-9">
					<span class="status-dot dot-2" class:active={isSpinning}></span>
					{isSpinning ? m.wheel_in_motion() : lastResult ? m.result_locked() : m.ready_to_spin()}
				</div>

				<div class="button" aria-live="polite">
					{#if lastResult && !isSpinning}
						{@const resultColor = lastResult.color === 'red' ? WHEEL_COLORS.red : lastResult.color === 'green' ? WHEEL_COLORS.green : WHEEL_COLORS.black}
						<div class="result-card {lastResult.won ? 'result-win' : 'result-loss'}">
							<span class="result-number" style="background:{resultColor};">{lastResult.spinResult}</span>
							<div class="sized-2">
								<p class="note-9">{m.color_pocket({ color: lastResult.color })}</p>
								<p class="ellipsis-4">
									{lastResult.won ? m.win_multiplier_x({ multiplier: lastResult.multiplier }) : m.no_win()}
								</p>
							</div>
							<span
								class="roulette-copy {lastResult.won ? 'roulette-tone-up' : 'roulette-tone-down'}"
							>
								{lastResult.won ? '+' : '-'}{formatValue(lastResult.won ? lastResult.payout - lastResult.amountWagered : lastResult.amountWagered)}
							</span>
						</div>
					{:else}
						<div class="sized-4"></div>
					{/if}
				</div>
			</div>

			<div class="column-4">
				<div>
					<div class="bar-8">
						<span class="copy-11">{m.bet_type()}</span>
						<span class="note-10">{m.odds_shown()}</span>
					</div>
					<div class="grid-box-6">
						{#each BET_OPTIONS as opt, i}
							<button
								type="button"
								aria-pressed={selectedBet === opt.id}
								disabled={isSpinning}
								class="bet-cell"
								class:bet-cell-active={selectedBet === opt.id}
								onclick={() => { if (!isSpinning) { selectedBet = opt.id; numberBetInput = ''; haptic.trigger('selection'); } }}
							>
								<span class="center-3">
									{#if i < 3}
										<span class="roulette-dot {opt.colorClass}"></span>
									{/if}
									{opt.label}
								</span>
								<span class="odds note-10">{opt.payout}</span>
							</button>
						{/each}
					</div>
				</div>

				<div class="grid-box-7">
					<div class="sized-2">
						<label for="roulette-number" class="label-2">
							{m.number()} <span class="note-11">0–36 · 25x</span>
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
							<p class="note-12">{m.selected_number_selectedbet({ selectedBet })}</p>
						{/if}
					</div>
					<div class="sized-2">
						<label for="roulette-amount" class="label-2">{m.bet_amount_2()}</label>
						<Input
							id="roulette-amount"
							type="text"
							inputmode="decimal"
							value={betAmountDisplay}
							oninput={handleBetAmountInput}
							onblur={handleBetAmountBlur}
							disabled={isSpinning}
							placeholder={m.enter_bet_amount()}
							class="badge"
						/>
						<p class="note-12">{m.max_max_bet_amount({ MAX_BET_AMOUNT: formatValue(MAX_BET_AMOUNT) })}</p>
					</div>
				</div>

				<div class="grid-box-8">
					{#each [0.25, 0.5, 0.75, 1] as pct}
						<button
							type="button"
							class="quick-bet"
							disabled={isSpinning}
							onclick={() => setBetAmount(Math.floor(Math.min(balance, MAX_BET_AMOUNT) * pct))}
						>
							{pct === 1 ? m.max() : `${pct * 100}%`}
						</button>
					{/each}
				</div>

				<Button class="roulette-button" onclick={spin} disabled={!canBet} aria-busy={isSpinning}>
					{isSpinning ? m.spinning() : m.spin()}
				</Button>
			</div>
		</div>
	</CardContent>
</Card>

<style>
	:global(.roulette-card-title) {
		font-size: 1rem;
		line-height: 1.5;
		letter-spacing: -0.025em;
	}

	:global(.roulette-card-content) {
		padding-top: 0;
	}

	.grid-box-5 {
		display: grid;
		gap: 1.25rem;
	}

	@media (width >= 48rem) {
		.grid-box-5 {
			grid-template-columns: minmax(0,232px) minmax(0,1fr);
			gap: 1.75rem;
		}
	}

	.column-3 {
		display: flex;
		min-width: 0;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
	}

	.bar-7 {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: space-between;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		border-color: color-mix(in oklab, var(--border) 60%, transparent);
		background-color: color-mix(in oklab, var(--muted) 30%, transparent);
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
	}

	.note-8 {
		font-size: 11px;
		letter-spacing: 0.14em;
		color: var(--muted-foreground);
		text-transform: uppercase;
	}

	.part-9 {
		position: relative;
		flex-shrink: 0;
	}

	.overlay {
		position: absolute;
		inset: 0;
		border-radius: 9999px;
		background-color: #24262b;
		box-shadow: 0 0 0 1px color-mix(in oklab, #fff 10%, transparent);
	}

	.overlay-2 {
		position: absolute;
		inset: 7px;
		border-radius: 9999px;
		border-style: solid;
		border-width: 1px;
	}

	.overlay-3 {
		position: absolute;
		inset: 10px;
		overflow: hidden;
		border-radius: 9999px;
	}

	.icon-4 {
		height: 100%;
		width: 100%;
	}

	.overlay-4 {
		position: absolute;
		top: 0;
		left: 50%;
		z-index: 10;
	}

	.sized-3 {
		height: 0;
		width: 0;
		border-inline-style: solid;
		border-inline-width: 6px;
		border-top-style: solid;
		border-top-width: 14px;
		border-inline-color: transparent;
	}

	.inline-box-9 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 10px;
		letter-spacing: 0.14em;
		color: var(--muted-foreground);
		text-transform: uppercase;
	}

	.dot-2 {
		height: 0.375rem;
		width: 0.375rem;
		border-radius: 9999px;
		background-color: currentcolor;
	}

	.note-9 {
		font-size: 10px;
		letter-spacing: 0.14em;
		color: var(--muted-foreground);
		text-transform: uppercase;
	}

	:global(.roulette-copy) {
		margin-left: auto;
		flex-shrink: 0;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	.sized-4 {
		height: 58px;
		border-radius: var(--radius-md);
		border-width: 1px;
		border-style: dashed;
		border-color: color-mix(in oklab, var(--border) 60%, transparent);
	}

	.column-4 {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 0.875rem;
	}

	.bar-8 {
		margin-bottom: 0.375rem;
		display: flex;
		align-items: baseline;
		justify-content: space-between;
	}

	.copy-11 {
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 500;
	}

	.note-10 {
		font-size: 10px;
		color: var(--muted-foreground);
	}

	.grid-box-6 {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 0.375rem;
	}

	.center-3 {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		white-space: nowrap;
	}

	:global(.roulette-dot) {
		height: 0.5rem;
		width: 0.5rem;
		flex-shrink: 0;
		border-radius: 9999px;
	}

	.grid-box-7 {
		display: grid;
		gap: 0.625rem;
	}

	@media (width >= 40rem) {
		.grid-box-7 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	.label-2 {
		margin-bottom: 0.25rem;
		display: block;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 500;
	}

	.note-11 {
		font-weight: 400;
		color: var(--muted-foreground);
	}

	.note-12 {
		margin-top: 0.25rem;
		font-size: 10px;
		color: var(--muted-foreground);
	}

	.grid-box-8 {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0.375rem;
	}

	:global(.roulette-button) {
		height: 2.5rem;
		width: 100%;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
	}

	:global(.roulette-cell) {
		background-color: #b9463f;
	}

	:global(.roulette-cell-2) {
		background-color: #22242a;
		box-shadow: 0 0 0 1px color-mix(in oklab, #fff 25%, transparent);
	}

	:global(.roulette-cell-3) {
		background-color: #2f6b50;
	}

	:global(.roulette-tone-up) {
		color: var(--success);
	}

	:global(.roulette-tone-down) {
		color: var(--destructive);
	}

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

	.bet-cell-active .odds {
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
