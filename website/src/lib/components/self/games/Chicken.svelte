<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { translateText } from '$lib/i18n';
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
		{ id: 'easy', label: m.easy(), lanes: 24, max: '1.87x', colorClass: 'chicken-cell' },
		{ id: 'medium', label: m.medium(), lanes: 18, max: '6.07x', colorClass: 'chicken-cell-2' },
		{ id: 'hard', label: m.hard(), lanes: 14, max: '22.74x', colorClass: 'chicken-cell-3' },
		{ id: 'extreme', label: m.extreme(), lanes: 10, max: '59.35x', colorClass: 'chicken-cell-4' }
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
			if (!res.ok) throw new Error(data.error || m.failed_to_start_game());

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
			toast.error(translateText(error instanceof Error ? error.message : m.failed_to_start_game()));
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
			if (!res.ok) throw new Error((data as any).error || m.step_failed());

			if (data.hitCar) {
				deadLane = data.carLane ?? currentLane;
				revealedCars = data.allCarLanes ?? [];
				balance = data.newBalance ?? balance;
				onBalanceUpdate?.(balance);
				fetchPortfolioSummary();
				playSound('lose', $volumeSettings);
				haptic.trigger('error');
				toast.error(m.splat_the_chicken_got_hit());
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
					toast.success(m.crossed_the_road_currentmultiplier_x({ currentMultiplier: currentMultiplier.toFixed(2) }));
					endGame();
				}
			}
		} catch (error) {
			toast.error(translateText(error instanceof Error ? error.message : m.step_failed()));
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
			if (!res.ok) throw new Error(data.error || m.cashout_failed());

			balance = data.newBalance;
			onBalanceUpdate?.(data.newBalance);
			fetchPortfolioSummary();
			lastWin = { mult: data.multiplier, payout: data.payout };
			revealedCars = data.allCarLanes ?? [];
			playSound('win', $volumeSettings);
			haptic.trigger('success');
			toast.success(m.cashed_out_multiplier_x_payout({ multiplier: data.multiplier.toFixed(2), payout: formatValue(data.payout - betAmount) }));
			endGame();
		} catch (error) {
			toast.error(translateText(error instanceof Error ? error.message : m.cashout_failed()));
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
	<CardHeader class="card-header">
		<CardTitle class="chicken-card-title">{m.chicken_road()}</CardTitle>
		<CardDescription>{m.cross_a_lane_to_multiply_your()}</CardDescription>
	</CardHeader>
	<CardContent class="chicken-card-content">
		<div class="grid-box-5">
			<div class="column-3">
				<div class="bar-7">
					<div>
						<p class="note-8">{m.lane()}</p>
						<p class="copy-8">
							{currentLane}<span class="copy-11">/{lanes}</span>
						</p>
					</div>
					<span class="copy-12"></span>
					<div class="part-4">
						<p class="note-8">{m.multiplier()}</p>
						<p class="copy-13">
							{currentMultiplier.toFixed(2)}x
							{#if phase === 'playing'}
								<span class="note-9">→ {nextMultiplier.toFixed(2)}x</span>
							{/if}
						</p>
					</div>
				</div>

				<div
					class="road box"
					style="height:{Math.max(300, lanes * 17)}px;"
				>
					<span class="overlay">{m.start()}</span>
					<span class="overlay-2">{m.safe()}</span>

					<div class="inline-box-9">
						{#each Array(lanes) as _, i}
							{@const isCurrent = phase === 'playing' && i === currentLane}
							{@const isDead = i === deadLane}
							{@const showCar = isDead || (revealedCars.length > 0 && revealedCars[i])}
							{@const passed = i < currentLane}
							<div
								class="lane sized-3"
								class:lane-current={isCurrent}
								class:lane-hit={isDead}
							>
								<span class="overlay-3">
									{String(i + 1).padStart(2, '0')}
								</span>
								{#if passed}
									<span class="overlay-4"></span>
								{/if}
								{#if showCar && !(phase === 'playing' && !isDead)}
									<div class="overlay-5">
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
						<div class="chicken overlay-6" style="bottom:{chickenBottom}%;">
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
							<p class="note-8">{m.crossed_currentlane_lanes({ currentLane })}</p>
							<p class="copy-14">
								{lastWin.mult.toFixed(2)}x · +{formatValue(lastWin.payout - betAmount)}
							</p>
						</div>
					{:else if deadLane >= 0}
						<div class="outcome outcome-loss">
							<p class="note-8">{m.hit_on_lane_deadlane({ deadLane: deadLane + 1 })}</p>
							<p class="copy-15">{m.run_over_betamount({ betAmount: formatValue(betAmount) })}</p>
						</div>
					{/if}
				</div>
			</div>

			<div class="column-4">
				<div>
					<div class="spaced-5">{m.difficulty()}</div>
					<div class="grid-box-6">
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
								<span class="center-3">
									<span class="chicken-dot {d.colorClass}"></span>
									{d.label}
								</span>
								<span class="odds note-10">{m.lanes_max_max({ lanes: d.lanes, max: d.max })}</span>
							</button>
						{/each}
					</div>
				</div>

				<div>
					<label for="chicken-bet" class="label-2">{m.bet_amount_2()}</label>
					<Input
						id="chicken-bet"
						type="text"
						inputmode="decimal"
						value={betAmountDisplay}
						oninput={handleBetAmountInput}
						onblur={handleBetAmountBlur}
						disabled={phase === 'playing'}
						placeholder={m.enter_bet_amount()}
						class="badge"
					/>
					<div class="grid-box-7">
						{#each [0.25, 0.5, 0.75, 1] as pct}
							<button
								type="button"
								class="quick-bet"
								disabled={phase === 'playing'}
								onclick={() => setBetAmount(Math.floor(Math.min(balance, MAX_BET_AMOUNT) * pct))}
							>
								{pct === 1 ? m.max() : `${pct * 100}%`}
							</button>
						{/each}
					</div>
				</div>

				<div class="spaced-6">
					{#if phase !== 'playing'}
						<Button class="chicken-button" onclick={startGame} disabled={!canBet || busy} aria-busy={busy}>
							{busy ? m.starting() : m.cross_the_road()}
						</Button>
					{:else}
						<div class="grid-box-2">
							<Button class="chicken-button-2" onclick={step} disabled={busy} aria-busy={busy}>
								{m.move_forward()} <span class="tone-muted">({currentLane}/{lanes})</span>
							</Button>
							<Button
								class="chicken-button-2"
								variant="secondary"
								onclick={cashOut}
								disabled={busy || currentLane === 0}
								aria-busy={busy}
							>
								{m.cash_out_currentmultiplier_x({ currentMultiplier: currentMultiplier.toFixed(2) })}
							</Button>
						</div>
					{/if}
					<p class="note-11">{m.cash_out_to_lock_in_your()}</p>
				</div>
			</div>
		</div>
	</CardContent>
</Card>

<style>
	:global(.chicken-card-title) {
		font-size: 1rem;
		line-height: 1.5;
		letter-spacing: -0.025em;
	}

	:global(.chicken-card-content) {
		padding-top: 0;
	}

	.grid-box-5 {
		display: grid;
		gap: 1.25rem;
	}

	@media (width >= 64rem) {
		.grid-box-5 {
			grid-template-columns: minmax(0,280px) minmax(0,1fr);
			gap: 1.5rem;
		}
	}

	.column-3 {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 0.625rem;
	}

	.bar-7 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		border-color: color-mix(in oklab, var(--border) 60%, transparent);
		background-color: color-mix(in oklab, var(--muted) 30%, transparent);
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
	}

	.note-8 {
		font-size: 10px;
		letter-spacing: 0.14em;
		color: var(--muted-foreground);
		text-transform: uppercase;
	}

	.copy-11 {
		color: var(--muted-foreground);
	}

	.copy-12 {
		height: 2rem;
		width: 1px;
		background-color: color-mix(in oklab, var(--border) 70%, transparent);
	}

	.copy-13 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
		color: var(--success);
		font-variant-numeric: tabular-nums;
	}

	.note-9 {
		font-size: 10px;
		font-weight: 400;
		color: var(--muted-foreground);
	}

	.box {
		position: relative;
		overflow: hidden;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		border-color: color-mix(in oklab, var(--border) 70%, transparent);
		background-color: color-mix(in oklab, var(--muted) 20%, transparent);
		padding: 0.375rem;
	}

	.overlay {
		pointer-events: none;
		position: absolute;
		bottom: 0.5rem;
		left: 0.75rem;
		z-index: 10;
		font-size: 9px;
		letter-spacing: 0.16em;
		color: var(--muted-foreground);
		text-transform: uppercase;
	}

	.overlay-2 {
		pointer-events: none;
		position: absolute;
		top: 0.5rem;
		right: 0.75rem;
		z-index: 10;
		font-size: 9px;
		letter-spacing: 0.16em;
		color: var(--muted-foreground);
		text-transform: uppercase;
	}

	.inline-box-9 {
		display: flex;
		height: 100%;
		flex-direction: column-reverse;
		gap: 2px;
	}

	.sized-3 {
		position: relative;
		min-height: 0;
		flex: 1;
		border-radius: 3px;
	}

	.overlay-3 {
		position: absolute;
		top: 50%;
		left: 0.5rem;
		translate: 0 -50%;
		font-size: 9px;
		color: color-mix(in oklab, var(--muted-foreground) 45%, transparent);
		font-variant-numeric: tabular-nums;
	}

	.overlay-4 {
		position: absolute;
		inset-block: 0.25rem;
		left: 0;
		width: 2px;
		border-radius: 9999px;
		background-color: color-mix(in oklab, var(--success) 45%, transparent);
	}

	.overlay-5 {
		position: absolute;
		top: 50%;
		right: 0.75rem;
		translate: 0 -50%;
	}

	.overlay-6 {
		pointer-events: none;
		position: absolute;
		left: 2rem;
		z-index: 20;
	}

	.copy-14 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
		color: var(--success);
	}

	.copy-15 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
		color: var(--destructive);
	}

	.column-4 {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 1rem;
	}

	.spaced-5 {
		margin-bottom: 0.375rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 500;
	}

	.grid-box-6 {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.375rem;
	}

	@media (width >= 40rem) {
		.grid-box-6 {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}

	.center-3 {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		white-space: nowrap;
	}

	:global(.chicken-dot) {
		height: 0.5rem;
		width: 0.5rem;
		flex-shrink: 0;
		border-radius: 9999px;
	}

	.note-10 {
		font-size: 10px;
		color: var(--muted-foreground);
	}

	.label-2 {
		margin-bottom: 0.375rem;
		display: block;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 500;
	}

	.grid-box-7 {
		margin-top: 0.375rem;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0.375rem;
	}

	.spaced-6 {
		margin-top: auto;
	}

	:global(.chicken-button) {
		height: 2.5rem;
		width: 100%;
	}

	:global(.chicken-button-2) {
		height: 2.5rem;
	}

	.note-11 {
		margin-top: 0.5rem;
		text-align: center;
		font-size: 11px;
		color: var(--muted-foreground);
	}

	:global(.chicken-cell) {
		background-color: #3f7d5a;
	}

	:global(.chicken-cell-2) {
		background-color: #a3833c;
	}

	:global(.chicken-cell-3) {
		background-color: #a65f3c;
	}

	:global(.chicken-cell-4) {
		background-color: #a44643;
	}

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

	.choice-cell-active .odds {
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
