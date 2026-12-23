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
	import { onMount } from 'svelte';
	import { fetchPortfolioSummary } from '$lib/stores/portfolio-data';
	import { haptic } from '$lib/stores/haptics';

	interface higherLowerResult {
		won: boolean;
		number: number;
		hiddenNumber: number;
		result: 'higher' | 'lower' | 'exact';
		newBalance: number;
		payout: number;
		amountWagered: number;
	}

	interface higherLowerStartResult {
		sessionToken: any;
		newBalance: number;
		number: number;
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
	let isPlaying = $state(false);
	let lastResult = $state<higherLowerResult | null>(null);
	let activeSoundTimeouts = $state<NodeJS.Timeout[]>([]);
	let diceElement: HTMLElement | null = null;
	let numberElement: HTMLElement | null = null;

	let sessionToken = $state<string | null>(null);
	let revealing = $state(false);

	let canBet = $derived(
		betAmount > 0 && betAmount <= balance && betAmount <= MAX_BET_AMOUNT && !isPlaying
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

	async function guess(guess: 'higher' | 'lower' | 'exact') {
		if (!isPlaying || !sessionToken || revealing) return;
		haptic.trigger('selection');
		revealing = true;
		try {
			const response = await fetch('/api/arcade/higherlower', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					action: 'end',
					guess: guess,
					sessionToken: sessionToken
				})
			});

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || m.failed_to_place_bet());
			}

			const resultData: higherLowerResult = await response.json();

			balance = resultData.newBalance;
			lastResult = resultData;
			onBalanceUpdate?.(resultData.newBalance);

			if (resultData.won) {
				haptic.trigger('success');
				showConfetti(confetti);
				if (resultData.result == 'exact') {
					showSchoolPrideCannons(confetti);
				}
			} else {
				haptic.trigger('error');
				playSound('lose');
			}
			isPlaying = false;
			revealing = false;
			console.log(lastResult);
		} catch (error) {
			console.error('Number roll error:', error);
			haptic.trigger('error');
			toast.error(m.roll_failed(), {
				description: error instanceof Error ? error.message : m.unknown_error_occurred()
			});
			activeSoundTimeouts.forEach(clearTimeout);
			activeSoundTimeouts = [];
			revealing = false;
		}
	}

	async function startGame() {
		if (!canBet) return;

		balance -= betAmount;
		onBalanceUpdate?.(balance);

		isPlaying = true;
		lastResult = null;

		activeSoundTimeouts.forEach(clearTimeout);
		activeSoundTimeouts = [];

		try {
			const response = await fetch('/api/arcade/higherlower', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					action: 'start',
					amount: betAmount
				})
			});

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || m.failed_to_place_bet());
			}

			const resultData: higherLowerStartResult = await response.json();

			playSound('flip');

			if (numberElement) {
				numberElement.innerText = resultData.number.toString();
			}

			sessionToken = resultData.sessionToken;
		} catch (error) {
			console.error('Number roll error:', error);
			haptic.trigger('error');
			toast.error(m.roll_failed(), {
				description: error instanceof Error ? error.message : m.unknown_error_occurred()
			});
			isPlaying = false;
			activeSoundTimeouts.forEach(clearTimeout);
			activeSoundTimeouts = [];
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
		<CardTitle>{m.higher_lower()}</CardTitle>
		<CardDescription>{m.guess_if_the_next_number_will()}</CardDescription>
	</CardHeader>
	<CardContent>
		<div class="grid-box-3">
			<div class="column">
				<div class="part-2">
					<p class="note">{m.balance()}</p>
					<p class="figure-2">{formatValue(balance)}</p>
				</div>

				<div class="center-3">
					<div class="dice-container">
						<div class="dice" bind:this={diceElement}>
							<div class="face">
								<p bind:this={numberElement}></p>
							</div>
						</div>
					</div>
				</div>

				<div class="center-2">
					{#if lastResult && !isPlaying}
						<div class="spaced-4">
							{#if lastResult.won}
								<p class="copy-6">{m.win()}</p>
								<p class="title">
									{m.won_payout({ payout: formatValue(lastResult.payout) })}
									<br />
									{m.the_number_was_hiddennumber({ hiddenNumber: lastResult.hiddenNumber })}
								</p>
							{:else}
								<p class="copy-9">{m.loss()}</p>
								<p class="title">
									{m.lost_amountwagered({ amountWagered: formatValue(lastResult.amountWagered) })}
									<br />
									{m.the_number_was_hiddennumber({ hiddenNumber: lastResult.hiddenNumber })}
								</p>
							{/if}
						</div>
					{/if}
				</div>
			</div>

			<div class="card-content-2">
				{#if isPlaying}
					<div>
						<div class="label">{m.the_hidden_number_is()}</div>
						<div class="grid-box-5">
							<Button
								variant={'outline'}
								onclick={function () {
									guess('lower');
								}}
								disabled={!isPlaying}>{m.lower()}</Button
							>
							<Button
								variant={'outline'}
								onclick={function () {
									guess('higher');
								}}
								disabled={!isPlaying}>{m.higher()}</Button
							>
							<Button
								variant={'outline'}
								onclick={function () {
									guess('exact');
								}}
								disabled={!isPlaying}>{m.exact()}</Button
							>
						</div>
						<div class="label">{m.than_the_shown_number()}</div>
					</div>
				{/if}

				<div>
					<label for="bet-amount" class="label">{m.bet_amount()}</label>
					<Input
						id="bet-amount"
						type="text"
						value={betAmountDisplay}
						oninput={handleBetAmountInput}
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
							onclick={() =>
								setBetAmount(Math.floor(Math.min(balance || 0, MAX_BET_AMOUNT) * 0.25))}
							disabled={isPlaying}>25%</Button
						>
						<Button
							size="sm"
							variant="outline"
							onclick={() => setBetAmount(Math.floor(Math.min(balance || 0, MAX_BET_AMOUNT) * 0.5))}
							disabled={isPlaying}>50%</Button
						>
						<Button
							size="sm"
							variant="outline"
							onclick={() =>
								setBetAmount(Math.floor(Math.min(balance || 0, MAX_BET_AMOUNT) * 0.75))}
							disabled={isPlaying}>75%</Button
						>
						<Button
							size="sm"
							variant="outline"
							onclick={() => setBetAmount(Math.floor(Math.min(balance || 0, MAX_BET_AMOUNT)))}
							disabled={isPlaying}>{m.max()}</Button
						>
					</div>
				</div>

				<Button class="button-2" onclick={startGame} disabled={!canBet}>
					{isPlaying ? m.playing() : m.start_game()}
				</Button>
			</div>
		</div>
	</CardContent>
</Card>

<style>
	.center-3 {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
	}

	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.5rem;
	}

	.dice {
		width: 150px;
		height: 150px;
		transform-style: preserve-3d;
		transition: transform 4s cubic-bezier(0.1, 0.9, 0.1, 1);
	}

	.face {
		position: absolute;
		width: 150px;
		height: 150px;
		background: #fff;
		color: black;
		border: 2px solid #363131;
		border-radius: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		backface-visibility: hidden;
		box-sizing: border-box;
		font-size: 64px;
	}
</style>
