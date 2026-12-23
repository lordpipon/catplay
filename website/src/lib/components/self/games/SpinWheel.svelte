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
	import confetti from 'canvas-confetti';
	import { toast } from 'svelte-sonner';
	import { formatValue, playSound, showConfetti } from '$lib/utils';
	import { volumeSettings } from '$lib/stores/volume-settings';
	import { onMount } from 'svelte';
	import { fetchPortfolioSummary } from '$lib/stores/portfolio-data';
	import { haptic } from '$lib/stores/haptics';

	const SEGMENTS = [
		{ label: '2x',   multiplier: 2,   weight: 30, color: '#3b82f6' },
		{ label: 'LOSE', multiplier: 0,   weight: 25, color: '#ef4444' },
		{ label: '1.5x', multiplier: 1.5, weight: 20, color: '#8b5cf6' },
		{ label: '3x',   multiplier: 3,   weight: 10, color: '#f59e0b' },
		{ label: 'LOSE', multiplier: 0,   weight: 8,  color: '#ef4444' },
		{ label: '5x',   multiplier: 5,   weight: 4,  color: '#10b981' },
		{ label: 'LOSE', multiplier: 0,   weight: 2,  color: '#ef4444' },
		{ label: '25x',  multiplier: 25,  weight: 1,  color: '#f97316' },
	];

	const TOTAL_WEIGHT = SEGMENTS.reduce((s, seg) => s + seg.weight, 0);

	// Precompute segment angles
	interface SegmentAngle {
		label: string;
		multiplier: number;
		color: string;
		weight: number;
		startAngle: number;
		sweepAngle: number;
		midAngle: number;
	}

	let cumulativeAngle = 0;
	const segmentAngles: SegmentAngle[] = SEGMENTS.map((seg) => {
		const sweep = (seg.weight / TOTAL_WEIGHT) * 360;
		const s: SegmentAngle = {
			...seg,
			startAngle: cumulativeAngle,
			sweepAngle: sweep,
			midAngle: cumulativeAngle + sweep / 2
		};
		cumulativeAngle += sweep;
		return s;
	});

	interface SpinResult {
		won: boolean;
		segmentIndex: number;
		segment: { label: string; multiplier: number; color: string };
		newBalance: number;
		payout: number;
		amountWagered: number;
	}

	const MAX_BET_AMOUNT = 1000000000000;

	let {
		balance = $bindable(),
		onBalanceUpdate
	}: {
		balance: number;
		onBalanceUpdate?: (newBalance: number) => void;
	} = $props();

	let betAmount = $state(10);
	let betAmountDisplay = $state('10');
	let isSpinning = $state(false);
	let lastResult = $state<SpinResult | null>(null);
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

	function polarToCart(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
		const rad = (angleDeg - 90) * Math.PI / 180;
		return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
	}

	function describeArc(cx: number, cy: number, r: number, startDeg: number, sweepDeg: number): string {
		const start = polarToCart(cx, cy, r, startDeg);
		const end = polarToCart(cx, cy, r, startDeg + sweepDeg);
		const largeArc = sweepDeg > 180 ? 1 : 0;
		return `M${cx},${cy} L${start.x},${start.y} A${r},${r} 0 ${largeArc} 1 ${end.x},${end.y} Z`;
	}

	async function spin() {
		if (!canBet) return;
		isSpinning = true;
		lastResult = null;
		playSound('click');

		try {
			const response = await fetch('/api/arcade/spinwheel', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ amount: betAmount })
			});

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || m.failed_to_place_bet());
			}

			const resultData: SpinResult = await response.json();

			// Rotate so winning segment lands at top pointer
			const seg = segmentAngles[resultData.segmentIndex];
			const targetAngle = seg.startAngle + seg.sweepAngle / 2;
			const spins = 5 * 360;
			const correction = (360 - targetAngle) % 360;
			wheelRotation += spins + correction;

			setTimeout(() => {
				balance = resultData.newBalance;
				lastResult = resultData;
				onBalanceUpdate?.(resultData.newBalance);
				isSpinning = false;

				if (resultData.won) {
					haptic.trigger('success');
					showConfetti(confetti);
				} else {
					haptic.trigger('error');
					playSound('lose');
				}
			}, 4500);
		} catch (error) {
			console.error('SpinWheel error:', error);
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
	<CardHeader>
		<CardTitle>{m.spin_wheel()}</CardTitle>
		<CardDescription>{m.spin_and_win_up_to_25x()}</CardDescription>
	</CardHeader>
	<CardContent>
		<div class="grid-box-3">
			<div class="spin-wheel-column">
				<div class="part-2">
					<p class="note">{m.balance()}</p>
					<p class="figure-2">{formatValue(balance)}</p>
				</div>

				<div class="center-3" style="width:240px;height:240px;">
					<div class="overlay" style="transform:translateX(-50%) translateY(-4px);">
						<div class="sized-3" style="border-left:8px solid transparent;border-right:8px solid transparent;border-top:18px solid #fbbf24;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.5));"></div>
					</div>

					<div style="width:230px;height:230px;transition:transform 4.5s cubic-bezier(0.17,0.67,0.12,0.99);transform:rotate({wheelRotation}deg);">
						<svg viewBox="0 0 200 200" width="230" height="230">
							{#each segmentAngles as seg}
								{@const mid = polarToCart(100, 100, 68, seg.midAngle)}
								<path
									d={describeArc(100, 100, 98, seg.startAngle, seg.sweepAngle)}
									fill={seg.color}
									stroke="#1c1917"
									stroke-width="1"
								/>
								<text
									x={mid.x}
									y={mid.y}
									fill="white"
									font-size={seg.label.length > 3 ? '9' : '11'}
									font-weight="bold"
									text-anchor="middle"
									dominant-baseline="middle"
									transform="rotate({seg.midAngle},{mid.x},{mid.y})"
								>{seg.label}</text>
							{/each}
							<circle cx="100" cy="100" r="14" fill="#1c1917" stroke="#f5f5f5" stroke-width="1.5"/>
							<circle cx="100" cy="100" r="5" fill="#fbbf24"/>
						</svg>
					</div>

					<div class="overlay-2"></div>
				</div>

				<div class="button">
					<p class="fine-print-6">{m.odds()}</p>
					<div class="grid-box-5">
						{#each [{ label: '2x', color: '#3b82f6', chance: 30 }, { label: 'LOSE', color: '#ef4444', chance: 35 }, { label: '1.5x', color: '#8b5cf6', chance: 20 }, { label: '3x', color: '#f59e0b', chance: 10 }, { label: '5x', color: '#10b981', chance: 4 }, { label: '25x', color: '#f97316', chance: 1 }] as item}
							<div class="spaced-5" style="background:{item.color}20;border:1px solid {item.color}40;">
								<div class="copy-4" style="color:{item.color}">{item.label}</div>
								<div class="tone-muted">{item.chance}%</div>
							</div>
						{/each}
					</div>
				</div>

				<div class="center-4">
					{#if lastResult && !isSpinning}
						<div class="box" style="background:{lastResult.segment.color}20;border-color:{lastResult.segment.color}40;">
							<p class="figure-3" style="color:{lastResult.segment.color}">{lastResult.segment.label}</p>
							{#if lastResult.won}
								<p class="copy-11">+{formatValue(lastResult.payout - lastResult.amountWagered)}</p>
							{:else}
								<p class="copy-12">-{formatValue(lastResult.amountWagered)}</p>
							{/if}
						</div>
					{/if}
				</div>
			</div>

			<div class="spin-wheel-column-2">
				<div>
					<label class="label">{m.bet_amount()}</label>
					<Input
						type="text"
						value={betAmountDisplay}
						oninput={handleBetAmountInput}
						onblur={handleBetAmountBlur}
						disabled={isSpinning}
						placeholder={m.enter_bet_amount()}
					/>
					<p class="fine-print-3">{m.max_bet_max_bet_amount({ MAX_BET_AMOUNT: MAX_BET_AMOUNT.toLocaleString() })}</p>
				</div>

				<div class="grid-box">
					{#each [0.25, 0.5, 0.75, 1] as pct}
						<Button size="sm" variant="outline" disabled={isSpinning} onclick={() => setBetAmount(Math.floor(Math.min(balance, MAX_BET_AMOUNT) * pct))}>
							{pct === 1 ? m.max() : `${pct * 100}%`}
						</Button>
					{/each}
				</div>

				<div class="spin-wheel-stack">
					<p class="copy-13">{m.payouts()}</p>
					{#each [{ label: '2x', color: '#3b82f6', chance: 30 }, { label: '1.5x', color: '#8b5cf6', chance: 20 }, { label: '3x', color: '#f59e0b', chance: 10 }, { label: '5x', color: '#10b981', chance: 4 }, { label: '25x', color: '#f97316', chance: 1 }, { label: 'LOSE', color: '#ef4444', chance: 35 }] as item}
						<div class="bar-7">
							<span class="inline-box-9">
								<span class="dot-2" style="background:{item.color}"></span>
								{item.label}
							</span>
							<span class="tone-muted">{m.chance_chance({ chance: item.chance })}</span>
						</div>
					{/each}
				</div>

				<Button class="spin-wheel-button" onclick={spin} disabled={!canBet}>
					{isSpinning ? m.spinning_2() : m.spin_2()}
				</Button>
			</div>
		</div>
	</CardContent>
</Card>

<style>
	:global(.spin-wheel-column) {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	:global(:where(.spin-wheel-column > :not(:last-child))) {
		margin-bottom: 1rem;
	}

	.center-3 {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.overlay {
		position: absolute;
		top: 0;
		left: 50%;
		z-index: 20;
	}

	.sized-3 {
		height: 0;
		width: 0;
	}

	.overlay-2 {
		pointer-events: none;
		position: absolute;
		inset: 0;
		border-radius: 9999px;
		border-style: solid;
		border-width: 4px;
		border-color: oklch(68.1% 0.162 75.834);
	}

	.fine-print-6 {
		margin-bottom: 0.5rem;
		text-align: center;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0.25rem;
		text-align: center;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.spaced-5 {
		border-radius: 0.25rem;
		padding: 0.25rem;
	}

	.center-4 {
		display: flex;
		min-height: 56px;
		width: 100%;
		align-items: center;
		justify-content: center;
		text-align: center;
	}

	.box {
		width: 100%;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding: 0.75rem;
	}

	.copy-11 {
		font-size: 0.875rem;
		line-height: 1.4286;
		color: oklch(72.3% 0.219 149.579);
	}

	.copy-12 {
		font-size: 0.875rem;
		line-height: 1.4286;
		color: oklch(63.7% 0.237 25.331);
	}

	:global(.spin-wheel-column-2) {
		display: flex;
		flex-direction: column;
		justify-content: center;
	}

	:global(:where(.spin-wheel-column-2 > :not(:last-child))) {
		margin-bottom: 1rem;
	}

	:global(.spin-wheel-stack) {
		border-radius: var(--radius);
		background-color: color-mix(in oklab, var(--muted) 30%, transparent);
		padding: 0.75rem;
	}

	:global(:where(.spin-wheel-stack > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	.copy-13 {
		margin-bottom: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
	}

	.bar-7 {
		display: flex;
		justify-content: space-between;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.inline-box-9 {
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}

	.dot-2 {
		display: inline-block;
		height: 0.5rem;
		width: 0.5rem;
		border-radius: 9999px;
	}

	:global(.spin-wheel-button) {
		height: 3.5rem;
		width: 100%;
		font-size: 1.25rem;
		line-height: 1.4;
	}
</style>
