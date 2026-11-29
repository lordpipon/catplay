<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import SEO from '$lib/components/self/SEO.svelte';
	import { toast } from 'svelte-sonner';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { CrownIcon, Tick01Icon, LockIcon, Award01Icon, GemIcon } from '@hugeicons/core-free-icons';
	import { USER_DATA } from '$lib/stores/user-data';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';
	import { goto } from '$app/navigation';
	import { formatValue } from '$lib/utils';

	interface Season { id: number; name: string; description: string; startsAt: string; endsAt: string; isActive: boolean; }
	interface Tier { id: number; seasonId: number; level: number; tier: string; taskDescription: string; taskType: string; taskTarget: number; rewardType: string; rewardAmount: string; rewardLabel: string; }
	interface Progress { level: number; xp: number; claimedTiers: string; }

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
	let levels = $derived([...new Set(tiers.map(t => t.level))].sort((a, b) => a - b));
	let currentLevel = $derived(progress?.level ?? 0);

	function tierForLevel(tierType: 'free' | 'premium', level: number): Tier | undefined {
		return tiers.find(t => t.tier === tierType && t.level === level);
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
		const requiredLevel = tier.taskType === 'manual' ? Math.max(0, tier.level - 1) : tier.level;
		return progress.level >= requiredLevel;
	}

	function taskProgress(tier: Tier): { current: number; target: number; pct: number } {
		const current = Math.min(counts[tier.taskType] ?? 0, tier.taskTarget);
		const pct = tier.taskTarget > 0 ? Math.min(100, Math.round((current / tier.taskTarget) * 100)) : 100;
		return { current, target: tier.taskTarget, pct };
	}

	function gemReward(tier: Tier): { amount: number; cash: number } | null {
		if (tier.rewardType !== 'gems') return null;
		const amount = Math.round(Number(tier.rewardAmount) || 0);
		const cash = tier.tier === 'premium' ? amount * 25 : 0;
		return { amount, cash };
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

	let claimableTiers = $derived(tiers.filter(tier => canClaim(tier)));

	async function claimAll() {
		if (claimingAll || claimableTiers.length === 0) return;
		if (!$USER_DATA) { shouldSignIn = true; return; }
		claimingAll = true;
		let claimed = 0;
		let failed = 0;
		for (const tier of claimableTiers) {
			try {
				const res = await fetch('/api/battlepass', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ action: 'claim', tierId: tier.id })
				});
				if (res.ok) claimed++; else failed++;
			} catch { failed++; }
		}
		await load();
		claimingAll = false;
		if (claimed > 0) toast.success(`Claimed ${claimed} reward${claimed !== 1 ? 's' : ''}!`);
		if (failed > 0) toast.error(`${failed} reward${failed !== 1 ? 's' : ''} failed to claim`);
	}

	async function claim(tier: Tier) {
		if (!$USER_DATA) { shouldSignIn = true; return; }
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

<div class="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6">
	<!-- Masthead -->
	<header class="border-b-2 border-foreground pb-4">
		<div class="flex items-end justify-between gap-4">
			<div class="min-w-0">
				<p class="text-[10px] font-bold uppercase tracking-[0.24em] text-muted-foreground">Catplay / Season standings</p>
				<h1 class="mt-1 text-[clamp(2.25rem,9vw,3.75rem)] font-black uppercase leading-[0.85] tracking-[-0.06em]">
					Battle<span class="text-amber-600 dark:text-amber-400">pass</span>
				</h1>
			</div>
			<div class="shrink-0 pb-1 text-right">
				<p class="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Level</p>
				<p class="font-mono text-3xl font-bold leading-none tabular-nums tracking-tight sm:text-4xl">{String(currentLevel).padStart(2, '0')}</p>
			</div>
		</div>
		{#if season}
			<div class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px]">
				<span class="font-bold uppercase tracking-[0.12em]">{season.name}</span>
				<span class="max-w-[22rem] truncate text-muted-foreground">{season.description}</span>
				<span class="ml-auto font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
					{season.startsAt.slice(0, 10)} / {season.endsAt.slice(0, 10)}
				</span>
			</div>
		{/if}
	</header>

	{#if loading}
		<div class="mt-6 border-t border-border">
			{#each Array(5) as _}
				<div class="grid grid-cols-1 border-b border-border sm:grid-cols-[64px_minmax(0,1fr)_minmax(0,1fr)]">
					<div class="px-3 py-3"><div class="h-6 w-8 animate-pulse bg-muted"></div></div>
					<div class="px-3 pb-3"><div class="h-9 animate-pulse bg-muted/70"></div></div>
					<div class="px-3 pb-3"><div class="h-9 animate-pulse bg-muted/40"></div></div>
				</div>
			{/each}
		</div>
	{:else if !season}
		<div class="mt-6 border border-border px-6 py-16 text-center">
			<HugeiconsIcon icon={Award01Icon} class="mx-auto size-8 text-muted-foreground" />
			<p class="mt-3 text-[10px] font-bold uppercase tracking-[0.24em] text-muted-foreground">Season bracket</p>
			<p class="mt-2 text-2xl font-black uppercase tracking-tight">No active season</p>
			<p class="mt-1 text-sm text-muted-foreground">Check back soon.</p>
		</div>
	{:else}
		<!-- Position rail -->
		<div class="mt-4" aria-hidden="true">
			<div class="flex gap-[3px]">
				{#each levels as level}
					<span class="h-1 flex-1 {currentLevel >= level ? 'bg-amber-400' : currentLevel === level - 1 ? 'bg-amber-400/35' : 'bg-foreground/10'}"></span>
				{/each}
			</div>
			<p class="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
				{levels.length} levels · level {currentLevel} reached
			</p>
		</div>

		<!-- Action bar -->
		<div class="mt-4 flex flex-wrap items-center gap-2 border-y border-border py-2.5">
			{#if claimableTiers.length > 0}
				<Button
					class="h-8 rounded-none bg-amber-400 px-3 text-[11px] font-black uppercase tracking-[0.1em] text-zinc-950 hover:bg-amber-300"
					onclick={claimAll}
					disabled={claimingAll}
				>
					{claimingAll ? 'Claiming...' : `Claim all (${claimableTiers.length})`}
				</Button>
			{/if}
			{#if !isVip}
				<Button
					variant="outline"
					onclick={() => goto('/vip')}
					class="h-8 gap-1.5 rounded-none border-amber-500/60 px-3 text-[11px] font-bold uppercase tracking-[0.1em] text-amber-700 hover:bg-amber-500/10 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200"
				>
					<HugeiconsIcon icon={CrownIcon} class="size-3.5" />Upgrade to VIP
				</Button>
			{:else}
				<span class="inline-flex h-8 items-center gap-1.5 border border-amber-500/50 px-3 text-[11px] font-bold uppercase tracking-[0.1em] text-amber-700 dark:text-amber-300">
					<HugeiconsIcon icon={CrownIcon} class="size-3.5" />VIP active
				</span>
			{/if}
			<div class="ml-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
				<span class="flex items-center gap-1.5"><span class="inline-block size-2.5 border border-border bg-foreground/5"></span>Free</span>
				<span class="flex items-center gap-1.5"><span class="inline-block size-2.5 border-l-2 border-amber-500 bg-amber-500/5"></span>Premium</span>
				<span class="flex items-center gap-1.5"><span class="inline-block size-2.5 bg-emerald-600"></span>Claimed</span>
			</div>
		</div>

		<!-- Column heads -->
		<div class="hidden grid-cols-[64px_minmax(0,1fr)_minmax(0,1fr)] border-b border-border sm:grid">
			<div class="border-r border-border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Lvl</div>
			<div class="border-r border-border px-3 py-2 text-[10px] font-bold uppercase tracking-[0.2em]">Free track</div>
			<div class="border-l-2 border-amber-500/60 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-700 dark:text-amber-300">Premium track</div>
		</div>

		<!-- Ladder -->
		<div>
			{#each levels as level}
				{@const free = tierForLevel('free', level)}
				{@const premium = tierForLevel('premium', level)}
				{@const unlocked = currentLevel >= level}
				{@const isNext = currentLevel === level - 1}
				{@const isCurrent = currentLevel === level}

				<div class="grid grid-cols-1 sm:grid-cols-[64px_minmax(0,1fr)_minmax(0,1fr)] {isNext ? 'bg-amber-400/[0.04]' : ''}">
					<!-- Level number -->
					<div class="flex items-center justify-between gap-2 border-b border-border px-3 py-2 sm:justify-center sm:border-r sm:px-0 sm:py-3">
						<span class="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground sm:hidden">Level</span>
						<span class="inline-flex h-6 min-w-7 items-center justify-center px-1 font-mono text-xs font-bold tabular-nums {isCurrent ? 'bg-foreground text-background' : isNext ? 'text-amber-700 dark:text-amber-300' : unlocked ? 'text-foreground' : 'text-muted-foreground/50'}">
							{String(level).padStart(2, '0')}
						</span>
					</div>

					<!-- Free lane -->
					{#if free}
						{@const claimed = claimedIds.includes(free.id)}
						{@const claimable = canClaim(free)}
						{@const prog = taskProgress(free)}
						<div class="border-b border-border px-3 py-2 sm:border-r">
							<span class="mb-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground sm:hidden">Free track</span>
							<div class="flex items-start justify-between gap-3">
								<div class="min-w-0">
									<p class="truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground" title={free.taskDescription}>{free.taskDescription}</p>
									<p class="mt-0.5 truncate text-sm font-bold leading-tight {claimed ? 'text-muted-foreground' : ''}">{@render rewardText(free)}</p>
								</div>
								{#if claimed}
									<span class="flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-emerald-700 dark:text-emerald-400"><HugeiconsIcon icon={Tick01Icon} class="size-3" />Claimed</span>
								{:else if claimable}
									<Button size="xs" class="h-6 rounded-none px-2 text-[10px] font-bold uppercase tracking-[0.1em]" onclick={() => claim(free)} disabled={claiming === free.id}>
										{claiming === free.id ? '...' : 'Claim'}
									</Button>
								{:else}
									<span class="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{prog.current}<span class="text-foreground/30">/{prog.target}</span></span>
								{/if}
							</div>
							{#if !claimed && free.taskType !== 'manual'}
								<div class="mt-2 h-[3px] w-full bg-foreground/10" aria-hidden="true">
									<div class="h-full bg-foreground/60 transition-[width] duration-300" style="width:{prog.pct}%"></div>
								</div>
							{/if}
						</div>
					{:else}<div class="border-b border-border sm:border-r"></div>{/if}

					<!-- Premium lane -->
					{#if premium}
						{@const claimed = claimedIds.includes(premium.id)}
						{@const claimable = canClaim(premium)}
						{@const prog = taskProgress(premium)}
						<div class="border-b border-l-2 border-amber-500/35 px-3 py-2 sm:border-l-2">
							<span class="mb-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-amber-700 dark:text-amber-300 sm:hidden">Premium track</span>
							<div class="flex items-start justify-between gap-3">
								<div class="min-w-0">
									<p class="truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-amber-700/80 dark:text-amber-300/70" title={premium.taskDescription}>{premium.taskDescription}</p>
									<p class="mt-0.5 truncate text-sm font-bold leading-tight {claimed ? 'text-muted-foreground' : 'text-amber-900 dark:text-amber-200'}">{@render rewardText(premium)}</p>
								</div>
								{#if !isVip}
									<span class="flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-amber-700/80 dark:text-amber-300/70"><HugeiconsIcon icon={LockIcon} class="size-3" />VIP</span>
								{:else if claimed}
									<span class="flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-emerald-700 dark:text-emerald-400"><HugeiconsIcon icon={Tick01Icon} class="size-3" />Claimed</span>
								{:else if claimable}
									<Button size="xs" class="h-6 rounded-none bg-amber-400 px-2 text-[10px] font-bold uppercase tracking-[0.1em] text-zinc-950 hover:bg-amber-300" onclick={() => claim(premium)} disabled={claiming === premium.id}>
										{claiming === premium.id ? '...' : 'Claim'}
									</Button>
								{:else}
									<span class="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{prog.current}<span class="text-foreground/30">/{prog.target}</span></span>
								{/if}
							</div>
							{#if !claimed && isVip && premium.taskType !== 'manual'}
								<div class="mt-2 h-[3px] w-full bg-foreground/10" aria-hidden="true">
									<div class="h-full bg-amber-500 transition-[width] duration-300" style="width:{prog.pct}%"></div>
								</div>
							{/if}
						</div>
					{:else}<div class="border-b border-l-2 border-amber-500/35"></div>{/if}
				</div>
			{/each}
		</div>
	{/if}
</div>

{#snippet rewardText(tier: Tier)}
	{@const gems = gemReward(tier)}
	{#if gems}
		<span class="inline-flex items-center gap-1">
			<HugeiconsIcon icon={GemIcon} class="size-3.5 shrink-0 text-amber-600 dark:text-amber-300" />
			<span>{gems.amount}</span>
			{#if gems.cash > 0}
				<span class="font-normal text-muted-foreground">+ ${formatValue(gems.cash)}</span>
			{/if}
		</span>
	{:else}
		{tier.rewardLabel || formatValue(Number(tier.rewardAmount))}
	{/if}
{/snippet}
