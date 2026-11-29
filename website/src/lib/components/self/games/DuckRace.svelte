<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '$lib/components/ui/card';
	import { toast } from 'svelte-sonner';
	import { formatValue, playSound } from '$lib/utils';
	import { volumeSettings } from '$lib/stores/volume-settings';
	import { fetchPortfolioSummary } from '$lib/stores/portfolio-data';
	import { haptic } from '$lib/stores/haptics';
	import { DUCKS } from '$lib/arcade/duck-race-data';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { RubberDuckIcon, Award05Icon } from '@hugeicons/core-free-icons';
	import { onDestroy } from 'svelte';

	interface DuckRaceResult {
		won: boolean;
		chosenDuck: number;
		winnerDuck: number;
		finishPositions: number[];
		multiplier: number;
		newBalance: number;
		payout: number;
		amountWagered: number;
	}

	let {
		balance = $bindable(),
		onBalanceUpdate
	}: {
		balance: number;
		onBalanceUpdate?: (newBalance: number) => void;
	} = $props();

	const MAX_BET_AMOUNT = 1000000000000;

	let betAmount = $state(10);
	let betAmountDisplay = $state('10');
	let isRacing = $state(false);
	let selectedDuck = $state<number | null>(null);
	let racePhase = $state<'pick' | 'racing' | 'result'>('pick');
	let duckPositions = $state<number[]>(DUCKS.map(() => 0));
	let result = $state<DuckRaceResult | null>(null);

	let rafId: number | null = null;
	let finishTimer: ReturnType<typeof setTimeout> | null = null;

	let canBet = $derived(
		selectedDuck !== null && betAmount > 0 && betAmount <= balance && betAmount <= MAX_BET_AMOUNT && racePhase === 'pick'
	);

	function setBetAmount(amount: number) {
		const clamped = Math.min(amount, Math.min(balance, MAX_BET_AMOUNT));
		betAmount = clamped;
		betAmountDisplay = clamped.toLocaleString();
	}

	function setBetPercentage(percent: number) {
		const amount = Math.min(balance, MAX_BET_AMOUNT) * percent;
		setBetAmount(Math.floor(amount * 1e8) / 1e8);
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

	function selectDuck(id: number) {
		if (racePhase !== 'pick') return;
		selectedDuck = id;
		haptic.trigger('selection');
	}

	async function startRace() {
		if (!canBet || isRacing || selectedDuck === null) return;
		isRacing = true;
		racePhase = 'racing';
		duckPositions = DUCKS.map(() => 0);
		result = null;

		try {
			const res = await fetch('/api/arcade/duck-race', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ bet: selectedDuck, amount: betAmount })
			});
			const data: DuckRaceResult & { error?: string } = await res.json();
			if (!res.ok) {
				toast.error(data.error || 'Failed to start race');
				isRacing = false;
				racePhase = 'pick';
				return;
			}

			result = data;
			balance = data.newBalance;
			onBalanceUpdate?.(data.newBalance);
			fetchPortfolioSummary();

			await animateRace(data.finishPositions);

			if (data.won) {
				playSound('win', $volumeSettings);
				haptic.trigger('success');
				toast.success(`Your duck ${DUCKS[data.chosenDuck].name} won! +${formatValue(data.payout)}`);
			} else {
				playSound('lose', $volumeSettings);
				haptic.trigger('error');
				const winnerName = DUCKS[data.winnerDuck].name;
				toast.error(`${winnerName} wins! You lost ${formatValue(betAmount)}`);
			}

			racePhase = 'result';
		} catch {
			toast.error('Failed to start race');
			racePhase = 'pick';
		} finally {
			isRacing = false;
		}
	}

	function animateRace(finishPositions: number[]): Promise<void> {
		return new Promise((resolve) => {
			const duration = 3200;
			let startedAt: number | null = null;

			const frame = (now: number) => {
				if (startedAt === null) startedAt = now;
				const t = Math.min((now - startedAt) / duration, 1);
				const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

				duckPositions = DUCKS.map((_, i) => {
					const target = finishPositions[i];
					if (t >= 1) return target;
					// Fixed per-lane surge: keeps the race lively without random backtracking.
					const surge = Math.sin(t * Math.PI) * Math.sin(i * 1.9) * 0.11;
					return Math.max(0, Math.min(target, target * eased + surge));
				});

				if (t < 1) {
					rafId = requestAnimationFrame(frame);
				} else {
					rafId = null;
					duckPositions = [...finishPositions];
					finishTimer = setTimeout(() => {
						finishTimer = null;
						resolve();
					}, 260);
				}
			};

			rafId = requestAnimationFrame(frame);
		});
	}

	onDestroy(() => {
		if (rafId !== null) cancelAnimationFrame(rafId);
		if (finishTimer !== null) clearTimeout(finishTimer);
	});

	function newRace() {
		racePhase = 'pick';
		result = null;
		duckPositions = DUCKS.map(() => 0);
		selectedDuck = null;
	}

	function duckProgress(pos: number): number {
		return Math.max(0, Math.min(100, (pos / 5) * 100));
	}
</script>

<Card>
	<CardHeader class="pb-4">
		<CardTitle class="flex items-center gap-2 text-base tracking-tight">
			<HugeiconsIcon icon={RubberDuckIcon} class="text-muted-foreground h-4 w-4" />
			Duck Race
		</CardTitle>
		<CardDescription>Pick a duck — the longer the odds, the bigger the payout.</CardDescription>
	</CardHeader>
	<CardContent class="space-y-4 pt-0">
		<!-- Track -->
		<div class="track rounded-lg border border-border/70 bg-muted/25 px-3 py-2.5">
			<div class="mb-2 flex justify-between pl-16 pr-9 text-[9px] uppercase tracking-[0.16em] text-muted-foreground/70">
				<span>Start</span>
				<span>Finish</span>
			</div>

			{#each DUCKS as duck, i}
				{@const pos = duckPositions[i]}
				{@const isSelected = selectedDuck === duck.id}
				{@const isWinner = racePhase === 'result' && result?.winnerDuck === duck.id}
				{@const isLoser = racePhase === 'result' && result !== null && result.winnerDuck !== duck.id}
				{@const progress = duckProgress(pos)}
				<div
					class="duck-lane relative mb-1 flex h-8 items-center last:mb-0"
					class:lane-selected={isSelected && racePhase === 'pick'}
					class:lane-winner={isWinner}
					class:lane-dim={isLoser}
				>
					<div class="z-10 flex w-16 shrink-0 items-center gap-1.5 pl-1">
						<span class="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10" style="background:{duck.color};"></span>
						<span class="text-[11px] font-medium tabular-nums {isWinner ? 'text-success' : ''}">{duck.name}</span>
					</div>

					<div class="relative h-full flex-1">
						<div class="lane-guide absolute inset-x-2 top-1/2"></div>
						<div class="finish-line absolute bottom-1 right-1 top-1 w-[3px]"></div>
						{#if pos > 0}
							<div
								class="absolute top-1/2 h-[2px] -translate-y-1/2 rounded-full opacity-25"
								style="left:2%;width:{progress * 0.94}%;background:{duck.color};"
							></div>
						{/if}
						<div
							class="duck absolute top-1/2 z-20 -translate-y-1/2"
							class:resting={racePhase !== 'racing'}
							style="left:{2 + progress * 0.94}%;"
						>
							<div
								class="duck-chip"
								class:duck-swim={isRacing && isSelected}
								class:duck-winner={isWinner}
							>
								{#if isWinner && result}
									<HugeiconsIcon icon={Award05Icon} class="h-4 w-4 text-[#a3833c]" />
								{:else}
									<HugeiconsIcon icon={RubberDuckIcon} class="h-4 w-4" style="color:{duck.color};" />
								{/if}
							</div>
						</div>
					</div>
				</div>
			{/each}
		</div>

		<!-- Result: held back until the finish is visible -->
		{#if result && racePhase === 'result'}
			<div class="result-banner {result.won ? 'result-win' : 'result-loss'}" aria-live="polite">
				<div class="flex items-baseline justify-between gap-3">
					<span class="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
						{result.won ? 'Photo finish' : 'Race complete'}
					</span>
					<span class="font-mono text-sm font-semibold tabular-nums {result.won ? 'text-success' : 'text-destructive'}">
						{result.won ? '+' : '-'}{formatValue(result.won ? result.payout : result.amountWagered)}
					</span>
				</div>
				<p class="mt-0.5 text-xs text-muted-foreground">
					{DUCKS[result.winnerDuck].name} takes it at {DUCKS[result.winnerDuck].multiplier}x
				</p>
			</div>
		{/if}

		<!-- Picker -->
		{#if racePhase !== 'result'}
			<div>
				<div class="mb-1.5 flex items-baseline justify-between">
					<span class="text-xs font-medium">Pick your duck</span>
					<span class="text-[10px] text-muted-foreground">Higher odds, bigger payout</span>
				</div>
				<div class="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
					{#each DUCKS as duck}
						<button
							type="button"
							aria-pressed={selectedDuck === duck.id}
							disabled={racePhase !== 'pick'}
							class="duck-pick"
							class:duck-pick-active={selectedDuck === duck.id}
							onclick={() => selectDuck(duck.id)}
						>
							<HugeiconsIcon icon={RubberDuckIcon} class="h-5 w-5" style="color:{duck.color};" />
							<span class="text-[11px] font-medium leading-tight">{duck.name}</span>
							<span class="font-mono text-[10px] text-muted-foreground">{duck.multiplier}x</span>
						</button>
					{/each}
				</div>
			</div>
		{/if}

		<!-- Bet controls -->
		{#if racePhase === 'pick'}
			<div>
				<label for="duck-bet" class="mb-1.5 block text-xs font-medium">Bet amount</label>
				<Input
					id="duck-bet"
					type="text"
					inputmode="decimal"
					value={betAmountDisplay}
					oninput={handleBetAmountInput}
					onblur={handleBetAmountBlur}
					disabled={racePhase !== 'pick'}
					placeholder="Enter bet amount"
					class="font-mono"
				/>
				<div class="mt-1.5 grid grid-cols-4 gap-1.5">
					{#each [{ label: '25%', percent: 0.25 }, { label: '50%', percent: 0.5 }, { label: '75%', percent: 0.75 }, { label: 'Max', percent: 1 }] as preset}
						<button
							type="button"
							class="quick-bet"
							disabled={racePhase !== 'pick'}
							onclick={() => setBetPercentage(preset.percent)}
						>
							{preset.label}
						</button>
					{/each}
				</div>
			</div>

			<Button class="h-10 w-full text-sm font-semibold" onclick={startRace} disabled={!canBet || isRacing} aria-busy={isRacing}>
				{isRacing ? 'Racing…' : selectedDuck !== null ? `Bet on ${DUCKS[selectedDuck].name}` : 'Pick a duck first'}
			</Button>
		{:else if racePhase === 'result'}
			<Button class="h-10 w-full text-sm font-semibold" onclick={newRace}>Race again</Button>
		{/if}
	</CardContent>
</Card>

<style>
	.duck-lane {
		border-radius: 0.25rem;
		transition:
			background-color 180ms ease,
			opacity 180ms ease;
	}

	.lane-selected {
		background: color-mix(in srgb, var(--primary) 8%, transparent);
		box-shadow: inset 2px 0 0 var(--primary);
	}

	.lane-winner {
		background: color-mix(in srgb, var(--success) 10%, transparent);
		box-shadow: inset 2px 0 0 var(--success);
	}

	.lane-dim {
		opacity: 0.5;
	}

	.lane-guide {
		border-top: 1px dashed color-mix(in srgb, var(--foreground) 14%, transparent);
	}

	.finish-line {
		background-image: repeating-linear-gradient(
			0deg,
			color-mix(in srgb, var(--foreground) 55%, transparent) 0 4px,
			transparent 4px 8px
		);
		opacity: 0.55;
	}

	.duck {
		transition: left 90ms linear;
		will-change: left;
	}

	.duck.resting {
		transition: left 280ms cubic-bezier(0.22, 0.8, 0.25, 1);
	}

	.duck-chip {
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border: 1px solid var(--border);
		border-radius: 9999px;
		background: color-mix(in srgb, var(--card) 92%, transparent);
	}

	.duck-swim {
		animation: swim 560ms ease-in-out infinite alternate;
	}

	.duck-winner {
		border-color: #a3833c;
		background: color-mix(in srgb, #a3833c 12%, var(--card));
	}

	.result-banner {
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		animation: outcome-in 240ms ease-out;
	}

	.result-win {
		border-color: color-mix(in srgb, var(--success) 45%, var(--border));
		background: color-mix(in srgb, var(--success) 8%, var(--card));
	}

	.result-loss {
		border-color: color-mix(in srgb, var(--destructive) 30%, var(--border));
	}

	.duck-pick,
	.quick-bet {
		border: 1px solid var(--border);
		border-radius: 0.375rem;
		background: color-mix(in srgb, var(--muted) 25%, transparent);
		color: var(--foreground);
		transition:
			background-color 140ms ease,
			border-color 140ms ease,
			color 140ms ease;
	}

	.duck-pick {
		display: flex;
		min-width: 0;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: 0.5rem 0.25rem;
	}

	.duck-pick:hover:not(:disabled),
	.quick-bet:hover:not(:disabled) {
		background: color-mix(in srgb, var(--muted) 70%, transparent);
	}

	.duck-pick-active {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--primary-foreground);
	}

	.duck-pick-active:hover:not(:disabled) {
		background: var(--primary);
	}

	.duck-pick-active .text-muted-foreground {
		color: color-mix(in srgb, var(--primary-foreground) 60%, transparent);
	}

	.quick-bet {
		height: 2rem;
		font-size: 0.6875rem;
		font-variant-numeric: tabular-nums;
	}

	.duck-pick:disabled,
	.quick-bet:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	@keyframes swim {
		from { transform: translateY(0) rotate(-2deg); }
		to { transform: translateY(-2px) rotate(2deg); }
	}

	@keyframes outcome-in {
		from { opacity: 0; transform: translateY(4px); }
		to { opacity: 1; transform: translateY(0); }
	}

	@media (prefers-reduced-motion: reduce) {
		.duck,
		.duck-lane { transition: none; }
		.duck-swim,
		.result-banner { animation: none; }
	}
</style>
