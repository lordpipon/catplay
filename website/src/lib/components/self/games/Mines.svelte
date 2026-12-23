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
	import { formatValue, playSound, showConfetti, showSchoolPrideCannons } from '$lib/utils';
	import { volumeSettings } from '$lib/stores/volume-settings';
	import { onMount, onDestroy } from 'svelte';
	import { ModeWatcher } from 'mode-watcher';
	import { fetchPortfolioSummary } from '$lib/stores/portfolio-data';
	import { calculateMinesMultiplier } from '$lib/utils';
	import { haptic } from '$lib/stores/haptics';

	const GRID_SIZE = 5;
	const TOTAL_TILES = GRID_SIZE * GRID_SIZE;
	const MAX_BET_AMOUNT = 1000000000000;
	const MIN_MINES = 3;
	const AUTO_CASHOUT_TIME = 15;

	let {
		balance = $bindable(),
		onBalanceUpdate
	}: {
		balance: number;
		onBalanceUpdate?: (newBalance: number) => void;
	} = $props();

	let betAmount = $state(10);
	let betAmountDisplay = $state('10');
	let mineCount = $state(3);
	let isPlaying = $state(false);
	let revealedTiles = $state<number[]>([]);
	let minePositions = $state<number[]>([]);
	let currentMultiplier = $state(1);
	let autoCashoutTimer = $state(0);
	let autoCashoutProgress = $state(0);
	let sessionToken = $state<string | null>(null);
	let autoCashoutInterval: ReturnType<typeof setInterval>;
	let hasRevealedTile = $state(false);
	let isAutoCashout = $state(false);
	let lastClickedTile = $state<number | null>(null);
	let clickedSafeTiles = $state<number[]>([]);
	let revealing = $state(false);

	let canBet = $derived(
		betAmount > 0 && betAmount <= balance && betAmount <= MAX_BET_AMOUNT && !isPlaying
	);

	function calculateProbability(picks: number, mines: number): string {
		let probability = 1;
		for (let i = 0; i < picks; i++) {
			probability *= (TOTAL_TILES - mines - i) / (TOTAL_TILES - i);
		}
		return (probability * 100).toFixed(2);
	}

	function setBetAmount(amount: number) {
		const clamped = Math.min(amount, Math.min(balance, MAX_BET_AMOUNT));
		if (clamped >= 0) {
			betAmount = clamped;
			betAmountDisplay = clamped.toLocaleString();
		}
	}

	function handleBetAmountInput(event: Event) {
		const value = (event.target as HTMLInputElement).value.replace(/,/g, '');
		const num = parseFloat(value) || 0;
		const clamped = Math.min(num, Math.min(balance, MAX_BET_AMOUNT));
		betAmount = clamped;
		betAmountDisplay = value;
	}

	function handleBetAmountBlur() {
		betAmountDisplay = betAmount.toLocaleString();
	}

	function resetAutoCashoutTimer() {
		if (autoCashoutInterval) clearInterval(autoCashoutInterval);
		autoCashoutTimer = 0;
		autoCashoutProgress = 0;
	}

	function startAutoCashoutTimer() {
		if (!hasRevealedTile) return;
		resetAutoCashoutTimer();
		autoCashoutInterval = setInterval(() => {
			if (autoCashoutTimer < AUTO_CASHOUT_TIME) {
				autoCashoutTimer += 0.1;
				autoCashoutProgress = (autoCashoutTimer / AUTO_CASHOUT_TIME) * 100;
			}
			if (autoCashoutTimer >= AUTO_CASHOUT_TIME) {
				isAutoCashout = true;
				clearInterval(autoCashoutInterval);
				cashOut();
			}
		}, 100);
	}

	async function handleTileClick(index: number) {
		if (!isPlaying || revealedTiles.includes(index) || !sessionToken || revealing) return;
		lastClickedTile = index;
		revealing = true;

		try {
			const response = await fetch('/api/arcade/mines/reveal', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ sessionToken, tileIndex: index })
			});
			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || m.failed_to_reveal_tile());
			}
			const result = await response.json();
			if (result.hitMine) {
				haptic.trigger('error');
				playSound('lose');
				minePositions = result.minePositions;
				revealedTiles = Array.from({ length: TOTAL_TILES }, (_, i) => i);
				isPlaying = false;
				sessionToken = null;
				resetAutoCashoutTimer();
				balance = result.newBalance;
				onBalanceUpdate?.(result.newBalance);
			} else {
				haptic.trigger('light');
				playSound('flip');
				revealedTiles = [...revealedTiles, index];
				clickedSafeTiles = [...clickedSafeTiles, index];
				currentMultiplier = result.currentMultiplier;
				hasRevealedTile = true;
				if (result.status === 'won') {
					haptic.trigger('success');
					resetAutoCashoutTimer();
					balance = result.newBalance;
					onBalanceUpdate?.(result.newBalance);
					if (result.payout > betAmount) showConfetti(confetti);
					showSchoolPrideCannons(confetti);
					playSound('win');
					isPlaying = false;
					sessionToken = null;
					hasRevealedTile = false;
					if (result.minePositions) {
						minePositions = result.minePositions;
						revealedTiles = Array.from({ length: TOTAL_TILES }, (_, i) => i);
					}
				} else {
					startAutoCashoutTimer();
				}
			}
		} catch (error) {
			console.error('Mines error:', error);
			toast.error(m.failed_to_reveal_tile(), {
				description: error instanceof Error ? error.message : m.unknown_error_occurred()
			});
		} finally {
			revealing = false;
		}
	}

	async function cashOut() {
		if (!isPlaying || !sessionToken || revealing) return;
		revealing = true;

		try {
			const response = await fetch('/api/arcade/mines/cashout', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ sessionToken })
			});
			if (!response.ok) {
				const errorData = await response.json();
				if (!isAutoCashout || errorData.error !== 'Invalid session') {
					throw new Error(errorData.error || m.failed_to_cash_out());
				}
				return;
			}
			const result = await response.json();
			balance = result.newBalance;
			onBalanceUpdate?.(balance);
			if (result.payout > betAmount) showConfetti(confetti);
			haptic.trigger('success');
			playSound(result.isAbort ? 'flip' : 'win');
			isPlaying = false;
			sessionToken = null;
			hasRevealedTile = false;
			isAutoCashout = false;
			resetAutoCashoutTimer();
			if (result.minePositions) {
				minePositions = result.minePositions;
				revealedTiles = Array.from({ length: TOTAL_TILES }, (_, i) => i);
			}
		} catch (error) {
			console.error('Cashout error:', error);
			toast.error(m.failed_to_cash_out(), {
				description: error instanceof Error ? error.message : m.unknown_error_occurred()
			});
		} finally {
			revealing = false;
		}
	}

	async function startGame() {
		if (!canBet) return;

		balance -= betAmount;
		onBalanceUpdate?.(balance);
		try {
			const response = await fetch('/api/arcade/mines/start', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ betAmount, mineCount })
			});
			if (!response.ok) {
				const errorData = await response.json();
				balance += betAmount;
				onBalanceUpdate?.(balance);
				throw new Error(errorData.error || m.failed_to_start_game());
			}
			const result = await response.json();
			isPlaying = true;
			hasRevealedTile = false;
			revealedTiles = [];
			clickedSafeTiles = [];
			currentMultiplier = 1;
			sessionToken = result.sessionToken;
			minePositions = [];
		} catch (error) {
			console.error('Start game error:', error);
			toast.error(m.failed_to_start_game(), {
				description: error instanceof Error ? error.message : m.unknown_error_occurred()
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
		} catch (error) {
			console.error('Failed to fetch balance:', error);
		}
	});

	onDestroy(resetAutoCashoutTimer);
</script>

<Card>
	<CardHeader>
		<CardTitle>{m.mines()}</CardTitle>
		<CardDescription>
			{m.navigate_through_the_minefield_and_cash()}
		</CardDescription>
	</CardHeader>
	<CardContent>
		<div class="grid-box-3">
			<div class="column">
				<div class="part-2">
					<p class="note">{m.balance()}</p>
					<p class="figure-2">{formatValue(balance)}</p>
				</div>

				<div class="mines-grid" class:pulse-warning={isPlaying && autoCashoutTimer >= 7}>
					{#each Array(TOTAL_TILES) as _, index}
						<ModeWatcher />
						<button
							class="mine-tile"
							onclick={() => handleTileClick(index)}
							disabled={!isPlaying}
							class:revealed={revealedTiles.includes(index)}
							class:mine={revealedTiles.includes(index) &&
								minePositions.includes(index) &&
								!clickedSafeTiles.includes(index)}
							class:safe={revealedTiles.includes(index) &&
								!minePositions.includes(index) &&
								clickedSafeTiles.includes(index)}
							class:light={document.documentElement.classList.contains('light')}
							aria-label={m.tile()}
						>
							{#if revealedTiles.includes(index)}
								{#if minePositions.includes(index)}
									<img src="/facedev/avif/bussin.avif" alt={m.mine()} class="image" />
								{:else}
									<img
										src="/facedev/avif/twoblade.avif"
										alt={m.safe()}
										class="image"
									/>
								{/if}
							{/if}
						</button>
					{/each}
				</div>
			</div>
			<div class="card-content-2">
				<div>
					<label for="mine-count" class="label">{m.number_of_mines()}</label>
					<div class="inline-box">
						<Button
							variant="secondary"
							size="sm"
							onclick={() => (mineCount = Math.max(mineCount - 1, MIN_MINES))}
							disabled={isPlaying || mineCount <= MIN_MINES}
							aria-label={m.decrease_mines()}>-</Button
						>
						<Input
							id="mine-count"
							type="number"
							inputmode="numeric"
							min={MIN_MINES}
							max={24}
							value={mineCount}
							oninput={(e) => {
								const target = e.target as HTMLInputElement | null;
								const val = Math.max(
									MIN_MINES,
									Math.min(24, parseInt(target?.value ?? '') || MIN_MINES)
								);
								mineCount = val;
							}}
							disabled={isPlaying}
							class="mines-input"
						/>
						<Button
							variant="secondary"
							size="sm"
							onclick={() => (mineCount = Math.min(mineCount + 1, 24))}
							disabled={isPlaying || mineCount >= 24}
							aria-label={m.increase_mines()}>+</Button
						>
					</div>
					<p class="fine-print-3">
						{m.you_will_get()}
						<span class="copy-6">
							{calculateMinesMultiplier(
								isPlaying ? revealedTiles.length + 1 : 1,
								mineCount,
								betAmount
							).toFixed(2)}x
						</span>
						{m.per_tile_probability_of_winning()}
						<span class="copy-6">
							{calculateProbability(isPlaying ? 1 : 1, mineCount)}%
						</span>
					</p>
					<span class="fine-print">
						{m.note_maximum_payout_per_game_is()}
					</span>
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
							if (event.key === 'Enter') startGame();
						}}
						onblur={handleBetAmountBlur}
						disabled={isPlaying}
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
							disabled={isPlaying}>25%</Button
						>
						<Button
							size="sm"
							variant="outline"
							onclick={() => setBetAmount(Math.floor(Math.min(balance, MAX_BET_AMOUNT) * 0.5))}
							disabled={isPlaying}>50%</Button
						>
						<Button
							size="sm"
							variant="outline"
							onclick={() => setBetAmount(Math.floor(Math.min(balance, MAX_BET_AMOUNT) * 0.75))}
							disabled={isPlaying}>75%</Button
						>
						<Button
							size="sm"
							variant="outline"
							onclick={() => setBetAmount(Math.floor(Math.min(balance, MAX_BET_AMOUNT)))}
							disabled={isPlaying}>{m.max()}</Button
						>
					</div>
				</div>
				<div class="column-3">
					{#if !isPlaying}
						<Button class="mines-button" onclick={startGame} disabled={!canBet}>
							{m.start_game()}
						</Button>
					{:else}
						{#if hasRevealedTile}
							<div class="stack-2">
								<div class="sized-3"></div>
								<div class="fine-print-4">
									{m.auto_cashout_in_auto_cashout_time({ AUTO_CASHOUT_TIME: Math.ceil(AUTO_CASHOUT_TIME - autoCashoutTimer) })}
								</div>
								<div class="dot-2">
									<div
										class="sized-4"
										class:urgent={autoCashoutTimer >= 7}
										style="width: {autoCashoutProgress}%"
									></div>
								</div>
								<div class="sized-3"></div>
							</div>
						{/if}
						<Button class="mines-button" onclick={cashOut} disabled={!isPlaying}>
							{hasRevealedTile ? m.cash_out() : m.abort_bet()}
						</Button>
						{#if hasRevealedTile}
							<div class="mines-stack">
								<div class="bar-2">
									<span>{m.current_profit()}</span>
									<span class="tone-up">
										+{formatValue(betAmount * (currentMultiplier - 1))}
									</span>
								</div>
								<div class="bar-2">
									<span>{m.next_tile()}</span>
									<span>
										+{formatValue(
											betAmount *
												(calculateMinesMultiplier(revealedTiles.length + 1, mineCount, betAmount) -
													1)
										)}
									</span>
								</div>
								<div class="bar-2">
									<span>{m.current_multiplier()}</span>
									<span>{currentMultiplier.toFixed(2)}x</span>
								</div>
							</div>
						{/if}
					{/if}
				</div>
			</div>
		</div>
	</CardContent>
</Card>

<style>
	.image {
		height: 2rem;
		width: 2rem;
		object-fit: contain;
	}

	:global(.mines-input) {
		width: 3rem;
		appearance: textfield;
		text-align: center;
	}

	:global(.mines-input::-webkit-inner-spin-button) {
		appearance: none;
	}

	:global(.mines-input::-webkit-outer-spin-button) {
		appearance: none;
	}

	.column-3 {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	:global(.mines-button) {
		height: 3rem;
		flex: 1;
		font-size: 1.125rem;
		line-height: 1.5556;
	}

	.sized-3 {
		height: 1px;
		width: 100%;
		background-color: var(--border);
	}

	.dot-2 {
		height: 0.25rem;
		width: 100%;
		overflow: hidden;
		border-radius: 9999px;
		background-color: var(--muted);
	}

	.sized-4 {
		height: 100%;
		background-color: var(--primary);
		transition-property: all;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 100ms;
	}

	:global(.mines-stack) {
		border-radius: var(--radius);
		background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		padding: 0.75rem;
	}

	:global(:where(.mines-stack > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	.mines-grid {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 4px;
		background: var(--muted);
		border: 2px solid var(--border);
		border-radius: var(--radius);
		padding: 8px;
		transition: all 0.3s ease;
	}

	.mines-grid.pulse-warning {
		position: relative;
	}

	.mines-grid.pulse-warning::before {
		content: '';
		position: absolute;
		top: -2px;
		right: -2px;
		bottom: -2px;
		left: -2px;
		border: 2px solid var(--ring);
		border-radius: var(--radius);
		animation: pulse 1s ease-in-out infinite;
	}

	@keyframes pulse {
		0% {
			opacity: 0.4;
		}
		50% {
			opacity: 1;
		}
		100% {
			opacity: 0.4;
		}
	}

	.urgent {
		position: relative;
	}

	.urgent::before {
		content: '';
		position: absolute;
		top: -2px;
		right: -2px;
		bottom: -2px;
		left: -2px;
		border: 2px solid var(--ring);
		border-radius: 9999px;
		animation: pulse 0.5s ease-in-out infinite;
	}

	.mine-tile {
		aspect-ratio: 1;
		background: var(--card);
		border: 1px solid black;
		border-radius: calc(var(--radius) - 2px);
		display: flex;
		align-items: center;
		justify-content: center;
		transition: all 0.2s ease;
		transform-style: preserve-3d;
		position: relative;
		cursor: pointer;
	}

	.mine-tile:hover:not(:disabled) {
		background: var(--accent);
	}

	.mine-tile.revealed {
		background: var(--muted);
		transform: rotateY(180deg);
	}

	.mine-tile.mine {
		background-color: rgba(239, 68, 68, 0.3);
		border: 2px solid rgb(239, 68, 68);
	}

	.mine-tile.mine img {
		filter: brightness(0.9) contrast(1.4);
	}

	.mine-tile.safe {
		background-color: rgba(34, 197, 94, 0.2);
		border: 2px solid rgb(34, 197, 94);
	}

	.mine-tile img {
		backface-visibility: hidden;
		transform: rotateY(180deg);
		width: 32px;
		height: 32px;
		object-fit: contain;
	}
</style>
