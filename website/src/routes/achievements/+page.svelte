<script lang="ts">
	import { translateText } from '$lib/i18n';
	import { m } from '$lib/paraglide/messages';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import CrateSprite from '$lib/components/self/CrateSprite.svelte';
	import SEO from '$lib/components/self/SEO.svelte';
	import {
		ACHIEVEMENT_CATEGORIES,
		CATEGORY_LABEL,
		DIFFICULTY_LABEL,
		type AchievementCategory,
		type AchievementDef
	} from '$lib/data/achievements';
	import {
		CRATE_TIERS,
		RARITY_LABEL,
		getColorByKey,
		type CrateTierId,
		type Rarity
	} from '$lib/data/shop-catalog';
	import { NEW_ACHIEVEMENTS_COUNT } from '$lib/stores/achievements';
	import { fetchGemsBalance } from '$lib/stores/gems';
	import { fetchPortfolioSummary } from '$lib/stores/portfolio-data';
	import { formatValue } from '$lib/utils';

	interface Achievement extends AchievementDef {
		unlocked: boolean;
		claimed: boolean;
		progress: number | null;
	}

	interface OpenedCrate {
		tier: CrateTierId;
		reward: { bussAmount: number; colorKey?: string | null; colorRarity?: Rarity | null };
	}

	const MONEY_STATS = new Set([
		'volume',
		'netWorth',
		'arcadeWagered',
		'arcadeLosses',
		'arcadeWins',
		'rewardsClaimed',
		'sent'
	]);

	let achievements = $state<Achievement[]>([]);
	let loading = $state(true);
	let claiming = $state<string | null>(null);
	let category = $state<AchievementCategory | 'all'>('all');
	let opened = $state<OpenedCrate[]>([]);

	let done = $derived(achievements.filter((a) => a.unlocked).length);
	let ready = $derived(achievements.filter((a) => a.unlocked && !a.claimed));
	let groups = $derived(
		ACHIEVEMENT_CATEGORIES.filter((id) => category === 'all' || category === id).map((id) => ({
			id,
			items: achievements.filter((a) => a.category === id && (a.claimed || !a.unlocked))
		}))
	);

	onMount(async () => {
		try {
			const res = await fetch('/api/achievements');
			if (!res.ok) throw new Error();
			const data = await res.json();
			achievements = data.achievements;
			NEW_ACHIEVEMENTS_COUNT.set(data.unclaimedCount ?? 0);
		} catch {
			toast.error(m.failed_to_load_achievements());
		} finally {
			loading = false;
		}
	});

	async function claim(id: string | null) {
		claiming = id ?? 'all';
		try {
			const res = await fetch('/api/achievements/claim', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(id ? { achievementId: id } : { claimAll: true })
			});
			if (!res.ok) throw new Error();
			const data = await res.json();
			achievements = achievements.map((a) =>
				a.unlocked && (!id || a.id === id) ? { ...a, claimed: true } : a
			);
			NEW_ACHIEVEMENTS_COUNT.set(ready.length);
			if (data.cashReward || data.gemReward) {
				toast.success(m.reward_claimed(), {
					description: m.cashreward_and_gemreward_gems({ cashReward: formatValue(data.cashReward), gemReward: data.gemReward })
				});
			}
			opened = data.crates;
			fetchPortfolioSummary();
			fetchGemsBalance();
		} catch {
			toast.error(m.could_not_claim_the_reward());
		} finally {
			claiming = null;
		}
	}

	function rewardText(a: Achievement) {
		return a.crateReward
			? CRATE_TIERS[a.crateReward].label
			: m.cashreward_and_gemreward_gems({ cashReward: formatValue(a.cashReward), gemReward: a.gemReward });
	}

	function amount(a: Achievement, value: number) {
		return a.stat && MONEY_STATS.has(a.stat) ? formatValue(value) : Math.floor(value).toLocaleString();
	}
</script>

<SEO
	title={m.achievements()}
	description="Track your progress and unlock achievements in the Catplay crypto trading simulator. Complete challenges to earn rewards."
	keywords="crypto game achievements, trading simulator challenges, virtual trading rewards"
/>

{#snippet row(a: Achievement)}
	<li class="row" class:locked={!a.unlocked}>
		<img src="/achievements/{a.icon}" alt="" width="48" height="48" loading="lazy" />
		<div class="body">
			<h3>{a.name}</h3>
			<p class="muted">{translateText(a.description)}</p>
			{#if a.progress !== null && a.targetValue && a.targetValue > 1}
				<progress value={a.progress} max={a.targetValue} aria-label={m.progress()}></progress>
				<p class="muted figures">{m.a_of_a2({ a: amount(a, a.progress), a2: amount(a, a.targetValue) })}</p>
			{/if}
			<p class="reward">
				{#if a.crateReward}<CrateSprite tier={a.crateReward} size={28} />{/if}
				{a.claimed ? m.claimed_2() : rewardText(a)}
				<span class="muted">{DIFFICULTY_LABEL[a.difficulty]}</span>
			</p>
		</div>
		{#if a.unlocked && !a.claimed}
			<Button size="sm" disabled={claiming !== null} onclick={() => claim(a.id)}>
				{a.crateReward ? m.open() : m.claim()}
			</Button>
		{/if}
	</li>
{/snippet}

<div class="page">
	<header>
		<h1>{m.achievements()}</h1>
		{#if !loading}
			<p class="muted">{m.done_of_count_unlocked({ done, count: achievements.length })}</p>
			<progress class="overall" value={done} max={achievements.length} aria-label={m.unlocked()}></progress>
		{/if}
	</header>

	{#if loading}
		<div class="panel placeholder"></div>
	{:else}
		{#if ready.length > 0}
			<section class="panel ready">
				<div class="heading">
					<h2>{m.ready_to_claim()}</h2>
					{#if ready.length > 1}
						<Button disabled={claiming !== null} onclick={() => claim(null)}>
							{m.claim_all_count({ count: ready.length })}
						</Button>
					{/if}
				</div>
				<ul>
					{#each ready as a (a.id)}{@render row(a)}{/each}
				</ul>
			</section>
		{/if}

		<nav aria-label={m.categories()}>
			{#each ['all', ...ACHIEVEMENT_CATEGORIES] as const as id (id)}
				<Button
					size="sm"
					variant={category === id ? 'default' : 'outline'}
					aria-pressed={category === id}
					onclick={() => (category = id)}
				>
					{id === 'all' ? m.all() : CATEGORY_LABEL[id]}
				</Button>
			{/each}
		</nav>

		{#each groups as group (group.id)}
			{#if group.items.length > 0}
				<section class="panel">
					<h2>{CATEGORY_LABEL[group.id]}</h2>
					<ul>
						{#each group.items as a (a.id)}{@render row(a)}{/each}
					</ul>
				</section>
			{/if}
		{/each}
	{/if}
</div>

<Dialog.Root open={opened.length > 0} onOpenChange={(open) => !open && (opened = [])}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>{opened.length === 1 ? m.crate_opened() : m.count_crates_opened({ count: opened.length })}</Dialog.Title>
			<Dialog.Description>{m.everything_here_is_already_in_your()}</Dialog.Description>
		</Dialog.Header>
		<ul class="crates">
			{#each opened as { tier, reward }}
				{@const color = reward.colorKey ? getColorByKey(reward.colorKey) : null}
				<li>
					<CrateSprite {tier} open size={44} />
					<div>
						{#if color}
							<p class="won">
								<span class={color.classes} style={color.style}>{color.label}</span>
							</p>
							<p class="muted">
								{m.rarity_label_name_color_plus_bussamount({ RARITY_LABEL: translateText(RARITY_LABEL[color.rarity]), bussAmount: formatValue(reward.bussAmount) })}
							</p>
						{:else}
							<p class="won">{formatValue(reward.bussAmount)}</p>
							<p class="muted">{CRATE_TIERS[tier].label}</p>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
		<Button href="/shop">{m.see_my_colors()}</Button>
	</Dialog.Content>
</Dialog.Root>

<style>
	header {
		margin-bottom: 1.5rem;
	}

	.muted {
		color: var(--muted-foreground);
		font-size: 0.875rem;
		font-weight: 400;
	}

	progress {
		appearance: none;
		display: block;
		width: 100%;
		height: 0.375rem;
		margin-top: 0.5rem;
		border: 0;
		border-radius: 999px;
		overflow: hidden;
		background: var(--accent);
	}

	progress::-webkit-progress-bar {
		background: var(--accent);
	}

	progress::-webkit-progress-value {
		background: var(--primary);
	}

	progress::-moz-progress-bar {
		background: var(--primary);
	}

	.overall {
		max-width: 24rem;
		height: 0.625rem;
	}

	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
		margin-bottom: 1.5rem;
	}

	section {
		margin-bottom: 1.5rem;
	}

	section h2 {
		font-size: 1.125rem;
	}

	.ready {
		background: var(--highlight);
		color: var(--highlight-foreground);
		border-color: transparent;
	}

	.ready .muted {
		color: inherit;
	}

	.heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	section ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(19rem, 100%), 1fr));
		column-gap: 2rem;
	}

	.row {
		display: flex;
		align-items: flex-start;
		gap: 0.875rem;
		padding-block: 0.875rem;
	}

	.row img {
		width: 3rem;
		height: 3rem;
		flex-shrink: 0;
	}

	.locked img {
		filter: grayscale(1);
		opacity: 0.45;
	}

	.body {
		flex: 1;
		min-width: 0;
	}

	h3 {
		font-weight: 700;
	}

	.figures {
		margin-top: 0.25rem;
		font-variant-numeric: tabular-nums;
	}

	.reward {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		margin-top: 0.375rem;
		font-size: 0.875rem;
		font-weight: 700;
	}

	.reward .muted {
		margin-left: auto;
	}

	.placeholder {
		height: 24rem;
	}

	.crates {
		max-height: 60dvh;
		overflow-y: auto;
	}

	.crates li {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding-block: 0.75rem;
		border-top: 1px solid var(--border);
	}

	.won {
		font-size: 1.25rem;
		font-weight: 700;
	}
</style>
