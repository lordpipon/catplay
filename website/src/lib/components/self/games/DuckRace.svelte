<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { translateText } from '$lib/i18n';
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
				toast.error(translateText(data.error || m.failed_to_start_race()));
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
				toast.success(m.your_duck_name_won_payout({ name: DUCKS[data.chosenDuck].name, payout: formatValue(data.payout) }));
			} else {
				playSound('lose', $volumeSettings);
				haptic.trigger('error');
				const winnerName = DUCKS[data.winnerDuck].name;
				toast.error(m.winnername_wins_you_lost_betamount({ winnerName, betAmount: formatValue(betAmount) }));
			}

			racePhase = 'result';
		} catch {
			toast.error(m.failed_to_start_race());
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
	<CardHeader class="card-header">
		<CardTitle class="duck-race-card-title">
			{m.duck_race()}
		</CardTitle>
		<CardDescription>{m.pick_a_duck_the_longer_the()}</CardDescription>
	</CardHeader>
	<CardContent class="duck-race-card-content">
		<div class="track box">
			<div class="bar-7">
				<span>{m.start()}</span>
				<span>{m.finish()}</span>
			</div>

			{#each DUCKS as duck, i}
				{@const pos = duckPositions[i]}
				{@const isSelected = selectedDuck === duck.id}
				{@const isWinner = racePhase === 'result' && result?.winnerDuck === duck.id}
				{@const isLoser = racePhase === 'result' && result !== null && result.winnerDuck !== duck.id}
				{@const progress = duckProgress(pos)}
				<div
					class="duck-lane inline-box-9"
					class:lane-selected={isSelected && racePhase === 'pick'}
					class:lane-winner={isWinner}
					class:lane-dim={isLoser}
				>
					<div class="inline-box-10">
						<span class="dot-2" style="background:{duck.color};"></span>
						<span class="duck-race-copy {isWinner ? 'duck-race-tone-up' : ''}">{duck.name}</span>
					</div>

					<div class="sized-3">
						<div class="lane-guide overlay"></div>
						<div class="finish-line overlay-2"></div>
						{#if pos > 0}
							<div
								class="overlay-3"
								style="left:2%;width:{progress * 0.94}%;background:{duck.color};"
							></div>
						{/if}
						<div
							class="duck overlay-4"
							class:resting={racePhase !== 'racing'}
							style="left:{2 + progress * 0.94}%;"
						>
							<div
								class="duck-chip"
								class:duck-swim={isRacing && isSelected}
								class:duck-winner={isWinner}
							>
								{#if isWinner && result}
									<HugeiconsIcon icon={Award05Icon} class="duck-race-icon" />
								{:else}
									<HugeiconsIcon icon={RubberDuckIcon} class="icon-16" style="color:{duck.color};" />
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
				<div class="bar-8">
					<span class="note-8">
						{result.won ? m.photo_finish() : m.race_complete()}
					</span>
					<span class="copy-8 {result.won ? 'duck-race-tone-up' : 'duck-race-tone-down'}">
						{result.won ? '+' : '-'}{formatValue(result.won ? result.payout : result.amountWagered)}
					</span>
				</div>
				<p class="fine-print-6">
					{m.name_takes_it_at_multiplier_x({ name: DUCKS[result.winnerDuck].name, multiplier: DUCKS[result.winnerDuck].multiplier })}
				</p>
			</div>
		{/if}

		{#if racePhase !== 'result'}
			<div>
				<div class="bar-9">
					<span class="copy-11">{m.pick_your_duck()}</span>
					<span class="note-9">{m.higher_odds_bigger_payout()}</span>
				</div>
				<div class="grid-box-5">
					{#each DUCKS as duck}
						<button
							type="button"
							aria-pressed={selectedDuck === duck.id}
							disabled={racePhase !== 'pick'}
							class="duck-pick"
							class:duck-pick-active={selectedDuck === duck.id}
							onclick={() => selectDuck(duck.id)}
						>
							<HugeiconsIcon icon={RubberDuckIcon} class="icon-20" style="color:{duck.color};" />
							<span class="copy-12">{duck.name}</span>
							<span class="odds note-10">{duck.multiplier}x</span>
						</button>
					{/each}
				</div>
			</div>
		{/if}

		{#if racePhase === 'pick'}
			<div>
				<label for="duck-bet" class="label-2">{m.bet_amount_2()}</label>
				<Input
					id="duck-bet"
					type="text"
					inputmode="decimal"
					value={betAmountDisplay}
					oninput={handleBetAmountInput}
					onblur={handleBetAmountBlur}
					disabled={racePhase !== 'pick'}
					placeholder={m.enter_bet_amount()}
					class="badge"
				/>
				<div class="grid-box-6">
					{#each [{ label: '25%', percent: 0.25 }, { label: '50%', percent: 0.5 }, { label: '75%', percent: 0.75 }, { label: m.max(), percent: 1 }] as preset}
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

			<Button class="duck-race-button" onclick={startRace} disabled={!canBet || isRacing} aria-busy={isRacing}>
				{isRacing ? m.racing() : selectedDuck !== null ? m.bet_on_name({ name: DUCKS[selectedDuck].name }) : m.pick_a_duck_first()}
			</Button>
		{:else if racePhase === 'result'}
			<Button class="duck-race-button" onclick={newRace}>{m.race_again()}</Button>
		{/if}
	</CardContent>
</Card>

<style>
	:global(.duck-race-card-title) {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 1rem;
		line-height: 1.5;
		letter-spacing: -0.025em;
	}

	:global(.duck-race-card-content) {
		padding-top: 0;
	}

	:global(:where(.duck-race-card-content > :not(:last-child))) {
		margin-bottom: 1rem;
	}

	.box {
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		border-color: color-mix(in oklab, var(--border) 70%, transparent);
		background-color: color-mix(in oklab, var(--muted) 25%, transparent);
		padding-inline: 0.75rem;
		padding-block: 0.625rem;
	}

	.bar-7 {
		margin-bottom: 0.5rem;
		display: flex;
		justify-content: space-between;
		padding-right: 2.25rem;
		padding-left: 4rem;
		font-size: 9px;
		letter-spacing: 0.16em;
		color: var(--muted-foreground);
		text-transform: uppercase;
	}

	.inline-box-9 {
		position: relative;
		margin-bottom: 0.25rem;
		display: flex;
		height: 2rem;
		align-items: center;
	}

	.inline-box-9:last-child {
		margin-bottom: 0;
	}

	.inline-box-10 {
		z-index: 10;
		display: flex;
		width: 4rem;
		flex-shrink: 0;
		align-items: center;
		gap: 0.375rem;
		padding-left: 0.25rem;
	}

	.dot-2 {
		height: 0.625rem;
		width: 0.625rem;
		flex-shrink: 0;
		border-radius: 9999px;
		box-shadow: 0 0 0 1px color-mix(in oklab, #000 10%, transparent);
	}

	:global(.duck-race-copy) {
		font-size: 11px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	.sized-3 {
		position: relative;
		height: 100%;
		flex: 1;
	}

	.overlay {
		position: absolute;
		inset-inline: 0.5rem;
		top: 50%;
	}

	.overlay-2 {
		position: absolute;
		top: 0.25rem;
		right: 0.25rem;
		bottom: 0.25rem;
		width: 3px;
	}

	.overlay-3 {
		position: absolute;
		top: 50%;
		height: 2px;
		translate: 0 -50%;
		border-radius: 9999px;
		opacity: 25%;
	}

	.overlay-4 {
		position: absolute;
		top: 50%;
		z-index: 20;
		translate: 0 -50%;
	}

	:global(.duck-race-icon) {
		height: 1rem;
		width: 1rem;
		color: #a3833c;
	}

	.bar-8 {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.note-8 {
		font-size: 10px;
		letter-spacing: 0.14em;
		color: var(--muted-foreground);
		text-transform: uppercase;
	}

	.fine-print-6 {
		margin-top: 0.125rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.bar-9 {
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

	.note-9 {
		font-size: 10px;
		color: var(--muted-foreground);
	}

	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.375rem;
	}

	@media (width >= 40rem) {
		.grid-box-5 {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
	}

	.copy-12 {
		font-size: 11px;
		line-height: 1.25;
		font-weight: 500;
	}

	.note-10 {
		font-size: 10px;
		color: var(--muted-foreground);
		font-variant-numeric: tabular-nums;
	}

	.label-2 {
		margin-bottom: 0.375rem;
		display: block;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 500;
	}

	.grid-box-6 {
		margin-top: 0.375rem;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0.375rem;
	}

	:global(.duck-race-button) {
		height: 2.5rem;
		width: 100%;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
	}

	:global(.duck-race-tone-up) {
		color: var(--success);
	}

	:global(.duck-race-tone-down) {
		color: var(--destructive);
	}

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

	.duck-pick-active .odds {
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
