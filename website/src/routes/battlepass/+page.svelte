<script lang="ts">
	import { onMount } from 'svelte';
	import * as Card from '$lib/components/ui/card';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Progress } from '$lib/components/ui/progress';
	import SEO from '$lib/components/self/SEO.svelte';
	import { toast } from 'svelte-sonner';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Calendar01Icon,
		CrownIcon,
		Tick01Icon,
		LockIcon,
		Award01Icon,
		GemIcon
	} from '@hugeicons/core-free-icons';
	import { USER_DATA } from '$lib/stores/user-data';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';
	import { goto } from '$app/navigation';
	import { formatValue } from '$lib/utils';

	interface Season {
		id: number;
		name: string;
		description: string;
		startsAt: string;
		endsAt: string;
		isActive: boolean;
	}
	interface Tier {
		id: number;
		seasonId: number;
		level: number;
		tier: string;
		taskDescription: string;
		taskType: string;
		taskTarget: number;
		rewardType: string;
		rewardAmount: string;
		rewardLabel: string;
	}
	interface Progress {
		level: number;
		xp: number;
		claimedTiers: string;
	}

	let season = $state<Season | null>(null);
	let tiers = $state<Tier[]>([]);
	let progress = $state<Progress | null>(null);
	let isVip = $state(false);
	let counts = $state<Record<string, number>>({});
	let loading = $state(true);
	let claiming = $state<number | null>(null);

	let claimedIds = $derived.by(() => {
		if (!progress) return [];
		try {
			const parsed = JSON.parse(progress.claimedTiers || '[]');
			return Array.isArray(parsed) ? parsed.map(Number).filter(Number.isInteger) : [];
		} catch {
			return [];
		}
	});
	let levels = $derived([...new Set(tiers.map((t) => t.level))].sort((a, b) => a - b));
	let currentLevel = $derived(progress?.level ?? 0);
	let claimedFreeCount = $derived(
		tiers.filter((tier) => tier.tier === 'free' && claimedIds.includes(tier.id)).length
	);
	let progressPct = $derived(
		levels.length > 0 ? Math.round((currentLevel / levels.length) * 100) : 0
	);

	function tierForLevel(tierType: 'free' | 'premium', level: number): Tier | undefined {
		return tiers.find((t) => t.tier === tierType && t.level === level);
	}

	function isTierComplete(tier: Tier): boolean {
		if (tier.taskType === 'manual') return false;
		return (counts[tier.taskType] ?? 0) >= tier.taskTarget;
	}

	function canClaim(tier: Tier): boolean {
		if (!progress || !season) return false;
		if (claimedIds.includes(tier.id)) return false;
		if (tier.tier === 'premium' && !isVip) return false;
		if (!isTierComplete(tier) && tier.taskType !== 'manual') return false;
		const earlierClaimed = tiers
			.filter((t) => t.seasonId === tier.seasonId && t.tier === tier.tier && t.level < tier.level)
			.every((t) => claimedIds.includes(t.id));
		if (!earlierClaimed) return false;
		const requiredLevel = Math.max(0, tier.level - 1);
		return progress.level >= requiredLevel;
	}

	function taskProgress(tier: Tier): { current: number; target: number; pct: number } {
		const current = Math.min(counts[tier.taskType] ?? 0, tier.taskTarget);
		const pct =
			tier.taskTarget > 0 ? Math.min(100, Math.round((current / tier.taskTarget) * 100)) : 100;
		return { current, target: tier.taskTarget, pct };
	}

	function gemReward(tier: Tier): { amount: number; cash: number } | null {
		if (tier.rewardType !== 'gems') return null;
		const amount = Math.round(Number(tier.rewardAmount) || 0);
		const cash = tier.tier === 'premium' ? amount * 25 : 0;
		return { amount, cash };
	}

	function formatDate(isoDate: string): string {
		const date = new Date(isoDate);
		if (Number.isNaN(date.getTime())) return isoDate.slice(0, 10);
		return date.toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			year: 'numeric',
			timeZone: 'UTC'
		});
	}

	async function load() {
		const res = await fetch('/api/battlepass');
		if (res.ok) {
			const d = await res.json();
			season = d.season;
			tiers = d.tiers;
			progress = d.progress;
			isVip = d.isVip;
			counts = d.counts ?? {};
		}
		loading = false;
	}

	onMount(async () => {
		await load();
	});

	let claimingAll = $state(false);
	let shouldSignIn = $state(false);

	let claimableTiers = $derived(tiers.filter((tier) => canClaim(tier)));

	async function claimAll() {
		if (claimingAll || claimableTiers.length === 0) return;
		if (!$USER_DATA) {
			shouldSignIn = true;
			return;
		}
		claimingAll = true;
		let claimed = 0;
		let failed = 0;
		const ordered = [...tiers]
			.filter((tier) => tier.tier === 'free' || isVip)
			.sort((a, b) => a.level - b.level || (a.tier === 'free' ? -1 : 1));

		// Walk level by level so nothing is skipped or unlocked early.
		for (const tier of ordered) {
			if (!canClaim(tier)) continue;
			try {
				const res = await fetch('/api/battlepass', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ action: 'claim', tierId: tier.id })
				});
				if (res.ok) {
					claimed++;
					if (progress) {
						progress = {
							...progress,
							claimedTiers: JSON.stringify([...claimedIds, tier.id]),
							level: tier.tier === 'free' ? Math.max(progress.level, tier.level) : progress.level
						};
					}
				} else failed++;
			} catch {
				failed++;
			}
		}
		await load();
		claimingAll = false;
		if (claimed > 0) toast.success(`Claimed ${claimed} reward${claimed !== 1 ? 's' : ''}!`);
		if (failed > 0) toast.error(`${failed} reward${failed !== 1 ? 's' : ''} failed to claim`);
	}

	async function claim(tier: Tier) {
		if (!$USER_DATA) {
			shouldSignIn = true;
			return;
		}
		claiming = tier.id;
		try {
			const res = await fetch('/api/battlepass', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action: 'claim', tierId: tier.id })
			});
			const d = await res.json();
			if (!res.ok) {
				toast.error(d.error || 'Failed to claim');
				await load();
				return;
			}
			toast.success(`Claimed: ${tier.rewardLabel || d.reward?.label}`);
		} finally {
			claiming = null;
			await load();
		}
	}
</script>

<SEO title="Battlepass" description="Complete tasks and earn rewards in the Catplay Battlepass." />

<SignInConfirmDialog bind:open={shouldSignIn} />

<div class="container mx-auto max-w-6xl p-6 pb-16">
	<header class="mb-6 flex flex-wrap items-end justify-between gap-3">
		<div>
			<h1 class="text-3xl font-bold">Battlepass</h1>
			<p class="mt-1 max-w-2xl text-muted-foreground">
				Complete tasks and claim rewards in order. Each season runs for 3 months.
			</p>
		</div>
		{#if season}
			<div class="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
				<HugeiconsIcon icon={Calendar01Icon} class="h-4 w-4 text-muted-foreground" />
				<span class="text-muted-foreground">Ends</span>
				<span class="font-medium">{formatDate(season.endsAt)}</span>
			</div>
		{/if}
	</header>

	{#if loading}
		<div class="space-y-3">
			<div class="h-28 animate-pulse rounded-xl border bg-muted/40"></div>
			<div class="h-96 animate-pulse rounded-xl border bg-muted/40"></div>
		</div>
	{:else if !season}
		<Card.Root>
			<Card.Content class="p-10 text-center">
				<HugeiconsIcon icon={Award01Icon} class="mx-auto h-8 w-8 text-muted-foreground" />
				<p class="mt-3 text-xl font-semibold">No active season</p>
				<p class="mt-1 text-sm text-muted-foreground">Check back soon.</p>
			</Card.Content>
		</Card.Root>
	{:else}
		<Card.Root class="mb-4">
			<Card.Content class="p-4 sm:p-5">
				<div class="flex flex-col gap-4 lg:flex-row lg:items-center">
					<div class="flex items-center gap-3">
						<div class="grid size-12 shrink-0 place-items-center rounded-lg bg-muted text-xl font-bold tabular-nums">
							{currentLevel}
						</div>
						<div>
							<p class="font-medium">
								Level {currentLevel}
								<span class="text-muted-foreground">/ {levels.length}</span>
							</p>
							<p class="text-sm text-muted-foreground">{claimedFreeCount} free rewards claimed</p>
						</div>
					</div>

					<div class="min-w-0 flex-1">
						<Progress value={currentLevel} max={levels.length || 1} />
						<div class="mt-2 flex justify-between text-xs text-muted-foreground">
							<span>Season progress</span>
							<span class="tabular-nums">{progressPct}%</span>
						</div>
					</div>

					<div class="flex flex-wrap items-center gap-2">
						{#if claimableTiers.length > 0}
							<Button onclick={claimAll} disabled={claimingAll}>
								{claimingAll ? 'Claiming...' : `Claim all (${claimableTiers.length})`}
							</Button>
						{/if}
						{#if !isVip}
							<Button variant="outline" onclick={() => goto('/vip')}>
								<HugeiconsIcon icon={CrownIcon} class="h-4 w-4 text-yellow-500" />
								Get VIP
							</Button>
						{:else}
							<Badge variant="outline" class="h-8 gap-1.5 px-3 text-yellow-600 dark:text-yellow-400">
								<HugeiconsIcon icon={CrownIcon} class="h-3.5 w-3.5" />
								VIP active
							</Badge>
						{/if}
					</div>
				</div>
			</Card.Content>
		</Card.Root>

		<Card.Root class="gap-0 overflow-hidden py-0">
			<Card.Header class="flex flex-row flex-wrap items-center justify-between gap-3 border-b py-4">
				<div>
					<Card.Title class="text-base">Reward track</Card.Title>
					<Card.Description>Free and premium rewards, claimed in level order.</Card.Description>
				</div>
				<div class="flex items-center gap-4 text-xs text-muted-foreground">
					<span>Free</span>
					<span class="flex items-center gap-1">
						<HugeiconsIcon icon={CrownIcon} class="h-3.5 w-3.5 text-yellow-500" />
						Premium
					</span>
				</div>
			</Card.Header>

			<div class="hidden border-b bg-muted/30 px-4 py-2 text-xs font-medium text-muted-foreground sm:grid sm:grid-cols-[56px_minmax(0,1fr)_minmax(0,1fr)] sm:gap-3">
				<span>Level</span>
				<span>Free reward</span>
				<span class="flex items-center gap-1">
					<HugeiconsIcon icon={CrownIcon} class="h-3.5 w-3.5 text-yellow-500" />
					Premium reward
				</span>
			</div>

			<div class="divide-y">
				{#each levels as level}
					{@const free = tierForLevel('free', level)}
					{@const premium = tierForLevel('premium', level)}
					{@const unlocked = currentLevel >= level}
					{@const isCurrent = currentLevel === level}
					{@const isNext = currentLevel === level - 1}

					<div class="grid gap-2 px-3 py-3 sm:grid-cols-[56px_minmax(0,1fr)_minmax(0,1fr)] sm:items-center sm:gap-3 sm:px-4 {isNext ? 'bg-muted/25' : ''}">
						<div class="flex items-center justify-between sm:justify-start">
							<span class="text-xs text-muted-foreground sm:hidden">Level</span>
							<span class="grid h-7 min-w-8 place-items-center rounded-md border px-1 text-xs font-semibold tabular-nums {isCurrent ? 'bg-primary text-primary-foreground' : unlocked ? 'bg-muted/40' : 'text-muted-foreground'}">
								{level}
							</span>
						</div>

						{#if free}
							{@const claimed = claimedIds.includes(free.id)}
							{@const claimable = canClaim(free)}
							{@const prog = taskProgress(free)}
							<div class="flex min-w-0 items-center justify-between gap-3 rounded-lg border px-3 py-2 {claimed ? 'bg-muted/30' : ''}">
								<div class="min-w-0">
									<p class="text-[11px] font-medium text-muted-foreground sm:hidden">Free</p>
									<p class="truncate text-xs text-muted-foreground" title={free.taskDescription}>
										{free.taskDescription}
									</p>
									<p class="mt-0.5 flex flex-wrap items-center gap-2 text-sm font-semibold {claimed ? 'text-muted-foreground' : ''}">
										<span>{@render rewardText(free)}</span>
										{#if !claimed && free.taskType !== 'manual'}
											<span class="text-xs font-normal tabular-nums text-muted-foreground">
												{prog.current}/{prog.target}
											</span>
										{/if}
									</p>
								</div>
								<div class="shrink-0">
									{#if claimed}
										<Badge variant="secondary" class="gap-1">
											<HugeiconsIcon icon={Tick01Icon} class="h-3 w-3" />
											Claimed
										</Badge>
									{:else if claimable}
										<Button
											size="sm"
											class="h-7 px-2.5 text-xs"
											onclick={() => claim(free)}
											disabled={claiming === free.id}
										>
											{claiming === free.id ? '...' : 'Claim'}
										</Button>
									{/if}
								</div>
							</div>
						{:else}
							<div class="rounded-lg border"></div>
						{/if}

						{#if premium}
							{@const claimed = claimedIds.includes(premium.id)}
							{@const claimable = canClaim(premium)}
							{@const prog = taskProgress(premium)}
							<div class="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-yellow-500/20 bg-yellow-500/[0.04] px-3 py-2">
								<div class="min-w-0">
									<p class="flex items-center gap-1 text-[11px] font-medium text-yellow-600 dark:text-yellow-400 sm:hidden">
										<HugeiconsIcon icon={CrownIcon} class="h-3 w-3" />
										Premium
									</p>
									<p class="truncate text-xs text-muted-foreground" title={premium.taskDescription}>
										{premium.taskDescription}
									</p>
									<p class="mt-0.5 flex flex-wrap items-center gap-2 text-sm font-semibold {claimed ? 'text-muted-foreground' : ''}">
										<span>{@render rewardText(premium)}</span>
										{#if !claimed && premium.taskType !== 'manual'}
											<span class="text-xs font-normal tabular-nums text-muted-foreground">
												{prog.current}/{prog.target}
											</span>
										{/if}
									</p>
								</div>
								<div class="shrink-0">
									{#if !isVip}
										<Badge variant="outline" class="gap-1 text-yellow-600 dark:text-yellow-400">
											<HugeiconsIcon icon={LockIcon} class="h-3 w-3" />
											VIP
										</Badge>
									{:else if claimed}
										<Badge variant="secondary" class="gap-1">
											<HugeiconsIcon icon={Tick01Icon} class="h-3 w-3" />
											Claimed
										</Badge>
									{:else if claimable}
										<Button
											size="sm"
											class="h-7 bg-yellow-500 px-2.5 text-xs text-black hover:bg-yellow-400"
											onclick={() => claim(premium)}
											disabled={claiming === premium.id}
										>
											{claiming === premium.id ? '...' : 'Claim'}
										</Button>
									{/if}
								</div>
							</div>
						{:else}
							<div class="rounded-lg border border-yellow-500/20 bg-yellow-500/[0.04]"></div>
						{/if}
					</div>
				{/each}
			</div>
		</Card.Root>
	{/if}
</div>

{#snippet rewardText(tier: Tier)}
	{@const gems = gemReward(tier)}
	{#if gems}
		<span class="inline-flex items-center gap-1">
			<HugeiconsIcon icon={GemIcon} class="h-3.5 w-3.5 shrink-0 text-yellow-500" />
			<span>{gems.amount}</span>
			{#if gems.cash > 0}
				<span class="font-normal text-muted-foreground">+ {formatValue(gems.cash)}</span>
			{/if}
		</span>
	{:else}
		{tier.rewardLabel || formatValue(Number(tier.rewardAmount))}
	{/if}
{/snippet}
