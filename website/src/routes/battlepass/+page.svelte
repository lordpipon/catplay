<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { currentLocale, translateText } from '$lib/i18n';
	import { onMount } from 'svelte';
	import * as Card from '$lib/components/ui/card';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Progress } from '$lib/components/ui/progress';
	import SEO from '$lib/components/self/SEO.svelte';
	import { toast } from 'svelte-sonner';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { CrownIcon, Tick01Icon, LockIcon, GemIcon } from '@hugeicons/core-free-icons';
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
		return date.toLocaleDateString(currentLocale(), {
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
		if (claimed > 0) toast.success(m.claimed_claimed_rewardclaimed({ claimed }));
		if (failed > 0) toast.error(m.failed_rewardfailed_failed_to_claim({ failed }));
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
				toast.error(translateText(d.error || m.failed_to_claim()));
				await load();
				return;
			}
			toast.success(m.claimed_rewardlabel({ rewardLabel: translateText(tier.rewardLabel || d.reward?.label) }));
		} finally {
			claiming = null;
			await load();
		}
	}
</script>

<SEO title={m.battlepass()} description="Complete tasks and earn rewards in the Catplay Battlepass." />

<SignInConfirmDialog bind:open={shouldSignIn} />

<div class="page spaced-5">
	<header class="header-2">
		<div>
			<h1>{m.battlepass()}</h1>
			<p class="note-8">
				{m.complete_tasks_and_claim_rewards_in()}
			</p>
		</div>
		{#if season}
			<div class="inline-box-9">
				<span class="tone-muted">{m.ends()}</span>
				<span class="copy-2">{formatDate(season.endsAt)}</span>
			</div>
		{/if}
	</header>

	{#if loading}
		<div class="stack-3">
			<div class="placeholder-2"></div>
			<div class="placeholder-3"></div>
		</div>
	{:else if !season}
		<Card.Root>
			<Card.Content class="battlepass-card-content">
				<p class="figure-4">{m.no_active_season()}</p>
				<p class="note-6">{m.check_back_soon()}</p>
			</Card.Content>
		</Card.Root>
	{:else}
		<Card.Root class="card-3">
			<Card.Content>
				<div class="column-3">
					<div class="inline-box-2">
						<div class="grid-box-5">
							{currentLevel}
						</div>
						<div>
							<p class="copy-2">
								{m.level_currentlevel({ currentLevel })}
								<span class="tone-muted">/ {levels.length}</span>
							</p>
							<p class="note">{m.claimedfreecount_free_rewards_claimed({ claimedFreeCount })}</p>
						</div>
					</div>

					<div class="sized">
						<Progress aria-label={m.progress()} value={currentLevel} max={levels.length || 1} />
						<div class="bar-7">
							<span>{m.season_progress()}</span>
							<span class="badge">{progressPct}%</span>
						</div>
					</div>

					<div class="inline-box-10">
						{#if claimableTiers.length > 0}
							<Button onclick={claimAll} disabled={claimingAll}>
								{claimingAll ? m.claiming() : m.claim_all_count_2({ count: claimableTiers.length })}
							</Button>
						{/if}
						{#if !isVip}
							<Button variant="outline" onclick={() => goto('/vip')}>
								<HugeiconsIcon icon={CrownIcon} class="tone-warning" />
								{m.get_vip()}
							</Button>
						{:else}
							<Badge variant="outline" class="battlepass-badge ">
								<HugeiconsIcon icon={CrownIcon} class="" />
								{m.vip_active()}
							</Badge>
						{/if}
					</div>
				</div>
			</Card.Content>
		</Card.Root>

		<Card.Root class="battlepass-card">
			<Card.Header class="battlepass-card-header">
				<div>
					<Card.Title>{m.reward_track()}</Card.Title>
					<Card.Description>{m.free_and_premium_rewards_claimed_in()}</Card.Description>
				</div>
				<div class="inline-box-11">
					<span>{m.free()}</span>
					<span class="inline-box-4">
						<HugeiconsIcon icon={CrownIcon} class="battlepass-icon-14" />
						{m.premium()}
					</span>
				</div>
			</Card.Header>

			<div class="fine-print-6">
				<span>{m.level()}</span>
				<span>{m.free_reward()}</span>
				<span class="inline-box-4">
					<HugeiconsIcon icon={CrownIcon} class="battlepass-icon-14" />
					{m.premium_reward()}
				</span>
			</div>

			<div class="part-8">
				{#each levels as level}
					{@const free = tierForLevel('free', level)}
					{@const premium = tierForLevel('premium', level)}
					{@const unlocked = currentLevel >= level}
					{@const isCurrent = currentLevel === level}
					{@const isNext = currentLevel === level - 1}

					<div class="battlepass-grid {isNext ? 'battlepass-highlighted' : ''}">
						<div class="bar-8">
							<span class="fine-print-7">{m.level()}</span>
							<span class="battlepass-grid-2 {isCurrent ? 'battlepass-highlighted-2' : unlocked ? 'battlepass-highlighted-3' : 'battlepass-tone-muted'}">
								{level}
							</span>
						</div>

						{#if free}
							{@const claimed = claimedIds.includes(free.id)}
							{@const claimable = canClaim(free)}
							{@const prog = taskProgress(free)}
							<div class="battlepass-bar {claimed ? 'battlepass-highlighted-4' : ''}">
								<div class="sized-2">
									<p class="note-9">{m.free()}</p>
									<p class="fine-print-2" title={translateText(free.taskDescription)}>
										{translateText(free.taskDescription)}
									</p>
									<p class="battlepass-inline {claimed ? 'battlepass-tone-muted' : ''}">
										<span>{@render rewardText(free)}</span>
										{#if !claimed && free.taskType !== 'manual'}
											<span class="fine-print-8">
												{prog.current}/{prog.target}
											</span>
										{/if}
									</p>
								</div>
								<div class="avatar">
									{#if claimed}
										<Badge variant="secondary" class="card-4">
											<HugeiconsIcon icon={Tick01Icon} class="" />
											{m.claimed_2()}
										</Badge>
									{:else if claimable}
										<Button
											size="sm"
											class="battlepass-button"
											onclick={() => claim(free)}
											disabled={claiming === free.id}
										>
											{claiming === free.id ? '...' : m.claim()}
										</Button>
									{/if}
								</div>
							</div>
						{:else}
							<div class="part-9"></div>
						{/if}

						{#if premium}
							{@const claimed = claimedIds.includes(premium.id)}
							{@const claimable = canClaim(premium)}
							{@const prog = taskProgress(premium)}
							<div class="bar-9">
								<div class="sized-2">
									<p class="inline-box-12">
										<HugeiconsIcon icon={CrownIcon} class="icon-12" />
										{m.premium()}
									</p>
									<p class="fine-print-2" title={translateText(premium.taskDescription)}>
										{translateText(premium.taskDescription)}
									</p>
									<p class="battlepass-inline {claimed ? 'battlepass-tone-muted' : ''}">
										<span>{@render rewardText(premium)}</span>
										{#if !claimed && premium.taskType !== 'manual'}
											<span class="fine-print-8">
												{prog.current}/{prog.target}
											</span>
										{/if}
									</p>
								</div>
								<div class="avatar">
									{#if !isVip}
										<Badge variant="outline" class="battlepass-badge-2 ">
											<HugeiconsIcon icon={LockIcon} class="" />
											{m.vip()}
										</Badge>
									{:else if claimed}
										<Badge variant="secondary" class="card-4">
											<HugeiconsIcon icon={Tick01Icon} class="" />
											{m.claimed_2()}
										</Badge>
									{:else if claimable}
										<Button
											size="sm"
											class="battlepass-button-2"
											onclick={() => claim(premium)}
											disabled={claiming === premium.id}
										>
											{claiming === premium.id ? '...' : m.claim()}
										</Button>
									{/if}
								</div>
							</div>
						{:else}
							<div class="part-10"></div>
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
		<span class="inline-box-13">
			<HugeiconsIcon icon={GemIcon} class="battlepass-icon-14-2" />
			<span>{gems.amount}</span>
			{#if gems.cash > 0}
				<span class="note-10">+ {formatValue(gems.cash)}</span>
			{/if}
		</span>
	{:else}
		{translateText(tier.rewardLabel) || formatValue(Number(tier.rewardAmount))}
	{/if}
{/snippet}

<style>
	.spaced-5 {
		padding-bottom: 4rem;
	}

	.header-2 {
		margin-bottom: 1.5rem;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.note-8 {
		margin-top: 0.25rem;
		max-width: 42rem;
		color: var(--muted-foreground);
	}

	.inline-box-9 {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.placeholder-2 {
		height: 7rem;
		animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		background-color: var(--muted);
	}

	.placeholder-3 {
		height: 24rem;
		animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		background-color: var(--muted);
	}

	:global(.battlepass-card-content) {
		padding: 2.5rem;
		text-align: center;
	}

	.figure-4 {
		margin-top: 0.75rem;
		font-size: 1.25rem;
		line-height: 1.4;
		font-weight: 700;
	}

	.column-3 {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	@media (width >= 64rem) {
		.column-3 {
			flex-direction: row;
			align-items: center;
		}
	}

	.grid-box-5 {
		display: grid;
		width: 3rem;
		height: 3rem;
		flex-shrink: 0;
		place-items: center;
		border-radius: var(--radius);
		background-color: var(--highlight);
		font-size: 1.25rem;
		line-height: 1.4;
		font-weight: 700;
		color: var(--highlight-foreground);
		font-variant-numeric: tabular-nums;
	}

	.bar-7 {
		margin-top: 0.5rem;
		display: flex;
		justify-content: space-between;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.inline-box-10 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	:global(.battlepass-badge) {
		height: 2rem;
		gap: 0.375rem;
		padding-inline: 0.75rem;
		color: var(--warning);
	}

	:global(.battlepass-card) {
		gap: 0;
	}

	:global(.battlepass-card-header) {
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding-bottom: 1rem;
	}

	.inline-box-11 {
		display: flex;
		align-items: center;
		gap: 1rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	:global(.battlepass-icon-14) {
		height: 0.875rem;
		width: 0.875rem;
		color: var(--warning);
	}

	.fine-print-6 {
		display: none;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		background-color: color-mix(in oklab, var(--muted) 30%, transparent);
		padding-inline: 1rem;
		padding-block: 0.5rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 500;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		.fine-print-6 {
			display: grid;
			grid-template-columns: 56px minmax(0,1fr) minmax(0,1fr);
			gap: 0.75rem;
		}
	}

	:global(.battlepass-grid) {
		display: grid;
		gap: 0.5rem;
		padding-inline: 0.75rem;
		padding-block: 0.75rem;
	}

	@media (width >= 40rem) {
		:global(.battlepass-grid) {
			grid-template-columns: 56px minmax(0,1fr) minmax(0,1fr);
			align-items: center;
			gap: 0.75rem;
			padding-inline: 1rem;
		}
	}

	.bar-8 {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	@media (width >= 40rem) {
		.bar-8 {
			justify-content: flex-start;
		}
	}

	.fine-print-7 {
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		.fine-print-7 {
			display: none;
		}
	}

	:global(.battlepass-grid-2) {
		display: grid;
		height: 1.75rem;
		min-width: 2rem;
		place-items: center;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		padding-inline: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	:global(.battlepass-bar) {
		display: flex;
		min-width: 0;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
	}

	.note-9 {
		font-size: 11px;
		font-weight: 500;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		.note-9 {
			display: none;
		}
	}

	:global(.battlepass-inline) {
		margin-top: 0.125rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
	}

	.fine-print-8 {
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 400;
		color: var(--muted-foreground);
		font-variant-numeric: tabular-nums;
	}

	:global(.battlepass-button) {
		height: 1.75rem;
		padding-inline: 0.625rem;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.part-9 {
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
	}

	.bar-9 {
		display: flex;
		min-width: 0;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		border-color: color-mix(in oklab, var(--warning) 20%, transparent);
		background-color: color-mix(in oklab, var(--warning) 4%, transparent);
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
	}

	.inline-box-12 {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 11px;
		font-weight: 500;
		color: var(--warning);
	}

	@media (width >= 40rem) {
		.inline-box-12 {
			display: none;
		}
	}

	:global(.battlepass-badge-2) {
		gap: 0.25rem;
		color: var(--warning);
	}

	:global(.battlepass-button-2) {
		height: 1.75rem;
		background-color: var(--warning);
		padding-inline: 0.625rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: #000;
	}

	@media (hover: hover) {
		:global(.battlepass-button-2:hover) {
			background-color: var(--warning);
		}
	}

	.part-10 {
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		border-color: color-mix(in oklab, var(--warning) 20%, transparent);
		background-color: color-mix(in oklab, var(--warning) 4%, transparent);
	}

	.inline-box-13 {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
	}

	:global(.battlepass-icon-14-2) {
		height: 0.875rem;
		width: 0.875rem;
		flex-shrink: 0;
		color: var(--warning);
	}

	.note-10 {
		font-weight: 400;
		color: var(--muted-foreground);
	}

	:global(.battlepass-highlighted) {
		background-color: color-mix(in oklab, var(--muted) 25%, transparent);
	}

	:global(.battlepass-highlighted-2) {
		background-color: var(--primary);
		color: var(--primary-foreground);
	}

	:global(.battlepass-highlighted-3) {
		background-color: color-mix(in oklab, var(--muted) 40%, transparent);
	}

	:global(.battlepass-tone-muted) {
		color: var(--muted-foreground);
	}

	:global(.battlepass-highlighted-4) {
		background-color: color-mix(in oklab, var(--muted) 30%, transparent);
	}
</style>
