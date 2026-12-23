<script lang="ts">
	import { translateText } from '$lib/i18n';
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
	import confetti from 'canvas-confetti';
	import { toast } from 'svelte-sonner';
	import { formatValue, playSound, showConfetti, showSchoolPrideCannons } from '$lib/utils';
	import { volumeSettings } from '$lib/stores/volume-settings';
	import { onMount } from 'svelte';
	import { fetchPortfolioSummary } from '$lib/stores/portfolio-data';
	import { haptic } from '$lib/stores/haptics';

	interface SlotsResult {
		won: boolean;
		symbols: string[];
		newBalance: number;
		payout: number;
		amountWagered: number;
		winType?: string;
	}

	let {
		balance = $bindable(),
		onBalanceUpdate
	}: {
		balance: number;
		onBalanceUpdate?: (newBalance: number) => void;
	} = $props();

	const symbols = [
		'bliptext',
		'bussin',
		'griddycode',
		'lyntr',
		'subterfuge',
		'twoblade',
		'wattesigma',
		'webx'
	];

	const BASE_SPINS_PER_REEL = [8, 10, 12];
	const NUM_RENDERED_CYCLES = Math.max(...BASE_SPINS_PER_REEL) + 3;
	const MAX_BET_AMOUNT = 1000000000000;

	let betAmount = $state(10);
	let betAmountDisplay = $state('10');
	let isSpinning = $state(false);

	const createReelStrip = () => {
		const strip = [];
		for (let i = 0; i < 5; i++) {
			const shuffled = [...symbols].sort(() => Math.random() - 0.5);
			strip.push(...shuffled);
		}
		return strip;
	};

	let reelSymbols = $state([createReelStrip(), createReelStrip(), createReelStrip()]);

	let reelPositions = $state([0, 0, 0]);
	let lastResult = $state<SlotsResult | null>(null);

	let displayedSymbols = $state(
		reelSymbols.map((reel_cycle_data) => {
			return reel_cycle_data[1];
		})
	);

	let canBet = $derived(
		betAmount > 0 && betAmount <= balance && betAmount <= MAX_BET_AMOUNT && !isSpinning
	);

	function setBetAmount(amount: number) {
		const clampedAmount = Math.min(amount, Math.min(balance, MAX_BET_AMOUNT));
		if (clampedAmount >= 0) {
			betAmount = clampedAmount;
			betAmountDisplay = clampedAmount.toLocaleString();
		}
	}

	function handleBetAmountInput(event: Event) {
		const target = event.target as HTMLInputElement;
		const value = target.value.replace(/,/g, '');
		const numValue = parseFloat(value) || 0;
		const clampedValue = Math.min(numValue, Math.min(balance, MAX_BET_AMOUNT));

		betAmount = clampedValue;
		betAmountDisplay = target.value;
	}

	function handleBetAmountBlur() {
		betAmountDisplay = betAmount.toLocaleString();
	}

	async function spin() {
		if (!canBet) return;

		isSpinning = true;
		lastResult = null;

		playSound('background');

		const spinStartOffsets = [
			Math.random() * 60 - 30,
			Math.random() * 60 - 30,
			Math.random() * 60 - 30
		];

		reelPositions = reelPositions.map((pos, i) => pos + spinStartOffsets[i]);

		try {
			const response = await fetch('/api/arcade/slots', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					amount: betAmount
				})
			});

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || m.failed_to_place_bet());
			}

			const result: SlotsResult = await response.json();

			const targetIndices = result.symbols.map((symbol, reelIndex) => {
				const indices = reelSymbols[reelIndex]
					.map((s, i) => (s === symbol ? i : -1))
					.filter((i) => i !== -1);
				return indices[Math.floor(Math.random() * indices.length)];
			});

			const spinDurations = [2000, 2500, 3000];

			targetIndices.forEach((targetIndex, i) => {
				const symbolHeight = 60;

				const targetPosition = 60 - targetIndex * symbolHeight;
				const logicalCyclePixelHeight = reelSymbols[i].length * symbolHeight;

				const fullRotations = BASE_SPINS_PER_REEL[i] * logicalCyclePixelHeight;

				reelPositions[i] = targetPosition - fullRotations;

				setTimeout(() => {
					playSound('click');
				}, spinDurations[i]);
			});

			const maxDuration = Math.max(...spinDurations);

			setTimeout(() => {
				balance = result.newBalance;
				lastResult = result;
				onBalanceUpdate?.(result.newBalance);

				if (result.won) {
					haptic.trigger('success');
					if (result.winType === '3 OF A KIND') {
						showSchoolPrideCannons(confetti);
						showConfetti(confetti);
					} else {
						showConfetti(confetti);
					}
				} else {
					haptic.trigger('error');
					playSound('lose');
				}

				isSpinning = false;

				reelPositions = reelPositions.map((pos, i) => {
					const symbolHeight = 60;
					const logicalReelCycleLength = reelSymbols[i].length;
					const logicalCyclePixelHeight = logicalReelCycleLength * symbolHeight;
					const normalized = pos % logicalCyclePixelHeight;
					return normalized > 0 ? normalized - logicalCyclePixelHeight : normalized;
				});
			}, maxDuration + 200);
		} catch (error) {
			console.error('Slots error:', error);
			haptic.trigger('error');
			toast.error(m.bet_failed(), {
				description: error instanceof Error ? error.message : m.unknown_error_occurred()
			});
			isSpinning = false;
		}
	}

	function getVisibleSymbolIndex(position: number, logicalReelCycleLength: number): number {
		const symbolHeight = 60;
		let index = Math.round(1 - position / symbolHeight);
		index = ((index % logicalReelCycleLength) + logicalReelCycleLength) % logicalReelCycleLength;
		return index;
	}

	$effect(() => {
		if (!isSpinning) {
			const newDisplayedSymbols = reelSymbols.map((logicalCycle, i) => {
				const index = getVisibleSymbolIndex(reelPositions[i], logicalCycle.length);
				return logicalCycle[index];
			});

			if (!lastResult) {
				displayedSymbols = newDisplayedSymbols;
			}
		}
	});

	// Dynmaically fetch the correct balance.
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
	<CardHeader>
		<CardTitle>{m.slots()}</CardTitle>
		<CardDescription>{m.match_3_symbols_to_win_big()}</CardDescription>
	</CardHeader>
	<CardContent>
		<div class="grid-box-3">
			<div class="column">
				<div class="part-2">
					<p class="note">{m.balance()}</p>
					<p class="figure-2">{formatValue(balance)}</p>
				</div>

				<div class="slots-machine">
					<div class="slots-container">
						{#each reelSymbols as logicalCycleData, reelIndex}
							<div class="reel">
								<div
									class="reel-strip"
									style="transform: translateY({reelPositions[
										reelIndex
									]}px); transition: {isSpinning
										? `transform ${2 + reelIndex * 0.5}s cubic-bezier(0.17, 0.67, 0.16, 0.99)`
										: 'none'};"
								>
									{#each Array(NUM_RENDERED_CYCLES) as _, cycleInstanceIndex}
										{#each logicalCycleData as symbol, symbolIndexInCycle}
											<div class="symbol">
												<img src="/facedev/avif/{symbol}.avif" alt={symbol} class="symbol-image" />
											</div>
										{/each}
									{/each}
								</div>
							</div>
						{/each}
					</div>
					<div class="payline"></div>
				</div>

				<div class="center-2">
					{#if lastResult && !isSpinning}
						<div class="spaced-4">
							{#if lastResult.won}
								<p class="copy-6">
									{m.win_wintype({ winType: translateText(lastResult.winType ?? '') })}
								</p>
								<p class="title">
									{m.won_payout({ payout: formatValue(lastResult.payout) })}
								</p>
							{:else}
								<p class="copy-9">{m.no_match()}</p>
								<p class="title">
									{m.lost_amountwagered({ amountWagered: formatValue(lastResult.amountWagered) })}
								</p>
							{/if}
						</div>
					{/if}
				</div>
			</div>

			<div class="card-content-2">
				<div>
					<div class="label">{m.paytable()}</div>
					<div class="slots-stack">
						<div class="bar-2">
							<span>{m.n_3_same_symbols()}</span>
							<span class="tone-up">5x</span>
						</div>
						<div class="bar-2">
							<span>{m.n_2_same_symbols()}</span>
							<span class="tone-up">2x</span>
						</div>
					</div>
				</div>

				<div>
					<label for="bet-amount" class="label">{m.bet_amount()}</label>
					<Input
						id="bet-amount"
						type="text"
						inputmode="decimal"
						value={betAmountDisplay}
						oninput={handleBetAmountInput}
						onkeydown={(event: KeyboardEvent) => {
							if (event.key === 'Enter') spin();
						}}
						onblur={handleBetAmountBlur}
						disabled={isSpinning}
						placeholder={m.enter_bet_amount()}
					/>
					<p class="fine-print-3">
						{m.max_bet_max_bet_amount({ MAX_BET_AMOUNT: MAX_BET_AMOUNT.toLocaleString() })}
					</p>
				</div>

				<div>
					<div class="grid-box">
						<Button
							size="sm"
							variant="outline"
							onclick={() => setBetAmount(Math.floor(Math.min(balance, MAX_BET_AMOUNT) * 0.25))}
							disabled={isSpinning}>25%</Button
						>
						<Button
							size="sm"
							variant="outline"
							onclick={() => setBetAmount(Math.floor(Math.min(balance, MAX_BET_AMOUNT) * 0.5))}
							disabled={isSpinning}>50%</Button
						>
						<Button
							size="sm"
							variant="outline"
							onclick={() => setBetAmount(Math.floor(Math.min(balance, MAX_BET_AMOUNT) * 0.75))}
							disabled={isSpinning}>75%</Button
						>
						<Button
							size="sm"
							variant="outline"
							onclick={() => setBetAmount(Math.floor(Math.min(balance, MAX_BET_AMOUNT)))}
							disabled={isSpinning}>{m.max()}</Button
						>
					</div>
				</div>

				<Button class="button-2" onclick={spin} disabled={!canBet}>
					{isSpinning ? m.spinning_2() : m.spin()}
				</Button>
			</div>
		</div>
	</CardContent>
</Card>

<style>
	:global(.slots-stack) {
		border-radius: var(--radius);
		background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		padding: 0.75rem;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	:global(:where(.slots-stack > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	.slots-machine {
		position: relative;
		background: var(--card);
	}

	.slots-container {
		display: flex;
		gap: 4px;
		background: var(--muted);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 8px;
		position: relative;
		overflow: hidden;
		height: 198px;
	}

	.reel {
		flex: 1;
		background: var(--card);
		border: 1px solid var(--border);
		border-radius: calc(var(--radius) - 2px);
		overflow: hidden;
		position: relative;
	}

	.reel::before,
	.reel::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		height: 60px;
		z-index: 5;
		pointer-events: none;
	}

	.reel::before {
		top: 0;
		background: linear-gradient(to bottom, rgba(0, 0, 0, 0.2), transparent);
	}

	.reel::after {
		bottom: 0;
		background: linear-gradient(to top, rgba(0, 0, 0, 0.2), transparent);
	}

	.reel-strip {
		display: flex;
		flex-direction: column;
		will-change: transform;
	}

	.symbol {
		height: 60px;
		display: flex;
		align-items: center;
		justify-content: center;
		border-bottom: 1px solid var(--border);
		flex-shrink: 0;
		background: var(--card);
	}

	.symbol:last-child {
		border-bottom: none;
	}

	.symbol-image {
		width: 40px;
		height: 40px;
		object-fit: contain;
	}

	.payline {
		position: absolute;
		top: 50%;
		left: 8px;
		right: 8px;
		height: 2px;
		background: linear-gradient(90deg, transparent, var(--primary), transparent);
		transform: translateY(-1px);
		pointer-events: none;
		z-index: 10;
	}

	.payline::before,
	.payline::after {
		content: '';
		position: absolute;
		top: -4px;
		width: 8px;
		height: 10px;
		background: var(--primary);
		clip-path: polygon(0 0, 100% 50%, 0 100%);
	}

	.payline::before {
		left: -4px;
	}

	.payline::after {
		right: -4px;
		transform: rotate(180deg);
	}
</style>
