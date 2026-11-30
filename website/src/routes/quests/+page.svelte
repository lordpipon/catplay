<script lang="ts">
	import { onMount } from 'svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Tabs from '$lib/components/ui/tabs';
	import { Button } from '$lib/components/ui/button';
	import SEO from '$lib/components/self/SEO.svelte';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { File01Icon, GemIcon, Tick01Icon } from '@hugeicons/core-free-icons';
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
		{ value: 'daily', label: 'Daily quests', note: 'Short goals that reset every day' },
		{ value: 'weekly', label: 'Weekly quests', note: 'Longer goals that reset every Monday' },
		{ value: 'monthly', label: 'Monthly quests', note: 'The longest goals, reset on the 1st' }
	];
	const difficulties: { value: Difficulty; label: string }[] = [
		{ value: 'easy', label: 'Easy' },
		{ value: 'medium', label: 'Medium' },
		{ value: 'hard', label: 'Hard' },
		{ value: 'extreme', label: 'Extreme' }
	];

	let data = $state<QuestsData | null>(null);
	let loading = $state(true);
	let period = $state<string>('daily');
	let difficulty = $state<string>('easy');
	let claiming = $state<number | null>(null);
	let shouldSignIn = $state(false);

	let visibleQuests = $derived(
		data?.quests.filter((q) => String(q.period) === period && String(q.difficulty) === difficulty) ?? []
	);

	async function load() {
		const res = await fetch('/api/quests');
		if (res.ok) data = await res.json();
		loading = false;
	}

	onMount(() => {
		load();
	});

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
				toast.error(result.error || 'Failed to claim');
				await load();
				return;
			}
			toast.success(`Claimed: ${quest.rewardLabel || formatValue(Number(quest.rewardAmount))}`);
			await load();
		} catch {
			toast.error('Failed to claim reward');
		} finally {
			claiming = null;
		}
	}
</script>

<SEO title="Quests" description="Complete daily, weekly, and monthly quests for rewards." />
<SignInConfirmDialog bind:open={shouldSignIn} />

<div class="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6">
	<Card.Root class="mb-5 gap-3 rounded-2xl p-5 sm:p-6">
		<div class="flex items-start justify-between gap-4">
			<div class="flex min-w-0 items-center gap-3">
				<span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
					<HugeiconsIcon icon={File01Icon} class="size-5" />
				</span>
				<div class="min-w-0">
					<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Quests</h1>
					<p class="mt-1 text-sm text-muted-foreground">
						Small goals that refresh on their own. Rewards stay modest to keep the economy healthy.
					</p>
				</div>
			</div>
			{#if data}
				<span class="hidden shrink-0 rounded-full bg-muted px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground sm:inline-flex">
					{data.signedIn ? 'Progress saved' : 'Sign in to track'}
				</span>
			{/if}
		</div>
	</Card.Root>

	{#if loading}
		<div class="grid gap-3 md:grid-cols-2">
			{#each Array(4) as _}
				<div class="h-40 animate-pulse rounded-2xl border border-border bg-muted/40"></div>
			{/each}
		</div>
	{:else}
		<Tabs.Root bind:value={period}>
			<Tabs.List class="grid h-auto grid-cols-1 gap-1 rounded-2xl bg-muted/60 p-1 sm:grid-cols-3">
				{#each periods as item (item.value)}
					<Tabs.Trigger value={item.value} class="rounded-xl px-3 py-2 text-xs font-semibold sm:text-sm">
						{item.label}
					</Tabs.Trigger>
				{/each}
			</Tabs.List>

			{#each periods as item (item.value)}
				<Tabs.Content value={item.value} class="mt-4 outline-none">
					<p class="mb-3 text-sm text-muted-foreground">{item.note}</p>
					<Tabs.Root bind:value={difficulty}>
						<Tabs.List class="grid h-auto grid-cols-2 gap-1 rounded-2xl bg-muted/40 p-1 sm:grid-cols-4">
							{#each difficulties as level (level.value)}
								<Tabs.Trigger value={level.value} class="rounded-xl px-3 py-1.5 text-xs font-semibold capitalize">
									{level.label}
								</Tabs.Trigger>
							{/each}
						</Tabs.List>

						{#each difficulties as level (level.value)}
							<Tabs.Content value={level.value} class="mt-4 outline-none">
								{#if visibleQuests.length === 0}
									<Card.Root class="rounded-2xl p-8 text-center">
										<p class="text-sm text-muted-foreground">No quests here yet.</p>
									</Card.Root>
								{:else}
									<div class="grid gap-3 md:grid-cols-2">
										{#each visibleQuests as quest (quest.id)}
											{@const complete = quest.progress.current >= quest.progress.target}
											<Card.Root class="gap-3 rounded-2xl p-4">
												<div class="flex items-start justify-between gap-3">
													<div class="min-w-0">
														<p class="truncate text-sm font-semibold">{quest.title}</p>
														<p class="mt-0.5 text-xs text-muted-foreground">{quest.taskDescription}</p>
													</div>
													<span class="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
														{quest.difficulty}
													</span>
												</div>

												<div class="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
													<div
														class="h-full rounded-full transition-[width] duration-300 {quest.progress.claimed ? 'bg-emerald-500' : 'bg-primary'}"
														style="width:{quest.progress.pct}%"
													></div>
												</div>

												<div class="flex flex-wrap items-center justify-between gap-2">
													<span class="font-mono text-xs tabular-nums text-muted-foreground">
														{quest.progress.current}<span class="text-foreground/30">/{quest.progress.target}</span>
													</span>
													<span class="flex items-center gap-1.5 text-sm font-bold">
														{#if quest.rewardType === 'gems'}
															<HugeiconsIcon icon={GemIcon} class="size-3.5 text-amber-500" />
														{/if}
														{quest.rewardLabel || formatValue(Number(quest.rewardAmount))}
													</span>
													{#if quest.progress.claimed}
														<span class="flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
															<HugeiconsIcon icon={Tick01Icon} class="size-3.5" /> Claimed
														</span>
													{:else}
														<Button
															size="xs"
															class="rounded-lg px-3"
															disabled={!complete || claiming === quest.id}
															onclick={() => claim(quest)}
														>
															{claiming === quest.id ? '...' : complete ? 'Claim' : 'In progress'}
														</Button>
													{/if}
												</div>
											</Card.Root>
										{/each}
									</div>
								{/if}
							</Tabs.Content>
						{/each}
					</Tabs.Root>
				</Tabs.Content>
			{/each}
		</Tabs.Root>
	{/if}
</div>
