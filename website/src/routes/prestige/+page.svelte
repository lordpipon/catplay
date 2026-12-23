<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { translateText } from '$lib/i18n';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Alert, AlertDescription } from '$lib/components/ui/alert';
	import { Progress } from '$lib/components/ui/progress';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as Avatar from '$lib/components/ui/avatar';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		ArrowRight01Icon,
		Alert02Icon,
		Loading03Icon,
		StarIcon
	} from '@hugeicons/core-free-icons';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { USER_DATA } from '$lib/stores/user-data';
	import {
		formatValue,
		getPublicUrl,
		PRESTIGE_COLORS,
		PRESTIGE_COSTS,
		PRESTIGE_NAMES
	} from '$lib/utils';
	import SEO from '$lib/components/self/SEO.svelte';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';
	import ProfileBadges from '$lib/components/self/ProfileBadges.svelte';
	import PrestigeSkeleton from '$lib/components/self/skeletons/PrestigeSkeleton.svelte';
	import { haptic } from '$lib/stores/haptics';

	let isPrestiging = $state(false);
	let error = $state('');
	let shouldSignIn = $state(false);
	let loading = $state(true);
	let showConfirmDialog = $state(false);
	let confirmationText = $state('');
	let prestigeData = $state<any>(null);

	let userData = $derived($USER_DATA);

	const currentPrestige = $derived(prestigeData?.profile?.prestigeLevel || 0);
	const nextPrestige = $derived(currentPrestige + 1);
	const prestigeCost = $derived.by(() => {
		if (!prestigeData) return null;
		const nextLevel = currentPrestige + 1;
		return PRESTIGE_COSTS[nextLevel as keyof typeof PRESTIGE_COSTS] || null;
	});
	const prestigeName = $derived.by(() => {
		if (!prestigeData) return null;
		const nextLevel = currentPrestige + 1;
		return PRESTIGE_NAMES[nextLevel as keyof typeof PRESTIGE_NAMES] || null;
	});
	const currentBalance = $derived(prestigeData?.profile?.baseCurrencyBalance || 0);
	const holdingsValue = $derived(prestigeData?.stats?.holdingsValue || 0);
	const totalValue = $derived(prestigeData?.profile?.totalPortfolioValue || 0);
	const canAfford = $derived(prestigeCost ? currentBalance >= prestigeCost : false);
	const hasMaxPrestige = $derived(!prestigeCost);
	const progressPercentage = $derived(
		prestigeCost ? Math.min((currentBalance / prestigeCost) * 100, 100) : 100
	);
	const amountNeeded = $derived(prestigeCost ? Math.max(prestigeCost - currentBalance, 0) : 0);

	onMount(async () => {
		await fetchPrestigeData();
		loading = false;
	});

	async function fetchPrestigeData() {
		if (!userData) return;

		try {
			const response = await fetch('/api/prestige');
			if (!response.ok) throw new Error(m.failed_to_fetch_prestige_data());
			prestigeData = await response.json();
		} catch (e) {
			console.error('Failed to fetch prestige data:', e);
			toast.error(m.failed_to_load_prestige_data());
		}
	}

	async function handlePrestige() {
		if (!canAfford || !userData) return;

		isPrestiging = true;
		error = '';

		try {
			const response = await fetch('/api/prestige', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				}
			});

			const result = await response.json();

			if (!response.ok) {
				throw new Error(result.message || m.failed_to_prestige());
			}

			haptic.trigger('heavy');
			toast.success(m.congratulations_youve_reached_prestigename({ prestigeName: translateText(prestigeName ?? '') }));
			await fetchPrestigeData();
		} catch (err) {
			const errorMessage = err instanceof Error ? err.message : m.an_error_occurred();
			error = errorMessage;
			haptic.trigger('error');
			toast.error(translateText(errorMessage));
		} finally {
			isPrestiging = false;
			showConfirmDialog = false;
			confirmationText = '';
		}
	}

	function openConfirmDialog() {
		if (!canAfford || !userData) return;
		haptic.trigger('warning');
		showConfirmDialog = true;
	}

	function closeConfirmDialog() {
		showConfirmDialog = false;
		confirmationText = '';
	}
	$effect(() => {
		console.log(currentPrestige);
	});
	const canConfirmPrestige = $derived(confirmationText.toUpperCase() === 'PRESTIGE');
</script>

<SEO
	title={m.prestige_catplay()}
	description="Advance your trading status and reset your progress for prestige rewards in the Catplay cryptocurrency simulation."
	noindex={true}
/>

<SignInConfirmDialog bind:open={shouldSignIn} />

<Dialog.Root bind:open={showConfirmDialog}>
	<Dialog.Content class="dialog-content">
		<Dialog.Header>
			<Dialog.Title class="inline-box">
				<HugeiconsIcon icon={Alert02Icon} class="prestige-icon-20" />
				{m.confirm()}
			</Dialog.Title>
			<Dialog.Description>
				{m.this_action_is_permanent_and_cannot()}
			</Dialog.Description>
		</Dialog.Header>

		<div class="card-content-2">
			<Alert variant="destructive">
				<HugeiconsIcon icon={Alert02Icon} class="icon-16" />
				<AlertDescription>
					<strong>{m.you_will_lose()}</strong>
					<ul class="prestige-list">
						<li>{m.cash_balance_currentbalance({ currentBalance: formatValue(currentBalance) })}</li>
						{#if holdingsValue > 0}
							<li>{m.all_coin_holdings_worth_holdingsvalue({ holdingsValue: formatValue(holdingsValue) })}</li>
						{/if}
						<li>{m.total_portfolio_value_totalvalue({ totalValue: formatValue(totalValue) })}</li>
					</ul>
					<strong class="strong">{m.you_will_gain()}</strong>
					<ul class="prestige-list-2">
						<li>{m.more_money_in_daily_rewards()}</li>
						<li>{m.a_daily_reward_cooldown_reset_streak()}</li>
						<li>{m.prestige_badge_and_status()}</li>
					</ul>
					{m.we_will_automatically_sell_all_your()}
				</AlertDescription>
			</Alert>

			<div class="stack">
				<Label for="confirmation" class="user-name">{m.type_prestige_to_confirm()}</Label>
				<Input
					id="confirmation"
					bind:value={confirmationText}
					placeholder={m.type_prestige_here()}
					class="prestige-input"
				/>
			</div>
		</div>

		<Dialog.Footer>
			<Button variant="ghost" onclick={closeConfirmDialog}>{m.cancel()}</Button>
			<Button onclick={handlePrestige} disabled={!canConfirmPrestige || isPrestiging}>
				{#if isPrestiging}
					<HugeiconsIcon icon={Loading03Icon} class="icon" />
					{m.advancing()}
				{:else}
					{m.proceed()}
				{/if}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<div class="page">
	<header class="header">
		<div>
			<div class="input">
				<h1>{m.prestige()}</h1>
			</div>
			<p class="note-3">{m.reset_your_progress_to_advance_your()}</p>
		</div>
	</header>

	{#if loading}
		<PrestigeSkeleton />
	{:else if !userData}
		<div class="center">
			<div class="part-2">
				<div class="note-4">{m.sign_in_to_prestige()}</div>
				<p class="note-7">{m.you_need_an_account_to_prestige()}</p>
				<Button onclick={() => (shouldSignIn = true)}>{m.sign_in()}</Button>
			</div>
		</div>
	{:else}
		<div class="grid-box-4">
			<div class="column-3">
				<Card.Root class="prestige-card">
					<Card.Header>
						<Card.Title>{m.how()}</Card.Title>
					</Card.Header>
					<Card.Content class="card-content-2">
						<div class="grid-box-5">
							<div class="inline-box-5">
								<div
									class="center-3"
								>
									1
								</div>
								<div>
									<p class="copy-2">{m.meet_requirements()}</p>
									<p class="note">
										{m.accumulate_enough_cash_to_afford_the()}
									</p>
								</div>
							</div>
							<div class="inline-box-5">
								<div
									class="center-3"
								>
									2
								</div>
								<div>
									<p class="copy-2">{m.reset_progress()}</p>
									<p class="note">
										{m.all_cash_and_holdings_are_erased()}
									</p>
								</div>
							</div>
							<div class="inline-box-5">
								<div
									class="center-3"
								>
									3
								</div>
								<div>
									<p class="copy-2">{m.gain_status()}</p>
									<p class="note">
										{m.earn_an_exclusive_prestige_title_enhanced()}
									</p>
								</div>
							</div>
						</div>
					</Card.Content>
				</Card.Root>

				{#if !hasMaxPrestige}
					<Card.Root class="prestige-card-2">
						<Card.Header>
							<Card.Title>{m.progress()}</Card.Title>
						</Card.Header>
						<Card.Content class="prestige-card-content">
							<div class="card-content-3">
								<div class="stack">
									<div class="bar-7">
										<span class="copy-2">{m.progress_to_prestigename({ prestigeName: translateText(prestigeName ?? '') })}</span>
										<span class="badge">{progressPercentage.toFixed(1)}%</span>
									</div>
									<Progress aria-label={m.progress()} value={progressPercentage} class="prestige-progress" />
								</div>

								<div class="part-9">
									<table class="table-box">
										<tbody class="part-8">
											<tr>
												<td class="cell">{m.required()}</td>
												<td class="cell-2">
													{formatValue(prestigeCost || 0)}
												</td>
											</tr>
											<tr>
												<td class="cell">{m.your_cash()}</td>
												<td
													class="cell-2"
													class:tone-up-2={canAfford}
													class:tone-down-2={!canAfford}
												>
													{formatValue(currentBalance)}
												</td>
											</tr>
											{#if !canAfford}
												<tr>
													<td class="cell">{m.still_needed()}</td>
													<td class="cell-3">
														{formatValue(amountNeeded)}
													</td>
												</tr>
											{/if}
										</tbody>
									</table>
								</div>
							</div>

							{#if !canAfford}
								<Label>{m.tip_sell_coin_holdings()}</Label>
							{:else}
								<Alert variant="destructive">
									<HugeiconsIcon icon={Alert02Icon} class="icon-16" />
									<AlertDescription>{m.prestiging_is_permanent_and_cannot_be()}</AlertDescription>
								</Alert>
							{/if}

							<Button
								onclick={canAfford ? openConfirmDialog : undefined}
								disabled={!canAfford || isPrestiging}
								class="button"
								size="lg"
								variant={canAfford ? 'default' : 'secondary'}
							>
								{#if isPrestiging}
									<HugeiconsIcon icon={Loading03Icon} class="icon" />
									{m.advancing_to_prestigename({ prestigeName: translateText(prestigeName ?? '') })}
								{:else if !canAfford}
									{m.need_amountneeded_more_to_prestige({ amountNeeded: formatValue(amountNeeded) })}
								{:else}
									{m.lets_go()}
								{/if}
							</Button>
						</Card.Content>
					</Card.Root>
				{:else}
					<Card.Root class="prestige-card-2">
						<Card.Content class="spaced-3">
							<HugeiconsIcon icon={StarIcon} class="prestige-icon-80" />
							<h3 class="title-3">{m.youre_a_star()}</h3>
							<p class="tone-muted">
								{m.you_have_reached_the_highest_prestige()}
							</p>
						</Card.Content>
					</Card.Root>
				{/if}

				{#if error}
					<Alert class="prestige-alert">
						<HugeiconsIcon icon={Alert02Icon} class="icon-16" />
						<AlertDescription class="tone-down">
							{translateText(error)}
						</AlertDescription>
					</Alert>
				{/if}
			</div>

			<div class="column">
				{#if userData}
					<Card.Root class="prestige-card-3">
						<Card.Header>
							<Card.Title>{m.preview()}</Card.Title>
						</Card.Header>
						<Card.Content class="card-content-2">
							<div class="stack">
								<Label class="fine-print">{m.current()}</Label>
								<div class="inline-box-9">
									<Avatar.Root class="prestige-avatar">
										<Avatar.Image src={getPublicUrl(userData.image)} alt={userData.name} />
										<Avatar.Fallback class="title"
											>{userData.name?.charAt(0) || '?'}</Avatar.Fallback
										>
									</Avatar.Root>
									<div class="sized">
										<div class="inline-box-6">
											<h4 class="ellipsis">{userData.name}</h4>
											<ProfileBadges
												user={{
													...userData,
													id: parseInt(userData.id),
													prestigeLevel: currentPrestige,
													createdAt: new Date(),
													totalPortfolioValue: totalValue,
													loginStreak: 0,
													arcadeWins: 0,
													arcadeLosses: 0
												} as any}
												showId={false}
												size="sm"
											/>
										</div>
										<p class="fine-print-2">@{userData.username}</p>
									</div>
								</div>
							</div>

							<div class="stack">
								<Label class="fine-print">{m.after()}</Label>
								<div
									class="prestige-inline"
								>
									<Avatar.Root class="prestige-avatar">
										<Avatar.Image src={getPublicUrl(userData.image)} alt={userData.name} />
										<Avatar.Fallback class="title"
											>{userData.name?.charAt(0) || '?'}</Avatar.Fallback
										>
									</Avatar.Root>
									<div class="sized">
										<div class="inline-box-6">
											<h4 class="ellipsis">{userData.name}</h4>
											<ProfileBadges
												user={{
													...userData,
													id: parseInt(userData.id),
													prestigeLevel: nextPrestige,
													createdAt: new Date(),
													totalPortfolioValue: totalValue,
													loginStreak: 0,
													arcadeWins: 0,
													arcadeLosses: 0
												} as any}
												showId={false}
												size="sm"
											/>
										</div>
										<p class="fine-print-2 after-name">@{userData.username}</p>
									</div>
								</div>
							</div>
							<p class="copy-3">{m.you_also_get_25_more_daily()}</p>
						</Card.Content>
					</Card.Root>
				{/if}

				<Card.Root class="prestige-card-3">
					<Card.Header>
						<Card.Title>{m.levels()}</Card.Title>
					</Card.Header>
					<Card.Content>
						{#each Object.entries(PRESTIGE_COSTS) as [level, cost]}
							{@const levelNum = parseInt(level)}
							{@const isCurrentNext = levelNum === nextPrestige && !hasMaxPrestige}
							{@const isAchieved = levelNum <= currentPrestige}
							<div
								class="bar-8"
								class:dimmed={!isAchieved && !isCurrentNext}
							>
								<div class="inline-box">
									{#if isAchieved}
										<HugeiconsIcon
											icon={StarIcon}
											class="icon-16 {PRESTIGE_COLORS[levelNum as 1] as string}"
										/>
									{:else if isCurrentNext}
										<HugeiconsIcon icon={ArrowRight01Icon} class="prestige-icon-16" />
									{:else}
										<div class="icon-16"></div>
									{/if}
									<span class="user-name" class:prestige-tone-warning={isAchieved}>
										{PRESTIGE_NAMES[levelNum as keyof typeof PRESTIGE_NAMES]}
									</span>
								</div>
								<span class="copy-11">{formatValue(cost)}</span>
							</div>
						{/each}
					</Card.Content>
				</Card.Root>
			</div>
		</div>
	{/if}
</div>

<style>
	/* Sits on the gold preview box. */
	.after-name {
		color: inherit;
	}

	:global(.prestige-icon-20) {
		height: 1.25rem;
		width: 1.25rem;
		color: var(--destructive);
	}

	:global(.prestige-list) {
		margin-top: 0.5rem;
		list-style-type: disc;
		padding-left: 1rem;
	}

	:global(:where(.prestige-list > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	.strong {
		margin-top: 0.5rem;
		display: block;
		color: var(--success);
	}

	:global(.prestige-list-2) {
		margin-top: 0.25rem;
		list-style-type: disc;
		padding-left: 1rem;
	}

	:global(:where(.prestige-list-2 > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	:global(.prestige-input) {
		text-transform: uppercase;
	}

	.column-3 {
		display: flex;
		flex-direction: column;
	}

	@media (width >= 64rem) {
		.column-3 {
			grid-column: span 2 / span 2;
		}
	}

	:global(.prestige-card) {
		margin-bottom: 1.5rem;
		gap: 0.25rem;
	}

	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 1rem;
	}

	@media (width >= 48rem) {
		.grid-box-5 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.center-3 {
		display: flex;
		height: 1.5rem;
		width: 1.5rem;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background-color: color-mix(in oklab, var(--primary) 10%, transparent);
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		color: var(--primary);
	}

	:global(.prestige-card-2) {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 0.25rem;
	}

	:global(.prestige-card-content) {
		display: flex;
		flex: 1;
		flex-direction: column;
	}

	:global(:where(.prestige-card-content > :not(:last-child))) {
		margin-bottom: 1.5rem;
	}

	.bar-7 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(.prestige-progress) {
		height: 0.5rem;
	}

	.part-9 {
		overflow: hidden;
		border-radius: var(--radius-xl);
		border-style: solid;
		border-width: 1px;
	}

	.table-box {
		width: 100%;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.cell {
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
		font-weight: 500;
		color: var(--muted-foreground);
	}

	.cell-2 {
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
		text-align: right;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	.cell-3 {
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
		text-align: right;
		font-weight: 700;
		color: var(--destructive);
		font-variant-numeric: tabular-nums;
	}

	:global(.prestige-icon-80) {
		margin-inline: auto;
		margin-bottom: 1.5rem;
		height: 5rem;
		width: 5rem;
		color: var(--warning);
	}

	.title-3 {
		margin-bottom: 0.75rem;
		font-size: 1.5rem;
		line-height: 1.3333;
		font-weight: 700;
	}

	:global(.prestige-alert) {
		margin-top: 1.5rem;
	}

	:global(.prestige-card-3) {
		flex: 1;
		gap: 0.25rem;
	}

	.inline-box-9 {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding: 0.75rem;
	}

	:global(.prestige-avatar) {
		height: 2.5rem;
		width: 2.5rem;
		flex-shrink: 0;
	}

	:global(.prestige-inline) {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 2px;
		border-color: color-mix(in oklab, var(--warning) 30%, transparent);
		background-color: color-mix(in oklab, var(--warning) 50%, transparent);
		padding: 0.75rem;
	}

	:global(.prestige-inline:is(.dark *)) {
		background-color: color-mix(in oklab, var(--warning) 20%, transparent);
	}

	.bar-8 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-block: 0.25rem;
	}

	:global(.prestige-icon-16) {
		height: 1rem;
		width: 1rem;
		color: var(--info);
	}

	.copy-11 {
		font-size: 0.75rem;
		line-height: 1.3333;
		font-variant-numeric: tabular-nums;
	}

	.tone-up-2 {
		color: var(--success);
	}

	.tone-down-2 {
		color: var(--destructive);
	}

	.dimmed {
		opacity: 80%;
	}

	:global(.prestige-tone-warning) {
		color: var(--warning);
	}

</style>
