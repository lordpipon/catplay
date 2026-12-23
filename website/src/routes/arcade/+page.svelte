<script lang="ts">
	import { translateText } from '$lib/i18n';
	import { m } from '$lib/paraglide/messages';
	import Coinflip from '$lib/components/self/games/Coinflip.svelte';
	import Slots from '$lib/components/self/games/Slots.svelte';
	import Mines from '$lib/components/self/games/Mines.svelte';
	import { USER_DATA } from '$lib/stores/user-data';
	import { PORTFOLIO_SUMMARY } from '$lib/stores/portfolio-data';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';
	import { Button } from '$lib/components/ui/button';
	import SEO from '$lib/components/self/SEO.svelte';
	import Dice from '$lib/components/self/games/Dice.svelte';
	import Tower from '$lib/components/self/games/Tower.svelte';
	import Blackjack from '$lib/components/self/games/Blackjack.svelte';
	import HigherLower from '$lib/components/self/games/HigherLower.svelte';
	import Roulette from '$lib/components/self/games/Roulette.svelte';
	import Chicken from '$lib/components/self/games/Chicken.svelte';
	import DuckRace from '$lib/components/self/games/DuckRace.svelte';
	import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '$lib/components/ui/card';
	import { arcadeActivityStore } from '$lib/stores/websocket';
	import * as Avatar from '$lib/components/ui/avatar';
	import * as HoverCard from '$lib/components/ui/hover-card';
	import UserProfilePreview from '$lib/components/self/UserProfilePreview.svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Clock01Icon,
		PiggyBankIcon,
		CoinsDollarIcon,
		StarsIcon,
		BombIcon,
		DiceIcon,
		ElectricTower01Icon,
		SpadesIcon,
		CurvyUpDownDirectionIcon,
		CircleIcon,
		Target01Icon,
		RubberDuckIcon
	} from '@hugeicons/core-free-icons';
	import { formatValue, formatRelativeTime, getPublicUrl } from '$lib/utils';
	import { goto, replaceState } from '$app/navigation';
	import { onMount } from 'svelte';
	import { page } from '$app/state';

	interface EventData { multiplier: number; label: string; active: boolean; endsAt: string; }
	let eventData = $state<EventData | null>(null);

	const games = [
		{ id: 'coinflip', label: m.coinflip(), icon: CoinsDollarIcon },
		{ id: 'slots', label: m.slots(), icon: StarsIcon },
		{ id: 'mines', label: m.mines(), icon: BombIcon },
		{ id: 'dice', label: m.dice(), icon: DiceIcon },
		{ id: 'tower', label: m.tower(), icon: ElectricTower01Icon },
		{ id: 'blackjack', label: m.blackjack(), icon: SpadesIcon },
		{ id: 'higherlower', label: m.higher_lower(), icon: CurvyUpDownDirectionIcon },
		{ id: 'roulette', label: m.roulette(), icon: CircleIcon },
		{ id: 'chicken', label: m.chicken(), icon: Target01Icon },
		{ id: 'duckrace', label: m.duck_race(), icon: RubberDuckIcon }
	];

	let shouldSignIn = $state(false);
	let balance = $state(0);
	const GAMES = ['coinflip', 'slots', 'mines', 'dice', 'tower', 'blackjack', 'higherlower', 'roulette', 'chicken', 'duckrace'];
	const LAST_GAME_KEY = 'rugplay:arcade-game';
	const GAME_LABELS: Record<string, string> = {
		coinflip: 'Coinflip',
		slots: 'Slots',
		mines: 'Mines',
		dice: 'Dice',
		tower: 'Tower',
		blackjack: 'Blackjack',
		higherlower: 'Higher/Lower',
		roulette: 'Roulette',
		chicken: 'Chicken',
		duckrace: m.duck_race()
	};
	const requestedGame = page.url.searchParams.get('game');
	let activeGame = $state(
		requestedGame && GAMES.includes(requestedGame) ? requestedGame : 'coinflip'
	);

	onMount(async () => {
		try {
			const res = await fetch('/api/events');
			if (res.ok) eventData = await res.json();
		} catch {}
		if (requestedGame && GAMES.includes(requestedGame)) return;
		try {
			const lastGame = localStorage.getItem(LAST_GAME_KEY);
			if (lastGame && GAMES.includes(lastGame)) selectGame(lastGame);
		} catch {
		}
	});

	function selectGame(game: string) {
		activeGame = game;
		try {
			localStorage.setItem(LAST_GAME_KEY, game);
		} catch {
		}
		const url = new URL(page.url);
		url.searchParams.set('game', game);
		replaceState(url, page.state);
	}

	// Filter activities to only show bets >= $1000
	const filteredActivities = $derived(
		$arcadeActivityStore.filter((activity) => activity.amount >= 1000).slice(0, 10)
	);

	function handleBalanceUpdate(newBalance: number) {
		balance = newBalance;

		if ($PORTFOLIO_SUMMARY) {
			PORTFOLIO_SUMMARY.update((data) =>
				data
					? {
							...data,
							baseCurrencyBalance: newBalance,
							totalValue: newBalance + data.totalCoinValue
						}
					: null
			);
		}
	}

	$effect(() => {
		if ($USER_DATA && $PORTFOLIO_SUMMARY) {
			balance = $PORTFOLIO_SUMMARY.baseCurrencyBalance;
		}
	});
</script>

<SEO
	title={m.arcade_catplay()}
	description="Play virtual arcade games with simulated currency in Catplay. Try coinflip, slots, and mines games using virtual money with no real-world value - purely for entertainment."
	keywords="virtual arcade simulation, coinflip game, slots game, mines game, virtual arcade, simulated games, entertainment games"
/>

<SignInConfirmDialog bind:open={shouldSignIn} />

<div class="page">
	<h1 class="card-2">{m.arcade()}</h1>

	{#if eventData?.active && eventData.multiplier > 1}
		<div class="spaced-5">
			<p class="copy-5">{m.label_all_winnings_multiplied_by({ label: eventData.label || eventData.multiplier + 'x Event' })} <span class="copy-4">{eventData.multiplier}x</span>!{eventData.endsAt ? ` ${m.ends_endsat({ endsAt: new Date(eventData.endsAt).toLocaleString() })}` : ''}</p>
		</div>
	{/if}

	{#if !$USER_DATA}
		<div class="center">
			<div class="part-2">
				<div class="note-4">{m.sign_in_to_play()}</div>
				<p class="note-7">{m.you_need_an_account_to_play()}</p>
				<Button onclick={() => (shouldSignIn = true)}>{m.sign_in()}</Button>
			</div>
		</div>
	{:else}
		<div class="arcade-stack">
			<div class="inline-box-9">
				{#each games as game (game.id)}
					<Button
						variant={activeGame === game.id ? 'default' : 'outline'}
						data-game={game.id}
						aria-pressed={activeGame === game.id}
						class="arcade-button"
						onclick={() => selectGame(game.id)}
					>
						<HugeiconsIcon icon={game.icon} class="" />
						<span class="copy-11">{game.label}</span>
					</Button>
				{/each}
			</div>

			{#if activeGame === 'coinflip'}
				<Coinflip bind:balance onBalanceUpdate={handleBalanceUpdate} />
			{:else if activeGame === 'slots'}
				<Slots bind:balance onBalanceUpdate={handleBalanceUpdate} />
			{:else if activeGame === 'mines'}
				<Mines bind:balance onBalanceUpdate={handleBalanceUpdate} />
			{:else if activeGame === 'dice'}
				<Dice bind:balance onBalanceUpdate={handleBalanceUpdate} />
			{:else if activeGame === 'tower'}
				<Tower bind:balance onBalanceUpdate={handleBalanceUpdate} />
			{:else if activeGame === 'blackjack'}
				<Blackjack bind:balance onBalanceUpdate={handleBalanceUpdate} />
			{:else if activeGame === 'higherlower'}
				<HigherLower bind:balance onBalanceUpdate={handleBalanceUpdate} />
			{:else if activeGame === 'roulette'}
				<Roulette bind:balance onBalanceUpdate={handleBalanceUpdate} />
			{:else if activeGame === 'chicken'}
				<Chicken bind:balance onBalanceUpdate={handleBalanceUpdate} />
			{:else if activeGame === 'duckrace'}
				<DuckRace bind:balance onBalanceUpdate={handleBalanceUpdate} />
			{/if}

			<Card>
				<CardHeader>
					<CardTitle>{m.live()}</CardTitle>
				</CardHeader>
				<CardContent>
					<div class="stack-3">
						{#if filteredActivities.length === 0}
							<div class="column-3">
								<HugeiconsIcon
									icon={PiggyBankIcon}
									class="arcade-icon"
								/>
								<h3 class="title-3">{m.waiting_for_activity()}</h3>
								<p class="note">
									{m.high_stakes_arcade_activity_will_appear()}
								</p>
							</div>
						{:else}
							{#each filteredActivities as activity (`${activity.userId}-${activity.game}-${activity.timestamp}`)}
								<div
									class="bar-7"
								>
									<div class="inline-box-2">
										<HoverCard.Root>
											<HoverCard.Trigger
												class="arcade-hover-card-trigger"
											>
												<button
													class="button-3"
													type="button"
													onclick={() => goto(`/user/${activity.username}`)}
												>
													<Avatar.Root class="avatar-2">
														<Avatar.Image
															src={getPublicUrl(activity.userImage ?? null)}
															alt={activity.username}
														/>
														<Avatar.Fallback class="copy-3"
															>{activity.username.charAt(0).toUpperCase()}</Avatar.Fallback
														>
													</Avatar.Root>
													<span class="title">@{activity.username}</span>
												</button>
											</HoverCard.Trigger>
											<HoverCard.Content class="hover-card-content" side="top" sideOffset={3}>
												<UserProfilePreview userId={parseInt(activity.userId)} />
											</HoverCard.Content>
										</HoverCard.Root>

										<span class="note"
											>{activity.won ? m.won_2() : m.lost()}</span
										>
										<span
											class="arcade-copy {activity.won
												? 'arcade-tone-up'
												: 'arcade-tone-down'}"
										>
											{formatValue(activity.amount)}
										</span>
										<span class="note">{m.on_game({ game: translateText(activity.game) })}</span>
									</div>

									<div class="inline-box-10">
										<HugeiconsIcon icon={Clock01Icon} class="icon-12" />
										<span class="badge">{formatRelativeTime(new Date(activity.timestamp))}</span
										>
									</div>
								</div>
							{/each}
						{/if}
					</div>
				</CardContent>
				<CardFooter>
					<p class="fine-print">{m.showing_bets_of_1_000_or()}</p>
				</CardFooter>
			</Card>
		</div>
	{/if}
</div>

<style>
	.spaced-5 {
		margin-bottom: 1.5rem;
		border-radius: var(--radius-2xl);
		background-color: var(--highlight);
		padding-inline: 1rem;
		padding-block: 0.75rem;
		color: var(--highlight-foreground);
	}

	:global(:where(.arcade-stack > :not(:last-child))) {
		margin-bottom: 2rem;
	}

	.inline-box-9 {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
	}

	:global(.arcade-button) {
		display: flex;
		height: auto;
		min-height: 2.25rem;
		flex-direction: column;
		gap: 0.125rem;
		padding-inline: 0.625rem;
		padding-block: 0.5rem;
	}

	@media (width >= 40rem) {
		:global(.arcade-button) {
			flex-direction: row;
			align-items: center;
			gap: 0.375rem;
			padding-inline: 0.75rem;
			padding-block: 0.375rem;
		}
	}

	.copy-11 {
		font-size: 11px;
		line-height: 1.25;
	}

	@media (width >= 40rem) {
		.copy-11 {
			font-size: 0.75rem;
			line-height: 1.25;
		}
	}

	.column-3 {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding-block: 2rem;
		text-align: center;
	}

	:global(.arcade-icon) {
		margin-bottom: 1rem;
		height: 3rem;
		width: 3rem;
		color: color-mix(in oklab, var(--muted-foreground) 50%, transparent);
	}

	.title-3 {
		margin-bottom: 0.5rem;
		font-size: 1rem;
		line-height: 1.5;
		font-weight: 700;
	}

	.bar-7 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding-block: 0.625rem;
	}

	:global(.arcade-hover-card-trigger) {
		cursor: pointer;
		font-weight: 500;
		text-underline-offset: 4px;
	}

	@media (hover: hover) {
		:global(.arcade-hover-card-trigger:hover) {
			text-decoration-line: underline;
		}
	}

	.button-3 {
		display: flex;
		cursor: pointer;
		align-items: center;
		gap: 0.5rem;
	}

	:global(.arcade-copy) {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	.inline-box-10 {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	:global(.arcade-tone-up) {
		color: var(--success);
	}

	:global(.arcade-tone-down) {
		color: var(--destructive);
	}
</style>
