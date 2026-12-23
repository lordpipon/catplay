<script lang="ts">
	import { onSurface } from '$lib/utils/keyboard';
	import { currentLocale } from '$lib/i18n';
	import PullToRefresh from '$lib/components/self/PullToRefresh.svelte';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import DataTable from '$lib/components/self/DataTable.svelte';
	import LeaderboardSkeleton from '$lib/components/self/skeletons/LeaderboardSkeleton.svelte';
	import SEO from '$lib/components/self/SEO.svelte';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		CrownIcon,
		Target01Icon,
		Refresh01Icon,
		Award01Icon,
		Search01Icon,
		Cancel01Icon,
		Wallet01Icon,
		Calendar01Icon
	} from '@hugeicons/core-free-icons';
	import { formatValue, getPublicUrl } from '$lib/utils';
	import Input from '$lib/components/ui/input/input.svelte';
	import LeaderboardSearchSkeleton from '$lib/components/self/skeletons/LeaderboardSearchSkeleton.svelte';
	import * as Avatar from '$lib/components/ui/avatar';
	import ProfileBadges from '$lib/components/self/ProfileBadges.svelte';
	import UserName from '$lib/components/self/UserName.svelte';
	import { m } from '$lib/paraglide/messages';

	let searchOffset = $state(0);
	let searchQuery = $state('');
	let searchQueryValue = $state('');
	let searchQueryTimeout = $state<NodeJS.Timeout | null>(null);
	let leaderboardData = $state<any>(null);
	let loading = $state(true);

	onMount(async () => {
		const urlParams = new URLSearchParams(window.location.search);
		const search = urlParams.get('search');

		searchQuery = search || '';
		searchQueryValue = search || '';

		await fetchLeaderboardData();
	});

	function handleSearchKeydown(event: KeyboardEvent) {
		if (!/^[a-zA-Z0-9]$/.test(event.key) && event.key !== 'Enter') {
			return;
		}
		if (searchQueryTimeout) {
			clearTimeout(searchQueryTimeout);
		}

		if (event.key === 'Enter') {
			searchQueryValue = searchQuery;
			fetchLeaderboardData();
			return;
		}

		searchQueryTimeout = setTimeout(() => {
			searchQueryValue = searchQuery;
			fetchLeaderboardData();
		}, 500);
	}

	async function fetchLeaderboardData(offset = 0) {
		loading = true;
		try {
			const response = await fetch(`/api/leaderboard?search=${searchQueryValue}&offset=${offset}`);
			if (response.ok) {
				leaderboardData = await response.json();
			} else {
				toast.error(m.failed_to_load_leaderboard_data());
			}
		} catch (e) {
			console.error('Failed to fetch leaderboard data:', e);
			toast.error(m.failed_to_load_leaderboard_data());
		} finally {
			loading = false;
		}
	}

	function getRankIcon(index: number) {
		switch (index) {
			case 0:
				return { icon: CrownIcon, color: 'tone-warning' };
			case 1:
				return { icon: Award01Icon, color: 'tone-muted' };
			case 2:
				return { icon: Award01Icon, color: 'tone-warning' };
			default:
				return { icon: Target01Icon, color: 'tone-muted' };
		}
	}

	function getLiquidityWarning(liquidityRatio: number) {
		if (liquidityRatio < 0.1) return { text: '90%+ illiquid', color: 'tone-down' };
		if (liquidityRatio < 0.3) return { text: '70%+ illiquid', color: 'tone-warning' };
		if (liquidityRatio < 0.5) return { text: '50%+ illiquid', color: 'tone-warning' };
		return { text: m.mostly_liquid(), color: 'tone-up' };
	}

	const searchColumns = [
		{
			key: 'user',
			label: m.user(),
			render: (value: any, row: any) => ({
				component: 'user',
				image: row.image,
				name: row.name,
				username: row.username,
				nameColor: row.nameColor
			})
		}
	];

	const rugpullersColumns = [
		{
			key: 'rank',
			label: m.rank(),
			class: 'leaderboard-cell',
			render: (value: any, row: any, index: number) => {
				const rankInfo = getRankIcon(index);
				return {
					component: 'rank',
					icon: rankInfo.icon,
					color: rankInfo.color,
					number: index + 1
				};
			}
		},
		{
			key: 'user',
			label: m.user(),
			render: (value: any, row: any) => ({
				component: 'user',
				image: row.image,
				name: row.name,
				username: row.username,
				nameColor: row.nameColor
			})
		},
		{
			key: 'totalExtracted',
			label: m.profit_2(),
			class: 'leaderboard-cell-2',
			render: (value: any) => formatValue(value)
		}
	];

	const losersColumns = [
		{
			key: 'rank',
			label: m.rank(),
			class: 'leaderboard-cell',
			render: (value: any, row: any, index: number) => {
				const rankInfo = getRankIcon(index);
				return {
					component: 'rank',
					icon: rankInfo.icon,
					color: rankInfo.color,
					number: index + 1
				};
			}
		},
		{
			key: 'user',
			label: m.user(),
			render: (value: any, row: any) => ({
				component: 'user',
				image: row.image,
				name: row.name,
				username: row.username,
				nameColor: row.nameColor
			})
		},
		{
			key: 'totalLoss',
			label: m.loss_2(),
			class: 'leaderboard-cell-3',
			render: (value: any) => `-${formatValue(value)}`
		}
	];

	const cashKingsColumns = [
		{
			key: 'rank',
			label: m.rank(),
			class: 'leaderboard-cell',
			render: (value: any, row: any, index: number) => {
				const rankInfo = getRankIcon(index);
				return {
					component: 'rank',
					icon: rankInfo.icon,
					color: rankInfo.color,
					number: index + 1
				};
			}
		},
		{
			key: 'user',
			label: m.user(),
			render: (value: any, row: any) => ({
				component: 'user',
				image: row.image,
				name: row.name,
				username: row.username,
				nameColor: row.nameColor
			})
		},
		{
			key: 'baseCurrencyBalance',
			label: m.cash_3(),
			class: 'leaderboard-cell-2',
			render: (value: any) => formatValue(value)
		}
	];

	const millionairesColumns = [
		{
			key: 'rank',
			label: m.rank(),
			class: 'leaderboard-cell',
			render: (value: any, row: any, index: number) => {
				const rankInfo = getRankIcon(index);
				return {
					component: 'rank',
					icon: rankInfo.icon,
					color: rankInfo.color,
					number: index + 1
				};
			}
		},
		{
			key: 'user',
			label: m.user(),
			render: (value: any, row: any) => ({
				component: 'user',
				image: row.image,
				name: row.name,
				username: row.username,
				nameColor: row.nameColor
			})
		},
		{
			key: 'totalPortfolioValue',
			label: m.portfolio(),
			class: 'leaderboard-cell-2',
			render: (value: any) => formatValue(value)
		},
		{
			key: 'liquidityRatio',
			label: m.liquidity(),
			render: (value: any) => {
				const info = getLiquidityWarning(value);
				return {
					component: 'badge',
					variant: 'secondary',
					class: `copy-3 ${info.color}`,
					text: info.text
				};
			}
		}
	];
</script>

<SEO
	title={m.leaderboard_catplay()}
	description="View top performers in the Catplay cryptocurrency simulation game. See rankings for biggest profits, losses, cash holders, and portfolio values in our virtual trading game."
	keywords="crypto game leaderboard, trading simulation rankings, virtual portfolio rankings, crypto game winners"
/>

<PullToRefresh onRefresh={() => fetchLeaderboardData()} />

<div class="page">
	<header class="header-2">
		<div class="column-2">
			<div>
				<h1>{m.leaderboard()}</h1>
				<p class="note-8">{m.top_performers_and_market_activity()}</p>
			</div>
			<div class="inline-box-8">
				<div class="inline-box-9">
					<HugeiconsIcon icon={Search01Icon} size={16} class="leaderboard-icon"
					></HugeiconsIcon>
					<Input
						type="text"
						placeholder={m.search_by_username()}
						enterkeyhint="search"
						autocapitalize="off"
						autocorrect="off"
						spellcheck="false"
						class="leaderboard-input"
						bind:value={searchQuery}
						onkeydown={handleSearchKeydown}
					/>
				</div>
				{#if searchQueryValue}
					<Button aria-label={m.clear_search()}
						variant="outline"
						onclick={() => {
							searchQuery = '';
							searchQueryValue = '';
							fetchLeaderboardData();
						}}
						disabled={loading}
						class="leaderboard-button"
					>
						<HugeiconsIcon icon={Cancel01Icon} class="" />
					</Button>
				{/if}
				<Button aria-label={m.refresh()}
					variant="outline"
					onclick={() => fetchLeaderboardData(searchOffset)}
					disabled={loading}
					class="leaderboard-button"
				>
					<HugeiconsIcon icon={Refresh01Icon} class="" />
				</Button>
			</div>
		</div>
	</header>
	{#if loading}
		{#if searchQueryValue}
			<LeaderboardSearchSkeleton />
		{:else}
			<LeaderboardSkeleton />
		{/if}
	{:else if !leaderboardData}
		<div class="center">
			<div class="part-2">
				<div class="note-9">
					{m.failed_to_load_leaderboard()}
				</div>
				<Button onclick={() => fetchLeaderboardData()}>{m.try_again()}</Button>
			</div>
		</div>
	{:else}
		<div class="grid-box-5">
			{#if searchQueryValue}
				{#if leaderboardData.results.length > 0}
					<div class="column-3">
						<div class="grid-box-6">
							{#each leaderboardData.results as user}
								<Card.Root class="leaderboard-card"
									onclick={onSurface(() => goto(`/user/${user.username}`))}
								>
									<Card.Content>
										<div class="inline-box-10">
											<Avatar.Root class="leaderboard-avatar">
												<Avatar.Image src={getPublicUrl(user.image)} alt={user.name} />
												<Avatar.Fallback class="title"
													>{user.name?.charAt(0) || '?'}</Avatar.Fallback
												>
											</Avatar.Root>
											<div class="column-4">
												<div class="inline-box">
													<h4 class="title-3">
														<a href="/user/{user.username}"
															><UserName name={user.name} nameColor={user.nameColor} username={user.username} /></a
														>
													</h4>
													<ProfileBadges {user} showId={true} size="sm" />
												</div>
												<p class="note">@{user.username}</p>
												<div class="column-5">
													<div class="bar">
														<span class="inline-box-11">
															<HugeiconsIcon icon={Wallet01Icon} class="icon-12" />
															{m.portfolio()}
														</span>
														<span class="copy-11">
															{formatValue(user.totalPortfolioValue)}
														</span>
													</div>

													<div class="bar">
														<span class="inline-box-11">
															<HugeiconsIcon icon={Wallet01Icon} class="icon-12" />
															{m.cash_3()}
														</span>
														<span class="copy-12">
															{formatValue(user.baseCurrencyBalance)}
														</span>
													</div>
												</div>
												<div class="inline-box-12">
													<HugeiconsIcon
														icon={Calendar01Icon}
														class="icon-16-2"
													/>
													<p class="fine-print">
														{m.joined_createdat({ createdAt: new Date(user.createdAt).toLocaleDateString(currentLocale(), { year: 'numeric', month: 'long' }) })}
													</p>
												</div>
											</div>
										</div>
									</Card.Content>
								</Card.Root>
							{/each}
						</div>
					</div>
					<div class="column-6">
						<h2 class="note">
							{m.showing_searchoffset_count_of_total_results({ searchOffset: 1 + searchOffset, count: Math.min(leaderboardData.results.length, 9) + searchOffset, total: leaderboardData.total })}
						</h2>
						<div
							class="center-3"
						>
							{#each Array(Math.ceil(leaderboardData.total / 9)) as _, index}
								<Button
									variant={searchOffset === index * 9 ? 'outline' : 'ghost'}
									onclick={() => {
										if (searchOffset === index * 9) return;
										if (index * 9 > leaderboardData.total) return;

										searchOffset = index * 9;
										fetchLeaderboardData(searchOffset);
									}}
								>
									<h2 class="title">{index + 1}</h2>
								</Button>
							{/each}
						</div>
					</div>
				{:else}
					<div class="column-7">
						<h2 class="title-4">{m.no_users_found()}</h2>
						<p class="note-10">
							{m.no_users_match_your_search_searchqueryvalue({ searchQueryValue })}
						</p>
						<Button aria-label={m.clear_search()}
							variant="outline"
							onclick={() => {
								searchQuery = '';
								searchQueryValue = '';
								fetchLeaderboardData();
							}}
						>
							<h2 class="title">{m.clear_search()}</h2>
						</Button>
					</div>
				{/if}
			{:else}
				<Card.Root>
					<Card.Header>
						<Card.Title>{m.top_rugpullers_24h()}</Card.Title>
						<Card.Description class="leaderboard-card-description">
							{m.users_who_made_the_most_profit()}
						</Card.Description>
					</Card.Header>
					<Card.Content>
						<DataTable
							columns={rugpullersColumns}
							data={leaderboardData.topRugpullers}
							onRowClick={(user) => goto(`/user/${user.userUsername || user.username}`)}
							emptyMessage={m.no_major_profits_recorded_today()}
							enableUserPreview={true}
						/>
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Header>
						<Card.Title>{m.biggest_losses_24h()}</Card.Title>
						<Card.Description class="leaderboard-card-description"
							>{m.users_who_experienced_the_largest_losses()}</Card.Description
						>
					</Card.Header>
					<Card.Content>
						<DataTable
							columns={losersColumns}
							data={leaderboardData.biggestLosers}
							onRowClick={(user) => goto(`/user/${user.userUsername || user.username}`)}
							emptyMessage={m.no_major_losses_recorded_today()}
							enableUserPreview={true}
						/>
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Header>
						<Card.Title>{m.top_cash_holders()}</Card.Title>
						<Card.Description class="leaderboard-card-description"
							>{m.users_with_the_highest_liquid_cash()}</Card.Description
						>
					</Card.Header>
					<Card.Content>
						<DataTable
							columns={cashKingsColumns}
							data={leaderboardData.cashKings}
							onRowClick={(user) => goto(`/user/${user.userUsername || user.username}`)}
							emptyMessage={m.everyones_invested()}
							enableUserPreview={true}
						/>
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Header>
						<Card.Title>{m.highest_portfolio_values()}</Card.Title>
						<Card.Description class="leaderboard-card-description"
							>{m.users_with_the_largest_total_portfolio()}</Card.Description
						>
					</Card.Header>
					<Card.Content>
						<DataTable
							columns={millionairesColumns}
							data={leaderboardData.paperMillionaires}
							onRowClick={(user) => goto(`/user/${user.userUsername || user.username}`)}
							emptyMessage={m.no_large_portfolios_yet()}
							enableUserPreview={true}
						/>
					</Card.Content>
				</Card.Root>
			{/if}
		</div>
	{/if}
</div>

<style>
	.header-2 {
		margin-bottom: 1.5rem;
	}

	@media (width >= 48rem) {
		.header-2 {
			margin-bottom: 2rem;
		}
	}

	.note-8 {
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	@media (width >= 48rem) {
		.note-8 {
			font-size: 1rem;
			line-height: 1.5;
		}
	}

	.inline-box-9 {
		position: relative;
		display: flex;
		flex-grow: 1;
		align-items: center;
	}

	:global(.leaderboard-icon) {
		pointer-events: none;
		position: absolute;
		left: 0.75rem;
	}

	:global(.leaderboard-input) {
		flex-grow: 1;
		padding-left: 2.5rem;
	}

	:global(.leaderboard-button) {
		width: fit-content;
	}

	.note-9 {
		margin-bottom: 1rem;
		font-size: 1.125rem;
		line-height: 1.5556;
		color: var(--muted-foreground);
	}

	@media (width >= 48rem) {
		.note-9 {
			font-size: 1.25rem;
			line-height: 1.4;
		}
	}

	.grid-box-5 {
		display: grid;
		gap: 1.5rem;
	}

	@media (width >= 80rem) {
		.grid-box-5 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	.column-3 {
		display: flex;
		flex-direction: column;
	}

	@media (width >= 80rem) {
		.column-3 {
			grid-column: span 2 / span 2;
		}
	}

	.grid-box-6 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 1rem;
	}

	@media (width >= 48rem) {
		.grid-box-6 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (width >= 64rem) {
		.grid-box-6 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	:global(.leaderboard-card) {
		cursor: pointer;
		gap: 0.25rem;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 200ms;
	}

	@media (hover: hover) {
		:global(.leaderboard-card:hover) {
			background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		}
	}

	.inline-box-10 {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
	}

	:global(.leaderboard-avatar) {
		height: 3rem;
		width: 3rem;
		flex-shrink: 0;
	}

	.column-4 {
		display: flex;
		flex-grow: 1;
		flex-direction: column;
	}

	.title-3 {
		max-width: 150px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
	}

	@media (width >= 40rem) {
		.title-3 {
			max-width: 200px;
		}
	}

	.column-5 {
		margin-top: 0.5rem;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.inline-box-11 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.copy-11 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	.copy-12 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		color: var(--success);
		font-variant-numeric: tabular-nums;
	}

	.inline-box-12 {
		margin-top: 0.5rem;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.column-6 {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	@media (width >= 64rem) {
		.column-6 {
			flex-direction: row;
		}
	}

	@media (width >= 80rem) {
		.column-6 {
			grid-column: span 2 / span 2;
		}
	}

	.center-3 {
		display: flex;
		width: 100%;
		flex-grow: 1;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		overflow-x: auto;
	}

	@media (width >= 64rem) {
		.center-3 {
			width: auto;
			justify-content: flex-end;
		}
	}

	.column-7 {
		display: flex;
		height: 15rem;
		flex-direction: column;
		align-items: center;
		justify-content: center;
	}

	@media (width >= 80rem) {
		.column-7 {
			grid-column: span 2 / span 2;
		}
	}

	.title-4 {
		margin-bottom: 1rem;
		font-size: 1.25rem;
		line-height: 1.4;
	}

	.note-10 {
		margin-bottom: 1rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	@media (width >= 48rem) {
		.note-10 {
			font-size: 1rem;
			line-height: 1.5;
		}
	}

	:global(.leaderboard-card-description) {
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	@media (width >= 48rem) {
		:global(.leaderboard-card-description) {
			font-size: 0.875rem;
			line-height: 1.4286;
		}
	}

	:global(.leaderboard-cell) {
		width: 3rem;
	}

	@media (width >= 40rem) {
		:global(.leaderboard-cell) {
			width: auto;
			min-width: 80px;
		}
	}

	:global(.leaderboard-cell-2) {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
		color: var(--success);
		font-variant-numeric: tabular-nums;
	}

	:global(.leaderboard-cell-3) {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
		color: var(--destructive);
		font-variant-numeric: tabular-nums;
	}
</style>
