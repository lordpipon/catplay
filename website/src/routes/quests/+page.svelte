<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { translateText } from '$lib/i18n';
	import { onMount } from 'svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Tabs from '$lib/components/ui/tabs';
	import { Button } from '$lib/components/ui/button';
	import SEO from '$lib/components/self/SEO.svelte';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { GemIcon, Tick01Icon } from '@hugeicons/core-free-icons';
	import { toast } from 'svelte-sonner';
	import { USER_DATA } from '$lib/stores/user-data';
	import { formatValue } from '$lib/utils';

	type Period = 'daily' | 'weekly' | 'monthly';
	type Difficulty = 'easy' | 'medium' | 'hard' | 'extreme';

	interface QuestProgress {
		current: number;
		target: number;
		pct: number;
		claimed: boolean;
		claimedAt: string | null;
	}

	interface Quest {
		id: number;
		period: Period;
		difficulty: Difficulty;
		title: string;
		taskDescription: string;
		taskType: string;
		taskTarget: number;
		rewardType: string;
		rewardAmount: string;
		rewardLabel: string | null;
		gemReward: number;
		sortOrder: number;
		progress: QuestProgress;
	}

	interface QuestsData {
		signedIn: boolean;
		periodKeys: Record<Period, string>;
		resetAt: Record<Period, string>;
		quests: Quest[];
	}

	const periods: { value: Period; label: string; note: string }[] = [
		{ value: 'daily', label: m.daily_quests(), note: m.short_goals_that_reset_every_day() },
		{ value: 'weekly', label: m.weekly_quests(), note: m.longer_goals_that_reset_every_monday() },
		{ value: 'monthly', label: m.monthly_quests(), note: m.the_longest_goals_reset_on_the() }
	];
	const difficulties: { value: Difficulty; label: string }[] = [
		{ value: 'easy', label: m.easy() },
		{ value: 'medium', label: m.medium() },
		{ value: 'hard', label: m.hard() },
		{ value: 'extreme', label: m.extreme() }
	];

	let data = $state<QuestsData | null>(null);
	let loading = $state(true);
	let period = $state('daily');
	let difficulty = $state('easy');
	let claiming = $state<number | null>(null);
	let shouldSignIn = $state(false);

	let activePeriod = $derived(periods.find((item) => item.value === period) ?? periods[0]);
	let visibleQuests = $derived(
		data?.quests.filter(
			(q) => String(q.period) === period && String(q.difficulty) === difficulty
		) ?? []
	);

	async function load() {
		const res = await fetch('/api/quests');
		if (res.ok) data = await res.json();
		loading = false;
	}

	onMount(() => {
		load();
	});

	function rewardParts(quest: Quest) {
		const parts: string[] = [];
		if (quest.rewardType !== 'gems' && Number(quest.rewardAmount) > 0)
			parts.push(translateText(quest.rewardLabel) || formatValue(Number(quest.rewardAmount)));
		if (Number(quest.gemReward) > 0) parts.push(m.gemreward_gems({ gemReward: quest.gemReward }));
		return parts.join(' + ');
	}

	async function claim(quest: Quest) {
		if (!$USER_DATA) {
			shouldSignIn = true;
			return;
		}
		claiming = quest.id;
		try {
			const res = await fetch('/api/quests', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action: 'claim', questId: quest.id, period: quest.period })
			});
			const result = await res.json();
			if (!res.ok) {
				toast.error(translateText(result.error || m.failed_to_claim()));
				await load();
				return;
			}
			const reward = result.reward;
			const parts = [
				reward?.amount > 0 ? formatValue(Number(reward.amount)) : '',
				reward?.gems > 0 ? m.gems_gems({ gems: reward.gems }) : ''
			].filter(Boolean);
			toast.success(m.claimed_parts({ parts: parts.join(' + ') || quest.title }));
			await load();
		} catch {
			toast.error(m.failed_to_claim_reward());
		} finally {
			claiming = null;
		}
	}
</script>

<SEO title={m.quests()} description="Complete daily, weekly, and monthly quests for cash and gems." />
<SignInConfirmDialog bind:open={shouldSignIn} />

<div class="page spaced-5">
	<header class="card-2">
		<h1>{m.quests()}</h1>
		<p class="note-8">{m.small_goals_that_refresh_on_their()}</p>
	</header>

	{#if loading}
		<div class="grid-box-5">
			{#each Array(4) as _}
				<div class="placeholder-2"></div>
			{/each}
		</div>
	{:else}
		<Tabs.Root bind:value={period}>
			<Tabs.List class="quests-tabs-list">
				{#each periods as item (item.value)}
					<Tabs.Trigger
						value={item.value}
					>
						{item.label}
					</Tabs.Trigger>
				{/each}
			</Tabs.List>

			<Tabs.Content value={period} class="quests-tabs-content">
				<p class="note-2">{activePeriod.note}</p>

				<Tabs.Root bind:value={difficulty}>
					<Tabs.List class="card-3">
						{#each difficulties as level (level.value)}
							<Tabs.Trigger
								value={level.value}
							>
								{level.label}
							</Tabs.Trigger>
						{/each}
					</Tabs.List>

					<Tabs.Content value={difficulty} class="quests-tabs-content">
						{#if visibleQuests.length === 0}
							<Card.Root class="quests-card">
								<p class="note">{m.no_quests_here_yet()}</p>
							</Card.Root>
						{:else}
							<div class="grid-box-5">
								{#each visibleQuests as quest (quest.id)}
									{@const complete = quest.progress.current >= quest.progress.target}
									<Card.Root class="quests-card-2">
										<div class="bar-4">
											<div class="sized-2">
												<p class="ellipsis-4">{quest.title}</p>
												<p class="fine-print-6">{translateText(quest.taskDescription)}</p>
											</div>
										</div>

										<div class="sized-3" aria-hidden="true">
											<div
												class="quests-dot {quest.progress.claimed ? 'quests-fill-up' : 'quests-fill-primary'}"
												style="width:{quest.progress.pct}%"
											></div>
										</div>

										<div class="bar-7">
											<span class="fine-print-5">
												{quest.progress.current}<span class="copy-11">/{quest.progress.target}</span>
											</span>
											<span class="inline-box-9">
												{#if quest.rewardType === 'gems'}
													<HugeiconsIcon icon={GemIcon} class="quests-icon-14" />
												{:else}
													{translateText(quest.rewardLabel) || formatValue(Number(quest.rewardAmount))}
												{/if}
												{#if Number(quest.gemReward) > 0}
													<span class="inline-box-10">
														<HugeiconsIcon icon={GemIcon} class="quests-icon-14-2" />
														{quest.gemReward}
													</span>
												{/if}
											</span>
											{#if quest.progress.claimed}
												<span class="inline-box-11 ">
													<HugeiconsIcon icon={Tick01Icon} class="quests-icon-14-2" /> {m.claimed_2()}
												</span>
											{:else}
												<Button
													size="xs"
													class="quests-button"
													disabled={!complete || claiming === quest.id}
													onclick={() => claim(quest)}
													title={rewardParts(quest)}
												>
													{claiming === quest.id ? '...' : complete ? m.claim() : m.in_progress()}
												</Button>
											{/if}
										</div>
									</Card.Root>
								{/each}
							</div>
						{/if}
					</Tabs.Content>
				</Tabs.Root>
			</Tabs.Content>
		</Tabs.Root>
	{/if}
</div>

<style>
	.spaced-5 {
		padding-bottom: 4rem;
	}

	.note-8 {
		margin-top: 0.25rem;
		color: var(--muted-foreground);
	}

	.grid-box-5 {
		display: grid;
		gap: 1rem;
	}

	@media (width >= 48rem) {
		.grid-box-5 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	.placeholder-2 {
		height: 10rem;
		animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		background-color: var(--muted);
	}

	:global(.quests-tabs-list) {
		margin-bottom: 1rem;
		width: 100%;
		justify-content: flex-start;
	}

	:global(.quests-tabs-content) {
		outline-style: none;
	}

	:global(.quests-card) {
		padding: 2rem;
		text-align: center;
	}

	:global(.quests-card-2) {
		gap: 0.75rem;
	}

	.fine-print-6 {
		margin-top: 0.125rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.sized-3 {
		height: 0.375rem;
		width: 100%;
		overflow: hidden;
		border-radius: var(--radius-sm);
		background-color: var(--accent);
	}

	:global(.quests-dot) {
		height: 100%;
		border-radius: 9999px;
		transition-property: width;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 300ms;
	}

	.bar-7 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.copy-11 {
		color: var(--muted-foreground);
	}

	.inline-box-9 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 0.375rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
	}

	:global(.quests-icon-14) {
		width: 0.875rem;
		height: 0.875rem;
		color: var(--info);
	}

	.inline-box-10 {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
	}

	:global(.quests-icon-14-2) {
		width: 0.875rem;
		height: 0.875rem;
	}

	.inline-box-11 {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 700;
		color: var(--success);
	}

	:global(.quests-button) {
		border-radius: var(--radius-md);
		padding-inline: 0.75rem;
	}

	:global(.quests-fill-up) {
		background-color: var(--success);
	}

	:global(.quests-fill-primary) {
		background-color: var(--primary);
	}
</style>
