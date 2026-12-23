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
	import {
		formatValue,
		playSound,
		showConfetti,
		showSchoolPrideCannons,
		calculateTowerMultiplier,
		twr_difficulty_config,
		type TowerDifficulty
	} from '$lib/utils';
	import { volumeSettings } from '$lib/stores/volume-settings';
	import { onMount } from 'svelte';
	import { fetchPortfolioSummary } from '$lib/stores/portfolio-data';

	const twr_floors = 10;

	let {
		balance = $bindable(),
		onBalanceUpdate
	}: {
		balance: number;
		onBalanceUpdate?: (newBalance: number) => void;
	} = $props();

	let bet = $state(10);
	let betDisplay = $state('10');
	let difficulty = $state<TowerDifficulty>('easy');
	let playing = $state(false);
	let floor = $state(0);
	let multiplier = $state(1);
	let token = $state<string | null>(null);
	let safePicks = $state<Record<number, number>>({});
	let allBombs = $state<number[][] | null>(null);
	let bombFloor = $state<number | null>(null);
	let busy = $state(false);
	let justRevealed = $state<string | null>(null);
	let gameResult = $state<'won' | 'lost' | null>(null);

	const floorList = Array.from({ length: twr_floors }, (_, i) => twr_floors - 1 - i);

	let canBet = $derived(
		bet > 0 && bet <= balance && bet <= twr_difficulty_config[difficulty].maxBet && !playing
	);

	function floorStatus(f: number): 'locked' | 'active' | 'cleared' | 'bomb-hit' | 'revealed' {
		if (playing) {
			if (f < floor) return 'cleared';
			if (f === floor) return 'active';
			return 'locked';
		}
		if (allBombs) {
			if (f === bombFloor) return 'bomb-hit';
			if (f < floor) return 'cleared';
			return 'revealed';
		}
		return 'locked';
	}

	function tileStatus(
		f: number,
		t: number,
		fs: ReturnType<typeof floorStatus>
	): 'hidden' | 'safe' | 'bomb' {
		if (fs === 'bomb-hit' || fs === 'cleared' || fs === 'revealed') {
			if (allBombs && allBombs[f].includes(t)) return 'bomb';
			if (safePicks[f] === t) return 'safe';
		}
		return 'hidden';
	}

	function setBet(amount: number) {
		const v = Math.min(amount, Math.min(balance, twr_difficulty_config[difficulty].maxBet));
		if (v >= 0) {
			bet = v;
			betDisplay = v.toLocaleString();
		}
	}

	function onBetInput(e: Event) {
		const raw = (e.target as HTMLInputElement).value.replace(/,/g, '');
		const n = parseFloat(raw) || 0;
		bet = Math.min(n, Math.min(balance, twr_difficulty_config[difficulty].maxBet));
		betDisplay = raw;
	}

	async function step(f: number, t: number) {
		if (!playing || f !== floor || busy) return;
		busy = true;
		try {
			const res = await fetch('/api/arcade/tower/step', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ sessionToken: token, tileIndex: t })
			});
			if (!res.ok) throw new Error((await res.json()).error || 'Failed');
			const data = await res.json();
			if (data.hitBomb) {
				playSound('lose');
				bombFloor = f;
				allBombs = data.allBombPositions;
				playing = false;
				token = null;
				gameResult = 'lost';
				balance = data.newBalance;
				onBalanceUpdate?.(data.newBalance);
			} else {
				justRevealed = `${f}-${t}`;
				setTimeout(() => (justRevealed = null), 400);
				playSound('flip');
				safePicks = { ...safePicks, [f]: t };
				floor = data.currentFloor;
				multiplier = data.currentMultiplier;
				if (data.status === 'won') {
					allBombs = data.allBombPositions;
					playing = false;
					token = null;
					gameResult = 'won';
					balance = data.newBalance;
					onBalanceUpdate?.(data.newBalance);
					if (data.payout > bet) showConfetti(confetti);
					showSchoolPrideCannons(confetti);
					playSound('win');
				}
			}
		} catch (err) {
			toast.error(m.failed(), { description: err instanceof Error ? err.message : m.unknown_error() });
		} finally {
			busy = false;
		}
	}

	async function cashout() {
		if (!playing || !token || busy) return;
		busy = true;
		try {
			const res = await fetch('/api/arcade/tower/cashout', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ sessionToken: token })
			});
			if (!res.ok) throw new Error((await res.json()).error || 'Failed');
			const data = await res.json();
			balance = data.newBalance;
			onBalanceUpdate?.(balance);
			allBombs = data.allBombPositions;
			if (data.payout > bet) showConfetti(confetti);
			playSound(data.isAbort ? 'flip' : 'win');
			playing = false;
			token = null;
			if (!data.isAbort) gameResult = 'won';
		} catch (err) {
			toast.error(m.failed_to_cash_out(), {
				description: err instanceof Error ? err.message : m.unknown_error()
			});
		} finally {
			busy = false;
		}
	}

	async function start() {
		if (!canBet) return;
		gameResult = null;
		balance -= bet;
		onBalanceUpdate?.(balance);
		try {
			const res = await fetch('/api/arcade/tower/start', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ betAmount: bet, difficulty })
			});
			if (!res.ok) {
				balance += bet;
				onBalanceUpdate?.(balance);
				throw new Error((await res.json()).error || 'Failed');
			}
			const data = await res.json();
			playing = true;
			floor = 0;
			multiplier = 1;
			safePicks = {};
			allBombs = null;
			bombFloor = null;
			token = data.sessionToken;
		} catch (err) {
			toast.error(m.failed_to_start(), {
				description: err instanceof Error ? err.message : m.unknown_error()
			});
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
		} catch {}
	});
</script>

<Card>
	<CardHeader>
		<CardTitle>{m.tower()}</CardTitle>
		<CardDescription
			>{m.climb_the_tower_by_picking_safe()}</CardDescription
		>
	</CardHeader>
	<CardContent>
		<div class="grid-box-3">
			<div class="column-3">
				{#each floorList as f}
					{@const fs = floorStatus(f)}
					{@const cfg = twr_difficulty_config[difficulty]}
					{@const isActive = fs === 'active'}
					<div
						class="tower-floor"
						class:floor-active={isActive}
						class:floor-cleared={fs === 'cleared'}
						class:floor-bomb={fs === 'bomb-hit'}
						class:floor-revealed={fs === 'revealed'}
						class:floor-locked={fs === 'locked'}
					>
						<span class="arrow-indicator">{isActive ? '▶' : ''}</span>
						<span
							class="floor-label"
							class:label-active={isActive}
							class:label-cleared={fs === 'cleared'}>{f + 1}</span
						>
						<span
							class="floor-mult"
							class:mult-active={isActive}
							class:mult-cleared={fs === 'cleared'}
							>{calculateTowerMultiplier(f + 1, difficulty).toFixed(2)}x</span
						>
						<div class="inline-box-9">
							{#each Array(cfg.tiles) as _, t}
								{@const ts = tileStatus(f, t, fs)}
								{@const key = `${f}-${t}`}
								<Button
									class="tower-button {isActive
										? 'tower-button-2'
										: 'tower-button-3'}
									{ts === 'safe' ? 'tower-button-4' : ''}
									{ts === 'bomb'
										? 'tower-button-5'
										: ''}
									{justRevealed === key ? 'tower-button-6' : ''}"
									variant="ghost"
									onclick={() => step(f, t)}
									disabled={!isActive || busy}
									aria-label={m.tile_t_floor_f({ t: t + 1, f: f + 1 })}
								>
									{#if ts === 'safe'}
										<img
											src="/facedev/avif/twoblade.avif"
											alt={m.safe()}
											class="image"
										/>
									{:else if ts === 'bomb'}
										<img
											src="/facedev/avif/bussin.avif"
											alt={m.bomb()}
											class="image"
										/>
									{/if}
								</Button>
							{/each}
						</div>
					</div>
				{/each}
			</div>

			<div class="card-content-2">
				<div class="part-2">
					<p class="note">{m.balance()}</p>
					<p class="figure-2">{formatValue(balance)}</p>
				</div>

				<div>
					<label class="label">{m.difficulty()}</label>
					<div class="grid-box-5">
						{#each ['easy', 'medium', 'hard'] as TowerDifficulty[] as d}
							<Button
								variant={difficulty === d ? 'default' : 'outline'}
								size="sm"
								onclick={() => (difficulty = d)}
								disabled={playing}
							>
								{translateText(twr_difficulty_config[d].label)}
							</Button>
						{/each}
					</div>
					<p class="fine-print-3">
						{m.tiles_safe_tiles2_tiles_per_floor({ tiles: twr_difficulty_config[difficulty].tiles - twr_difficulty_config[difficulty].bombs, tiles2: twr_difficulty_config[difficulty].tiles })}
					</p>
				</div>

				<div>
					<label for="tower-bet" class="label">{m.bet_amount()}</label>
					<Input
						id="tower-bet"
						type="text"
						inputmode="decimal"
						value={betDisplay}
						oninput={onBetInput}
						onkeydown={(event: KeyboardEvent) => {
							if (event.key === 'Enter') start();
						}}
						onblur={() => (betDisplay = bet.toLocaleString())}
						disabled={playing}
						placeholder={m.enter_bet_amount()}
					/>
					<p class="fine-print-3">
						{m.max_bet_maxbet({ maxBet: twr_difficulty_config[difficulty].maxBet.toLocaleString() })}
					</p>
				</div>

				<div class="grid-box">
					{#each [0.25, 0.5, 0.75, 1] as pct}
						<Button
							size="sm"
							variant="outline"
							onclick={() =>
								setBet(
									Math.floor(Math.min(balance, twr_difficulty_config[difficulty].maxBet) * pct)
								)}
							disabled={playing}
						>
							{pct === 1 ? m.max() : `${pct * 100}%`}
						</Button>
					{/each}
				</div>

				<div class="column-4">
					{#if !playing}
						<Button class="button-2" onclick={start} disabled={!canBet}>
							{m.start_game()}
						</Button>
					{:else}
						<Button class="button-2" onclick={cashout} disabled={busy}>
							{floor === 0 ? m.abort_bet() : m.cash_out()}
						</Button>
					{/if}

					{#if playing && floor > 0}
						<div class="tower-stack">
							<div class="bar-2">
								<span class="title">{m.profit()}</span>
								<span class="copy-11"
									>+{formatValue(bet * (multiplier - 1))}</span
								>
							</div>
							<div class="bar-2">
								<span class="title">{m.next_floor()}</span>
								<span class="title"
									>+{formatValue(bet * (calculateTowerMultiplier(floor + 1, difficulty) - 1))}</span
								>
							</div>
							<div class="bar-2">
								<span class="title">{m.multiplier_2()}</span>
								<span class="user-name">{multiplier.toFixed(2)}x</span>
							</div>
						</div>
					{/if}
				</div>
			</div>
		</div>
	</CardContent>
</Card>

<style>
	.column-3 {
		display: flex;
		flex-direction: column;
		gap: 0.1875rem;
	}

	.inline-box-9 {
		display: flex;
		flex: 1;
		justify-content: center;
		gap: 0.5rem;
	}

	:global(.tower-button) {
		height: 2.25rem;
		width: 3.25rem;
		border-radius: var(--radius-sm);
		border-style: solid;
		border-width: 1px;
		border-color: var(--border);
		background-color: var(--card);
		padding: 0;
		transition-property: background,border-color,transform;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 120ms;
	}

	.image {
		height: 1.25rem;
		width: 1.25rem;
		object-fit: contain;
	}

	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.5rem;
	}

	.column-4 {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	:global(.tower-stack) {
		border-radius: var(--radius);
		background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		padding: 0.75rem;
	}

	:global(:where(.tower-stack > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	.copy-11 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		color: var(--success);
	}

	:global(.tower-button-2) {
		animation: tile-pulse 2s ease-in-out infinite;
		cursor: pointer;
		border-color: color-mix(in oklab, var(--primary) 60%, transparent) !important;
	}

	@media (hover: hover) {
		:global(.tower-button-2:hover) {
			border-color: var(--primary) !important;
			background-color: var(--accent) !important;
		}
	}

	:global(.tower-button-3) {
		cursor: not-allowed;
	}

	:global(.tower-button-4) {
		cursor: default;
		border-style: solid !important;
		border-width: 2px !important;
		border-color: oklch(72.3% 0.219 149.579) !important;
		background-color: color-mix(in oklab, oklch(72.3% 0.219 149.579) 20%, transparent) !important;
	}

	:global(.tower-button-5) {
		animation: shake 0.4s ease;
		cursor: default;
		border-style: solid !important;
		border-width: 2px !important;
		border-color: oklch(63.7% 0.237 25.331) !important;
		background-color: color-mix(in oklab, oklch(63.7% 0.237 25.331) 30%, transparent) !important;
	}

	:global(.tower-button-6) {
		animation: pop 0.35s ease forwards;
	}

	.tower-floor {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 3px 6px;
		border-radius: calc(var(--radius) - 2px);
		border: 1px solid transparent;
		transition:
			background 0.15s ease,
			border-color 0.15s ease,
			opacity 0.15s ease;
	}

	.floor-active {
		border-color: var(--primary);
		background: color-mix(in srgb, var(--primary) 10%, transparent);
		box-shadow: 0 0 0 1px color-mix(in srgb, var(--primary) 25%, transparent);
	}

	.floor-cleared {
		background: rgba(34, 197, 94, 0.07);
	}
	.floor-bomb {
		background: rgba(239, 68, 68, 0.14);
		border-color: rgba(239, 68, 68, 0.5);
	}
	.floor-revealed {
		opacity: 0.35;
	}
	.floor-locked {
		opacity: 0.25;
	}

	.arrow-indicator {
		width: 10px;
		font-size: 9px;
		color: var(--primary);
		flex-shrink: 0;
		text-align: center;
	}

	.floor-label {
		font-size: 11px;
		color: var(--muted-foreground);
		width: 14px;
		text-align: right;
		flex-shrink: 0;
		transition: color 0.15s ease;
	}

	.label-active {
		color: var(--primary);
		font-weight: 600;
	}
	.label-cleared {
		color: rgb(34, 197, 94);
	}

	.floor-mult {
		font-size: 11px;
		color: var(--muted-foreground);
		width: 44px;
		text-align: right;
		flex-shrink: 0;
		font-variant-numeric: tabular-nums;
		transition:
			color 0.15s ease,
			font-weight 0.15s ease;
	}

	.mult-active {
		color: var(--primary);
		font-weight: 700;
	}
	.mult-cleared {
		color: rgb(34, 197, 94);
		font-weight: 600;
	}

	@keyframes tile-pulse {
		0%,
		100% {
			box-shadow: none;
		}
		50% {
			box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary) 20%, transparent);
		}
	}

	@keyframes pop {
		0% {
			transform: scale(1);
		}
		40% {
			transform: scale(1.25);
		}
		100% {
			transform: scale(1);
		}
	}

	@keyframes shake {
		0%,
		100% {
			transform: translateX(0);
		}
		20% {
			transform: translateX(-4px);
		}
		40% {
			transform: translateX(4px);
		}
		60% {
			transform: translateX(-3px);
		}
		80% {
			transform: translateX(3px);
		}
	}

	@keyframes fade-in {
		from {
			opacity: 0;
			transform: translateY(-4px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
</style>
