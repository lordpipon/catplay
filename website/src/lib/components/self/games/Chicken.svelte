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
	import { haptic } from '$lib/stores/haptics';
	import { fetchPortfolioSummary } from '$lib/stores/portfolio-data';
	import { volumeSettings } from '$lib/stores/volume-settings';

	interface StepResult {
		hitCar: boolean;
		currentLane?: number;
		currentMultiplier?: number;
		carLane?: number;
		allCarLanes?: boolean[];
		newBalance?: number;
		status: string;
		payout?: number;
	}

	const DIFFICULTIES = [
		{ id: 'easy', label: 'Easy', lanes: 24, max: '1.87x', colorClass: 'bg-[#3f7d5a]' },
		{ id: 'medium', label: 'Medium', lanes: 18, max: '6.07x', colorClass: 'bg-[#a3833c]' },
		{ id: 'hard', label: 'Hard', lanes: 14, max: '22.74x', colorClass: 'bg-[#a65f3c]' },
		{ id: 'extreme', label: 'Extreme', lanes: 10, max: '59.35x', colorClass: 'bg-[#a44643]' }
	];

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
	let difficulty = $state('medium');
	let phase = $state<'idle' | 'playing' | 'dead' | 'won'>('idle');
	let sessionToken = $state<string | null>(null);
	let lanes = $state(18);
	let currentLane = $state(0);
	let currentMultiplier = $state(1);
	let revealedCars = $state<boolean[]>([]);
	let deadLane = $state(-1);
	let busy = $state(false);
	let lastWin = $state<{ mult: number; payout: number } | null>(null);

	let canBet = $derived(
		betAmount > 0 && betAmount <= balance && betAmount <= MAX_BET_AMOUNT && phase === 'idle'
	);
	let nextMultiplier = $derived(currentMultiplier * (difficulty === 'easy' ? 1.031 : difficulty === 'medium' ? 1.111 : difficulty === 'hard' ? 1.25 : 1.515));
	let chickenVisible = $derived(phase === 'playing' || lastWin !== null || deadLane >= 0);
	let chickenBottom = $derived(((currentLane + 0.5) / lanes) * 100);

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

	async function startGame() {
		if (!canBet || busy) return;
		busy = true;
		try {
			const res = await fetch('/api/arcade/chicken/start', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ betAmount, difficulty })
			});
			const data = await res.json();
			if (!res.ok) throw new Error(data.error || 'Failed to start game');

			sessionToken = data.sessionToken;
			balance = data.newBalance;
			lanes = data.lanes;
			currentLane = 0;
			currentMultiplier = 1;
			revealedCars = [];
			deadLane = -1;
			lastWin = null;
			onBalanceUpdate?.(data.newBalance);
			haptic.trigger('selection');
			phase = 'playing';
		} catch (error) {
			toast.error(error instanceof Error ? error.message : 'Failed to start game');
		} finally {
			busy = false;
		}
	}

	async function step() {
		if (phase !== 'playing' || busy || !sessionToken) return;
		busy = true;
		try {
			const res = await fetch('/api/arcade/chicken/step', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ sessionToken })
			});
			const data: StepResult & { error?: string } = await res.json();
			if (!res.ok) throw new Error((data as any).error || 'Step failed');

			if (data.hitCar) {
				deadLane = data.carLane ?? currentLane;
				revealedCars = data.allCarLanes ?? [];
				balance = data.newBalance ?? balance;
				onBalanceUpdate?.(balance);
				fetchPortfolioSummary();
				playSound('lose', $volumeSettings);
				haptic.trigger('error');
				toast.error('Splat! The chicken got hit.');
				endGame();
			} else {
				currentLane = data.currentLane ?? currentLane + 1;
				currentMultiplier = data.currentMultiplier ?? currentMultiplier;
				revealedCars = [...revealedCars];
				revealedCars[currentLane - 1] = false;
				haptic.trigger('success');
				playSound('click', $volumeSettings);

				if (data.status === 'won') {
					balance = data.newBalance ?? balance;
					onBalanceUpdate?.(balance);
					fetchPortfolioSummary();
					lastWin = { mult: currentMultiplier, payout: data.payout ?? 0 };
					playSound('win', $volumeSettings);
					toast.success(`Crossed the road! ${currentMultiplier.toFixed(2)}x`);
					endGame();
				}
			}
		} catch (error) {
			toast.error(error instanceof Error ? error.message : 'Step failed');
			endGame();
		} finally {
			busy = false;
		}
	}

	async function cashOut() {
		if (phase !== 'playing' || busy || !sessionToken || currentLane === 0) return;
		busy = true;
		try {
			const res = await fetch('/api/arcade/chicken/cashout', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ sessionToken })
			});
			const data = await res.json();
			if (!res.ok) throw new Error(data.error || 'Cashout failed');

			balance = data.newBalance;
			onBalanceUpdate?.(data.newBalance);
			fetchPortfolioSummary();
			lastWin = { mult: data.multiplier, payout: data.payout };
			revealedCars = data.allCarLanes ?? [];
			playSound('win', $volumeSettings);
			haptic.trigger('success');
			toast.success(`Cashed out ${data.multiplier.toFixed(2)}x — +${formatValue(data.payout - betAmount)}`);
			endGame();
		} catch (error) {
			toast.error(error instanceof Error ? error.message : 'Cashout failed');
		} finally {
			busy = false;
		}
	}

	function endGame() {
		sessionToken = null;
		phase = 'idle';
	}
</script>

<Card>
	<CardHeader class="pb-4">
		<CardTitle class="text-base tracking-tight">Chicken Road</CardTitle>
		<CardDescription>Cross a lane to multiply your bet. Cash out before a car gets you.</CardDescription>
	</CardHeader>
	<CardContent class="pt-0">
		<div class="grid gap-5 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] lg:gap-6">
			<!-- Road -->
			<div class="flex min-w-0 flex-col gap-2.5">
				<div class="flex items-center justify-between gap-4 rounded-md border border-border/60 bg-muted/30 px-3 py-2">
					<div>
						<p class="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Lane</p>
						<p class="font-mono text-sm font-semibold tabular-nums">
							{currentLane}<span class="text-muted-foreground/60">/{lanes}</span>
						</p>
					</div>
					<span class="h-8 w-px bg-border/70"></span>
					<div class="text-right">
						<p class="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Multiplier</p>
						<p class="font-mono text-sm font-semibold tabular-nums text-success">
							{currentMultiplier.toFixed(2)}x
							{#if phase === 'playing'}
								<span class="text-[10px] font-normal text-muted-foreground">→ {nextMultiplier.toFixed(2)}x</span>
							{/if}
						</p>
					</div>
				</div>

				<div
					class="road relative overflow-hidden rounded-lg border border-border/70 bg-muted/20 p-1.5"
					style="height:{Math.max(300, lanes * 17)}px;"
				>
					<span class="pointer-events-none absolute bottom-2 left-3 z-10 text-[9px] uppercase tracking-[0.16em] text-muted-foreground/60">Start</span>
					<span class="pointer-events-none absolute right-3 top-2 z-10 text-[9px] uppercase tracking-[0.16em] text-muted-foreground/60">Safe</span>

					<div class="flex h-full flex-col-reverse gap-[2px]">
						{#each Array(lanes) as _, i}
							{@const isCurrent = phase === 'playing' && i === currentLane}
							{@const isDead = i === deadLane}
							{@const showCar = isDead || (revealedCars.length > 0 && revealedCars[i])}
							{@const passed = i < currentLane}
							<div
								class="lane relative min-h-0 flex-1 rounded-[3px]"
								class:lane-current={isCurrent}
								class:lane-hit={isDead}
							>
								<span class="absolute left-2 top-1/2 -translate-y-1/2 font-mono text-[9px] tabular-nums text-muted-foreground/45">
									{String(i + 1).padStart(2, '0')}
								</span>
								{#if passed}
									<span class="absolute inset-y-1 left-0 w-[2px] rounded-full bg-success/45"></span>
								{/if}
								{#if showCar && !(phase === 'playing' && !isDead)}
									<div class="absolute right-3 top-1/2 -translate-y-1/2">
										<div class="car-body" class:car-hit={isDead}>
											<svg width="34" height="18" viewBox="0 0 34 18" aria-hidden="true">
												<rect x="2" y="4" width="24" height="9" rx="3" fill={isDead ? '#a44643' : '#4b5563'} />
												<path d="M26 7 l6 3 v3 h-6 z" fill={isDead ? '#a44643' : '#4b5563'} />
												<rect x="27" y="7.5" width="4" height="2.5" rx="0.5" fill="#bae6fd" />
												<circle cx="8" cy="14" r="3" fill="#18181b" />
												<circle cx="8" cy="14" r="1.2" fill="#a1a1aa" />
												<circle cx="24" cy="14" r="3" fill="#18181b" />
												<circle cx="24" cy="14" r="1.2" fill="#a1a1aa" />
											</svg>
										</div>
									</div>
								{/if}
							</div>
						{/each}
					</div>

					{#if chickenVisible}
						<div class="chicken pointer-events-none absolute left-8 z-20" style="bottom:{chickenBottom}%;">
							<div class="chicken-chip" class:chicken-hit={deadLane >= 0 && lastWin === null}>
								<svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true">
									<ellipse cx="12" cy="14" rx="8" ry="7" fill="#fafafa" />
									<circle cx="17" cy="9" r="5" fill="#fafafa" />
									<polygon points="21.5,8 25,9.5 21.5,11" fill="#d97735" />
									<circle cx="18.5" cy="8" r="1" fill="#111" />
									<path d="M11 4 q1 -3 3 -1 l1 -2 q2 1 1 3 z" fill="#b9463f" />
									<path d="M9 20 l-1.5 3 M13 20 l0.5 3" stroke="#a3833c" stroke-width="1.6" />
								</svg>
							</div>
						</div>
					{/if}
				</div>

				<div aria-live="polite">
					{#if lastWin}
						<div class="outcome outcome-win">
							<p class="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Crossed {currentLane} lanes</p>
							<p class="text-sm font-semibold text-success">
								{lastWin.mult.toFixed(2)}x · +{formatValue(lastWin.payout - betAmount)}
							</p>
						</div>
					{:else if deadLane >= 0}
						<div class="outcome outcome-loss">
							<p class="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Hit on lane {deadLane + 1}</p>
							<p class="text-sm font-semibold text-destructive">Run over · -{formatValue(betAmount)}</p>
						</div>
					{/if}
				</div>
			</div>

			<!-- Controls -->
			<div class="flex min-w-0 flex-col gap-4">
				<div>
					<div class="mb-1.5 text-xs font-medium">Difficulty</div>
					<div class="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
						{#each DIFFICULTIES as d}
							<button
								type="button"
								aria-pressed={difficulty === d.id}
								disabled={phase === 'playing'}
								class="choice-cell"
								class:choice-cell-active={difficulty === d.id}
								onclick={() => {
									difficulty = d.id;
									lanes = d.lanes;
									haptic.trigger('selection');
								}}
							>
								<span class="flex items-center justify-center gap-1.5 whitespace-nowrap">
									<span class="h-2 w-2 shrink-0 rounded-full {d.colorClass}"></span>
									{d.label}
								</span>
								<span class="text-[10px] text-muted-foreground">{d.lanes} · max {d.max}</span>
							</button>
						{/each}
					</div>
				</div>

				<div>
					<label for="chicken-bet" class="mb-1.5 block text-xs font-medium">Bet amount</label>
					<Input
						id="chicken-bet"
						type="text"
						inputmode="decimal"
						value={betAmountDisplay}
						oninput={handleBetAmountInput}
						onblur={handleBetAmountBlur}
						disabled={phase === 'playing'}
						placeholder="Enter bet amount"
						class="font-mono"
					/>
					<div class="mt-1.5 grid grid-cols-4 gap-1.5">
						{#each [0.25, 0.5, 0.75, 1] as pct}
							<button
								type="button"
								class="quick-bet"
								disabled={phase === 'playing'}
								onclick={() => setBetAmount(Math.floor(Math.min(balance, MAX_BET_AMOUNT) * pct))}
							>
								{pct === 1 ? 'Max' : `${pct * 100}%`}
							</button>
						{/each}
					</div>
				</div>

				<div class="mt-auto">
					{#if phase !== 'playing'}
						<Button class="h-10 w-full" onclick={startGame} disabled={!canBet || busy} aria-busy={busy}>
							{busy ? 'Starting…' : 'Cross the road'}
						</Button>
					{:else}
						<div class="grid grid-cols-2 gap-2">
							<Button class="h-10" onclick={step} disabled={busy} aria-busy={busy}>
								Move forward <span class="text-muted-foreground">({currentLane}/{lanes})</span>
							</Button>
							<Button
								class="h-10"
								variant="secondary"
								onclick={cashOut}
								disabled={busy || currentLane === 0}
								aria-busy={busy}
							>
								Cash out {currentMultiplier.toFixed(2)}x
							</Button>
						</div>
					{/if}
					<p class="mt-2 text-center text-[11px] text-muted-foreground">Cash out to lock in your current multiplier.</p>
				</div>
			</div>
		</div>
	</CardContent>
</Card>

<style>
	.lane {
		background: color-mix(in srgb, var(--muted) 28%, transparent);
		border-top: 1px dashed color-mix(in srgb, var(--foreground) 12%, transparent);
		transition: background-color 180ms ease;
	}

	.lane-current {
		background: color-mix(in srgb, var(--primary) 9%, var(--muted) 25%);
		box-shadow: inset 2px 0 0 var(--primary);
	}

	.lane-hit {
		background: color-mix(in srgb, var(--destructive) 12%, var(--muted) 20%);
	}

	.chicken {
		transform: translateY(-50%);
		transition: bottom 240ms cubic-bezier(0.22, 0.8, 0.25, 1);
		will-change: bottom;
	}

	.chicken-chip {
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		background: color-mix(in srgb, var(--card) 92%, transparent);
		animation: chicken-bob 1.2s ease-in-out infinite alternate;
	}

	.chicken-hit {
		animation: chicken-hit 340ms ease-out;
	}

	.car-body {
		animation: car-enter 200ms ease-out;
	}

	.outcome {
		display: flex;
		flex-direction: column;
		gap: 1px;
		min-height: 52px;
		justify-content: center;
		padding: 0.375rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		animation: outcome-in 200ms ease-out;
	}

	.outcome-win {
		border-color: color-mix(in srgb, var(--success) 45%, var(--border));
		background: color-mix(in srgb, var(--success) 8%, var(--card));
	}

	.outcome-loss {
		border-color: color-mix(in srgb, var(--destructive) 35%, var(--border));
		background: color-mix(in srgb, var(--destructive) 6%, var(--card));
	}

	.choice-cell,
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

	.choice-cell {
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

	.choice-cell:hover:not(:disabled),
	.quick-bet:hover:not(:disabled) {
		background: color-mix(in srgb, var(--muted) 75%, transparent);
	}

	.choice-cell-active {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--primary-foreground);
	}

	.choice-cell-active:hover:not(:disabled) {
		background: var(--primary);
	}

	.choice-cell-active .text-muted-foreground {
		color: color-mix(in srgb, var(--primary-foreground) 60%, transparent);
	}

	.quick-bet {
		height: 2rem;
		font-size: 0.6875rem;
		font-variant-numeric: tabular-nums;
	}

	.choice-cell:disabled,
	.quick-bet:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	@keyframes chicken-bob {
		from { transform: translateY(0); }
		to { transform: translateY(-2px); }
	}

	@keyframes chicken-hit {
		0%, 100% { transform: translateX(0) rotate(0deg); }
		25% { transform: translateX(-3px) rotate(-6deg); }
		60% { transform: translateX(2px) rotate(5deg); }
	}

	@keyframes car-enter {
		from { opacity: 0; transform: translateX(10px); }
		to { opacity: 1; transform: translateX(0); }
	}

	@keyframes outcome-in {
		from { opacity: 0; transform: translateY(4px); }
		to { opacity: 1; transform: translateY(0); }
	}

	@media (prefers-reduced-motion: reduce) {
		.chicken,
		.lane { transition: none; }
		.chicken-chip,
		.chicken-hit,
		.car-body,
		.outcome { animation: none; }
	}
</style>
