<script lang="ts">
	import { USER_DATA } from '$lib/stores/user-data';
	import * as Card from '$lib/components/ui/card';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ArrowRight01Icon } from '@hugeicons/core-free-icons';
	import { hasFlag } from '$lib/data/flags';
	import { formatPrice } from '$lib/utils';
	import { onMount } from 'svelte';

	interface SystemStats {
		totalUsers: number;
		totalCoins: number;
		listedCoins: number;
		totalTransactions: number;
		totalComments: number;
		newUsers24h: number;
		totalGems: number;
		activeVipCount: number;
		totalMarketCap: number;
		totalVolume24h: number;
		totalTradingVolume: number;
	}

	let stats = $state<SystemStats | null>(null);
	let statsError = $state(false);

	async function loadStats() {
		try {
			const res = await fetch('/api/admin/stats', { cache: 'no-store' });
			if (!res.ok) throw new Error();
			stats = await res.json();
			statsError = false;
		} catch {
			statsError = true;
		}
	}

	onMount(() => {
		loadStats();
		const timer = setInterval(loadStats, 30_000);
		return () => clearInterval(timer);
	});

	type StatTile = { label: string; value: string; color: string };

	function statTiles(): StatTile[] {
		if (!stats) return [];
		return [
			{ label: 'Total Users', value: stats.totalUsers.toLocaleString(), color: 'admin-tone-info' },
			{ label: 'New Users (24h)', value: '+' + stats.newUsers24h.toLocaleString(), color: 'tone-up' },
			{ label: 'Coins (Listed)', value: `${stats.listedCoins.toLocaleString()} / ${stats.totalCoins.toLocaleString()}`, color: 'tone-warning' },
			{ label: 'Active VIPs', value: stats.activeVipCount.toLocaleString(), color: 'admin-tone-info' },
			{ label: 'Transactions', value: stats.totalTransactions.toLocaleString(), color: 'tone-down' },
			{ label: 'Comments', value: stats.totalComments.toLocaleString(), color: 'admin-tone-info' },
			{ label: 'Total Gems', value: stats.totalGems.toLocaleString(), color: 'tone-up' },
			{ label: 'Market Cap', value: formatPrice(stats.totalMarketCap), color: 'admin-tone-info' },
			{ label: 'Volume (24h)', value: formatPrice(stats.totalVolume24h), color: 'tone-warning' },
			{ label: 'Trading Volume', value: formatPrice(stats.totalTradingVolume), color: 'admin-tone-info' }
		];
	}

	const adminSections = [
		{
			title: 'User Management',
			description: 'Manage Users.',
			url: '/admin/users'
		},
		{
			title: 'Promo Codes',
			description: 'Manage Promo Codes.',
			url: '/admin/promo'
		},
		{
			title: 'Seasons',
			description: 'Schedule seasons and choose their cover images.',
			url: '/admin/seasons'
		},
		{
			title: 'Admin Logs',
			description: 'Live feed of all moderator and admin actions.',
			url: '/admin/logs'
		},
		{
			title: 'Transactions Logs',
			description: 'Complete record of trading activity and transactions of the entire platform.',
			url: '/admin/transactions'
		}
	];
</script>

<svelte:head>
	<title>Admin Panel of Catplay</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

{#if !$USER_DATA || !hasFlag($USER_DATA?.flags, 'IS_ADMIN', 'IS_HEAD_ADMIN')}
	<div class="center-3">
		<div class="part-2">
			<h1>Access Denied</h1>
			<p class="tone-muted">
				You don't have permission to access this page. If you are set as an admin, I have no idea
				why you are here.
			</p>
		</div>
	</div>
{:else}
	<div class="page card-content-3">
		<h1>Admin</h1>

		<div class="grid-box-5">
			<nav class="panel nav" aria-label="Admin sections">
				{#each adminSections as section (section.url)}
					<a href={section.url} class="link-2">
						<span class="sized">
							<span class="copy-11">{section.title}</span>
							<span class="note-8">{section.description}</span>
						</span>
						<HugeiconsIcon icon={ArrowRight01Icon} class="admin-icon-16" />
					</a>
				{/each}
			</nav>

			<Card.Root>
				<Card.Header>
					<Card.Title>System Stats</Card.Title>
					<Card.Description>Live platform metrics</Card.Description>
				</Card.Header>
				<Card.Content>
					{#if statsError}
						<p class="copy-12">Failed to load stats.</p>
					{:else if !stats}
						<p class="note">Loading...</p>
					{:else}
						<dl class="facts">
							{#each statTiles() as item (item.label)}
								<div class="bar-7">
									<dt class="tone-muted">{item.label}</dt>
									<dd class="copy-7">{item.value}</dd>
								</div>
							{/each}
						</dl>
					{/if}
				</Card.Content>
			</Card.Root>
		</div>
	</div>
{/if}

<style>
	.center-3 {
		display: flex;
		height: 80vh;
		align-items: center;
		justify-content: center;
	}

	.grid-box-5 {
		display: grid;
		gap: 1.5rem;
	}

	@media (width >= 64rem) {
		.grid-box-5 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	.nav {
		padding-block: 0.25rem !important;
	}

	.link-2 {
		display: flex;
		align-items: center;
		gap: 1rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding-block: 0.75rem;
	}

	.link-2:last-child {
		border-style: solid;
		border-width: 0px;
	}

	@media (hover: hover) {
		.link-2:hover {
			background-color: var(--muted);
		}
	}

	.copy-11 {
		display: block;
		font-weight: 700;
	}

	.note-8 {
		display: block;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(.admin-icon-16) {
		width: 1rem;
		height: 1rem;
		flex-shrink: 0;
	}

	.copy-12 {
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--destructive);
	}

	.facts {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: 2rem;
	}

	.bar-7 {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding-block: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(.admin-tone-info) {
		color: var(--info);
	}
</style>
