<script lang="ts">
	import * as Sidebar from '$lib/components/ui/sidebar';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Avatar from '$lib/components/ui/avatar';
	import { promoSentence } from '$lib/utils/promo';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Moon01Icon,
		Sun01Icon,
		Home03Icon,
		Store01Icon,
		Briefcase01Icon,
		Coins02Icon,
		ArrowUpDownIcon,
		Logout01Icon,
		Wallet01Icon,
		ChampionIcon,
		Activity01Icon,
		TradeUpIcon,
		TradeDownIcon,
		UserIcon,
		Settings01Icon,
		GiftIcon,
		Shield01Icon,
		Ticket01Icon,
		Analytics01Icon,
		JusticeScale01Icon,
		ShieldUserIcon,
		LegalHammerIcon,
		BookOpen01Icon,
		InformationCircleIcon,
		Notification01Icon,
		CrownIcon,
		Key01Icon,
		Joystick04Icon,
		ShoppingBasket01Icon,
		GemIcon,
		Award05Icon,
		File01Icon,
		ArrowDown01Icon,
		UserGroupIcon,
		Money01Icon,
		News01Icon,
		Message01Icon,
		PodiumIcon,
		SentIcon
	} from '@hugeicons/core-free-icons';
	import { mode, setMode } from 'mode-watcher';
	import type { HTMLAttributes } from 'svelte/elements';
	import { USER_DATA } from '$lib/stores/user-data';
	import { PORTFOLIO_SUMMARY, fetchPortfolioSummary, fetchPortfolioData } from '$lib/stores/portfolio-data';
	import { SITE_NAME } from '$lib/site';
	import { useSidebar } from '$lib/components/ui/sidebar/index.js';
	import SignInConfirmDialog from './SignInConfirmDialog.svelte';
	import DailyRewards from './DailyRewards.svelte';
	import PromoCodeDialog from './PromoCodeDialog.svelte';
	import UserManualModal from './UserManualModal.svelte';
	import SendMoneyModal from './SendMoneyModal.svelte';
	import { signOut } from '$lib/auth-client';
	import { formatValue, getPublicUrl } from '$lib/utils';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { liveTradesStore, isLoadingTrades } from '$lib/stores/websocket';
	import { onMount } from 'svelte';
	import { UNREAD_COUNT, fetchNotifications } from '$lib/stores/notifications';
	import { NEW_ACHIEVEMENTS_COUNT } from '$lib/stores/achievements';
	import { ARCADE_STATS, fetchArcadeStats } from '$lib/stores/arcade-stats';
	import { GEMS_BALANCE, fetchGemsBalance } from '$lib/stores/gems';
	import { CHAT_UNREAD_COUNT } from '$lib/stores/chat';
	import { m } from '$lib/paraglide/messages';
	import { hasFlag } from '$lib/data/flags';

	const data = {
		navMain: [
			{ title: m.home(), url: '/', icon: Home03Icon },
			{ title: m.market(), url: '/market', icon: Store01Icon },
			{ title: m.hopium(), url: '/hopium', icon: ArrowUpDownIcon },
			{ title: m.arcade(), url: '/arcade', icon: Joystick04Icon },
			{ title: m.lottery(), url: '/lottery', icon: Money01Icon },
			{ title: m.leaderboard(), url: '/leaderboard', icon: ChampionIcon },
			{ title: m.season(), url: '/season', icon: PodiumIcon },
			{ title: m.shop(), url: '/shop', icon: ShoppingBasket01Icon },
			{ title: m.achievements(), url: '/achievements', icon: Award05Icon },
			{ title: m.groups(), url: '/groups', icon: UserGroupIcon },
			{ title: m.portfolio(), url: '/portfolio', icon: Briefcase01Icon },
			{ title: m.treemap(), url: '/treemap', icon: Analytics01Icon },
			{ title: m.create_coin(), url: '/coin/create', icon: Coins02Icon },
			{ title: m.notifications(), url: '/notifications', icon: Notification01Icon },
			{ title: m.messages(), url: '/chat', icon: Message01Icon },
			{ title: m.vip(), url: '/vip', icon: CrownIcon },
			{ title: m.battlepass(), url: '/battlepass', icon: Award05Icon },
			{ title: m.quests(), url: '/quests', icon: File01Icon },
			{ title: m.updates(), url: '/updates', icon: News01Icon },
			{ title: m.about(), url: '/about', icon: InformationCircleIcon },
		]
	};

	const groupDefs = [
		{ label: m.trade(), urls: ['/', '/market', '/portfolio', '/coin/create', '/treemap'] },
		{ label: m.play(), urls: ['/arcade', '/hopium', '/lottery', '/shop', '/vip'] },
		{ label: m.progress(), urls: ['/leaderboard', '/season', '/battlepass', '/quests', '/achievements'] },
		{ label: m.community(), urls: ['/notifications', '/chat', '/groups', '/updates', '/about'] }
	];
	const navGroups = groupDefs.map((group) => ({
		label: group.label,
		items: group.urls.map((url) => data.navMain.find((item) => item.url === url)!)
	}));

	type MenuButtonProps = HTMLAttributes<HTMLAnchorElement | HTMLButtonElement>;

	const { setOpenMobile, isMobile } = useSidebar();
	let shouldSignIn = $state(false);
	let showPromoCode = $state(false);
	let showUserManual = $state(false);
	let showSendMoney = $state(false);

	onMount(() => {
		if ($USER_DATA) {
			fetchPortfolioSummary();
			fetchNotifications();
			fetchArcadeStats();
			fetchGemsBalance();
			fetch('/api/achievements/unclaimed')
				.then((r) => r.json())
				.then((d) => NEW_ACHIEVEMENTS_COUNT.set(d.count))
				.catch(() => {});
		} else {
			PORTFOLIO_SUMMARY.set(null);
			ARCADE_STATS.set(null);
		}
	});

	function isNavActive(url: string, pathname: string): boolean {
		if (url === '/') return pathname === '/';
		if (url === '/coin/create') return pathname === url;
		if (url === '/market') {
			return (
				pathname === url ||
				(pathname.startsWith('/coin/') && pathname !== '/coin/create')
			);
		}
		return pathname === url || pathname.startsWith(`${url}/`);
	}

	function handleNavClick(title: string) {
		setOpenMobile(false);
	}

	function handleModeToggle() {
		setMode(mode.current === 'light' ? 'dark' : 'light');
	}
	function formatCurrency(value: number): string {
		return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	}
	function handleLiveTradesClick() { goto('/live'); setOpenMobile(false); }
	async function handleTradeClick(coinSymbol: string, trade: any) {
		if (trade.type === 'TRANSFER_IN' || trade.type === 'TRANSFER_OUT') {
			await goto(`/user/${trade.username}`, { invalidateAll: true });
		} else {
			await goto(`/coin/${coinSymbol.toLowerCase()}`, { invalidateAll: true });
		}
		setOpenMobile(false);
	}
	function handleAccountClick() { if ($USER_DATA) { goto(`/user/${$USER_DATA.id}`); setOpenMobile(false); } }
	function handleSettingsClick() { goto('/settings'); setOpenMobile(false); }
	function handleAdminClick() { goto('/admin'); setOpenMobile(false); }
	function handleHeadAdminClick() { goto('/admin/head'); setOpenMobile(false); }
	function handleUserManagementClick() { goto('/admin/users'); setOpenMobile(false); }
	function handlePromoCodesClick() { goto('/admin/promo'); setOpenMobile(false); }
	function handleAdminLogsClick() { goto('/admin/logs'); setOpenMobile(false); }
	function handleTermsClick() { goto('/legal/terms'); setOpenMobile(false); }
	function handlePrivacyClick() { goto('/legal/privacy'); setOpenMobile(false); }
	function handleUserManualClick() { showUserManual = true; setOpenMobile(false); }
	function handlePrestigeClick() { goto('/prestige'); setOpenMobile(false); }
	function handleAPIClick() { goto('/api'); setOpenMobile(false); }
	function handleSendMoneyClick() {
		fetchPortfolioData();
		showSendMoney = true;
		setOpenMobile(false);
	}
</script>

<SignInConfirmDialog bind:open={shouldSignIn} />
<PromoCodeDialog bind:open={showPromoCode} />
<UserManualModal bind:open={showUserManual} />
<SendMoneyModal bind:open={showSendMoney} />
<Sidebar.Root collapsible="offcanvas" role="navigation" aria-label={m.main_menu()}>
	<Sidebar.Header>
		<a href="/" onclick={() => setOpenMobile(false)} class="group/logo link-2">
			<span class="cat-ears copy-11">
				<img src="/catplay.png" class="image" alt="" />
			</span>
			<span class="column-3">
				<span class="font-display figure-4">{SITE_NAME}</span>
				{#if hasFlag($USER_DATA?.flags, 'IS_HEAD_ADMIN')}
					<span class="fine-print">{m.headadmin()}</span>
				{:else if hasFlag($USER_DATA?.flags, 'IS_ADMIN')}
					<span class="fine-print">{m.admin()}</span>
				{/if}
			</span>
		</a>
	</Sidebar.Header>

	<Sidebar.Content>
		{#if $USER_DATA}
			<Sidebar.Group>
				<Sidebar.GroupContent>
					<div class="app-sidebar-stack">
						{#if !$PORTFOLIO_SUMMARY}
							<div class="bar">
								<div class="inline-box"><Skeleton class="app-sidebar-skeleton" /><Skeleton class="skeleton" /></div>
								<Skeleton class="app-sidebar-skeleton-2" />
							</div>
							<div class="stack-2">
								<div class="bar-2"><Skeleton class="app-sidebar-skeleton-3" /><Skeleton class="skeleton-6" /></div>
								<div class="bar-2"><Skeleton class="app-sidebar-skeleton-4" /><Skeleton class="skeleton-6" /></div>
							</div>
						{:else}
							<div class="bar-7">
								<div class="inline-box">
									<HugeiconsIcon icon={Wallet01Icon} class="icon-16-2" />
									<span class="copy-12">{m.total_value()}</span>
								</div>
								<Badge variant="secondary" class="badge">${formatCurrency($PORTFOLIO_SUMMARY.totalValue)}</Badge>
							</div>
							<div class="app-sidebar-stack-2">
								<div class="bar">
									<span>{m.cash_2()}</span>
									<span class="inline-box-4">
										<span class="copy-13">${formatCurrency($PORTFOLIO_SUMMARY.baseCurrencyBalance)}</span>
										<button aria-label={m.send_money()}
											type="button"
											title={m.send_money()}
											onclick={handleSendMoneyClick}
											class="button-3"
										>
											<HugeiconsIcon icon={SentIcon} size={12} strokeWidth={2} />
										</button>
									</span>
								</div>
								<div class="bar-2">
									<span>{m.coins_2()}</span>
									<span class="copy-13">${formatCurrency($PORTFOLIO_SUMMARY.totalCoinValue)}</span>
								</div>
								{#if $GEMS_BALANCE !== null}
									<div class="bar-2">
										<span>{m.gems()}</span>
										<span class="badge" style="color: var(--gems)">
											<HugeiconsIcon icon={GemIcon} size={14} strokeWidth={2} style="display: inline; vertical-align: middle; color: var(--gems)" />
											{$GEMS_BALANCE.toLocaleString()}
										</span>
									</div>
								{/if}
							</div>
						{/if}
					</div>
				</Sidebar.GroupContent>
			</Sidebar.Group>
		{/if}

		{#if $USER_DATA}
			<Sidebar.Group>
				<Sidebar.GroupContent>
					<div class="spaced-5">
						{#if !$PORTFOLIO_SUMMARY}
							<div class="stack"><Skeleton class="app-sidebar-skeleton-5" /></div>
						{:else}
							<DailyRewards />
						{/if}
					</div>
				</Sidebar.GroupContent>
			</Sidebar.Group>
		{/if}

		{#each navGroups as group (group.label)}
		<Sidebar.Group class="app-sidebar-sidebar-group">
			<Sidebar.GroupLabel class="font-display app-sidebar-sidebar-group-label">
				{group.label}
			</Sidebar.GroupLabel>
			<Sidebar.GroupContent>
				<Sidebar.Menu>
					{#each group.items as item (item.url)}
						{@const active = isNavActive(item.url, page.url.pathname)}
						<Sidebar.MenuItem>
							<Sidebar.MenuButton isActive={active}>
								{#snippet child({ props }: { props: MenuButtonProps })}
									<a
										href={item.url || '/'}
										aria-current={active ? 'page' : undefined}
										data-active={active}
										onclick={() => handleNavClick(item.title)}
										class={`${props.class} app-sidebar-link ${(item.url === '/notifications' || item.url === '/chat') && !$USER_DATA ? 'app-sidebar-dimmed' : ''}`}
									>
										<HugeiconsIcon icon={item.icon} />
										<span>{item.title}</span>
										{#if active}
											<span class="paw-icon copy-14" aria-hidden="true"></span>
										{/if}
										{#if item.url === '/notifications' && $UNREAD_COUNT > 0 && $USER_DATA}
											<Sidebar.MenuBadge class="app-sidebar-sidebar-menu-badge">
												{$UNREAD_COUNT > 99 ? '99+' : $UNREAD_COUNT}
											</Sidebar.MenuBadge>
										{/if}
										{#if item.url === '/achievements' && $NEW_ACHIEVEMENTS_COUNT > 0 && $USER_DATA}
											<Sidebar.MenuBadge class="app-sidebar-sidebar-menu-badge-2">
												{$NEW_ACHIEVEMENTS_COUNT > 99 ? '99+' : $NEW_ACHIEVEMENTS_COUNT}
											</Sidebar.MenuBadge>
										{/if}
										{#if item.url === '/chat' && $CHAT_UNREAD_COUNT > 0 && $USER_DATA}
											<Sidebar.MenuBadge class="app-sidebar-sidebar-menu-badge">
												{$CHAT_UNREAD_COUNT > 99 ? '99+' : $CHAT_UNREAD_COUNT}
											</Sidebar.MenuBadge>
										{/if}
									</a>
								{/snippet}
							</Sidebar.MenuButton>
						</Sidebar.MenuItem>
					{/each}
				</Sidebar.Menu>
			</Sidebar.GroupContent>
		</Sidebar.Group>
		{/each}

		<Sidebar.Group>
			<Sidebar.GroupLabel class="bar">
				<div class="inline-box">
					<HugeiconsIcon icon={Activity01Icon} class="icon-16" />
					<span>{m.live_trades()}</span>
				</div>
				<button onclick={handleLiveTradesClick} class="button-4">
					{m.view_all()}
				</button>
			</Sidebar.GroupLabel>
			<Sidebar.GroupContent>
				<div class="app-sidebar-stack-3">
					{#if $isLoadingTrades}
						{#each Array(5) as _, i}
							<div class="inline-box-9">
								<div class="inline-box-4">
									<Skeleton class="app-sidebar-skeleton-6" />
									<Skeleton class="app-sidebar-skeleton-7" />
								</div>
								<div class="part"><div class="inline-box-4"><Skeleton class="skeleton-6" /><Skeleton class="app-sidebar-skeleton-8" /></div></div>
							</div>
						{/each}
					{:else if $liveTradesStore.length === 0}
						<div class="fine-print-6">{m.no_big_trades_yet()}</div>
					{:else}
						{#each $liveTradesStore.slice(0, 5) as trade, index (`${trade.timestamp}-${trade.username}-${trade.coinSymbol}-${index}`)}
							<button
								onclick={() => handleTradeClick(trade.coinSymbol, trade)}
								class="button-5"
							>
								{#if trade.viaPromo}
									<span class="tone-muted">{promoSentence(trade.username, trade.promoCreator, trade.totalValue, trade.amount, trade.coinSymbol)}</span>
								{:else}
								<div class="inline-box-4">
									{#if trade.type === 'TRANSFER_IN' || trade.type === 'TRANSFER_OUT'}
										<HugeiconsIcon icon={Activity01Icon} class="app-sidebar-icon-12" />
										<Badge variant="outline" class="app-sidebar-badge">
											{trade.type === 'TRANSFER_IN' ? m.rec() : m.sent()}
										</Badge>
									{:else if trade.type === 'BUY'}
										<HugeiconsIcon icon={TradeUpIcon} class="app-sidebar-icon-12-2" />
										<Badge variant="outline" class="app-sidebar-badge-2">{m.buy()}</Badge>
									{:else}
										<HugeiconsIcon icon={TradeDownIcon} class="app-sidebar-icon-12-3" />
										<Badge variant="outline" class="app-sidebar-badge-3">{m.sell()}</Badge>
									{/if}
								</div>
								<div class="part-9">
									<div class="inline-box-4">
										{#if trade.type === 'TRANSFER_IN' || trade.type === 'TRANSFER_OUT'}
											<span class="copy-15">
												{#if trade.coinSymbol === 'gems'}
													{m.totalvalue_gems({ totalValue: trade.totalValue })}
												{:else}
													{formatValue(trade.totalValue)}
												{/if}
											</span>
											{#if trade.amount > 0 && trade.coinSymbol !== 'gems'}<span class="tone-muted">*{trade.coinSymbol}</span>{/if}
											<span class="tone-muted">{trade.type === 'TRANSFER_IN' ? m.to_2() : m.from()}</span>
										{:else}
											<span class="copy-15">{formatValue(trade.totalValue)}</span>
											<span class="tone-muted">*{trade.coinSymbol}</span>
											<span class="tone-muted">{m.by()}</span>
										{/if}
										<span class="tone-muted">@{trade.username}</span>
									</div>
								</div>
								{/if}
							</button>
						{/each}
					{/if}
				</div>
			</Sidebar.GroupContent>
		</Sidebar.Group>
	</Sidebar.Content>

	{#if $USER_DATA}
		<Sidebar.Footer>
			<Sidebar.Menu>
				<Sidebar.MenuItem>
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>
							{#snippet child({ props })}
								<Sidebar.MenuButton size="lg" class="app-sidebar-sidebar-menu-button" {...props}>
									<Avatar.Root class="app-sidebar-avatar">
										<Avatar.Image src={getPublicUrl($USER_DATA.image)} alt={$USER_DATA.name} />
										<Avatar.Fallback class="app-sidebar-avatar-fallback">?</Avatar.Fallback>
									</Avatar.Root>
									<div class="grid-box-5">
										<span class="ellipsis-5">{$USER_DATA.name}</span>
										<span class="ellipsis-6">@{$USER_DATA.username}</span>
									</div>
									<HugeiconsIcon icon={ArrowDown01Icon} class="app-sidebar-icon-16" />
								</Sidebar.MenuButton>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content class="app-sidebar-dropdown-menu-content" side={isMobile ? 'bottom' : 'right'} align="end" sideOffset={12}>
							<DropdownMenu.Label class="app-sidebar-dropdown-menu-label">
								<div class="inline-box-10">
									<Avatar.Root class="app-sidebar-avatar">
										<Avatar.Image src={getPublicUrl($USER_DATA.image)} alt={$USER_DATA.name} />
										<Avatar.Fallback class="app-sidebar-avatar-fallback">?</Avatar.Fallback>
									</Avatar.Root>
									<div class="grid-box-5">
										<span class="ellipsis-5">{$USER_DATA.name}</span>
										<span class="ellipsis-6">@{$USER_DATA.username}</span>
									</div>
								</div>
							</DropdownMenu.Label>
							<DropdownMenu.Separator />
							<DropdownMenu.Group>
								<DropdownMenu.Item onclick={handleAccountClick}><HugeiconsIcon icon={UserIcon} />{m.account()}</DropdownMenu.Item>
								<DropdownMenu.Item onclick={handleSettingsClick}><HugeiconsIcon icon={Settings01Icon} />{m.settings()}</DropdownMenu.Item>
								<DropdownMenu.Item onclick={handlePrestigeClick}><HugeiconsIcon icon={CrownIcon} />{m.prestige()}</DropdownMenu.Item>
							</DropdownMenu.Group>
							<DropdownMenu.Separator />
							<DropdownMenu.Group>
								<DropdownMenu.Item onclick={handleAPIClick}><HugeiconsIcon icon={Key01Icon} />{m.api()}</DropdownMenu.Item>
								<DropdownMenu.Item onclick={() => { showPromoCode = true; setOpenMobile(false); }}><HugeiconsIcon icon={GiftIcon} />{m.promo_code()}</DropdownMenu.Item>
								<DropdownMenu.Item onclick={handleUserManualClick}><HugeiconsIcon icon={BookOpen01Icon} />{m.user_manual()}</DropdownMenu.Item>
								<DropdownMenu.Item onclick={handleModeToggle}>
									{#if mode.current === 'light'}<HugeiconsIcon icon={Moon01Icon} />{m.dark_mode()}{:else}<HugeiconsIcon icon={Sun01Icon} />{m.light_mode()}{/if}
								</DropdownMenu.Item>
							</DropdownMenu.Group>
							{#if hasFlag($USER_DATA?.flags, 'IS_ADMIN', 'IS_HEAD_ADMIN')}
								<DropdownMenu.Separator />
								<DropdownMenu.Group>
									{#if hasFlag($USER_DATA?.flags, 'IS_HEAD_ADMIN')}
										<DropdownMenu.Item onclick={handleHeadAdminClick} class="app-sidebar-dropdown-menu-item">
											<HugeiconsIcon icon={Shield01Icon} class="app-sidebar-icon" />{m.head_admin_panel()}
										</DropdownMenu.Item>
									{/if}
									{#if hasFlag($USER_DATA.flags, 'IS_ADMIN', 'IS_HEAD_ADMIN')}
										<DropdownMenu.Item onclick={handleAdminClick} class="app-sidebar-dropdown-menu-item-2"><HugeiconsIcon icon={Shield01Icon} class="app-sidebar-tone-primary" />{m.admin_panel()}</DropdownMenu.Item>
										<DropdownMenu.Item onclick={handleUserManagementClick} class="app-sidebar-dropdown-menu-item-2"><HugeiconsIcon icon={LegalHammerIcon} class="app-sidebar-tone-primary" />{m.user_management()}</DropdownMenu.Item>
										<DropdownMenu.Item onclick={handlePromoCodesClick} class="app-sidebar-dropdown-menu-item-2"><HugeiconsIcon icon={Ticket01Icon} class="app-sidebar-tone-primary" />{m.manage_codes()}</DropdownMenu.Item>
										<DropdownMenu.Item onclick={handleAdminLogsClick} class="app-sidebar-dropdown-menu-item-2"><HugeiconsIcon icon={Shield01Icon} class="app-sidebar-tone-primary" />{m.admin_logs()}</DropdownMenu.Item>
									{/if}
								</DropdownMenu.Group>
							{/if}
							<DropdownMenu.Separator />
							<DropdownMenu.Group>
								<DropdownMenu.Item onclick={handleTermsClick}><HugeiconsIcon icon={JusticeScale01Icon} />{m.terms_of_service()}</DropdownMenu.Item>
								<DropdownMenu.Item onclick={handlePrivacyClick}><HugeiconsIcon icon={ShieldUserIcon} />{m.privacy_policy()}</DropdownMenu.Item>
							</DropdownMenu.Group>
							<DropdownMenu.Separator />
							<DropdownMenu.Item onclick={() => { USER_DATA.set(null); signOut().finally(() => { window.location.reload(); }); }}>
								<HugeiconsIcon icon={Logout01Icon} />{m.log_out()}
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				</Sidebar.MenuItem>
			</Sidebar.Menu>
		</Sidebar.Footer>
	{:else}
		<Sidebar.Footer>
			<Sidebar.Menu>
				<Sidebar.MenuItem>
					<Button class="button" onclick={() => { shouldSignIn = true; setOpenMobile(false); }}>
						{m.sign_in()}
					</Button>
				</Sidebar.MenuItem>
				<Sidebar.MenuItem>
					<Sidebar.MenuButton>
						{#snippet child({ props }: { props: MenuButtonProps })}
							<a href="/legal/terms" onclick={handleTermsClick} class={`${props.class}`}>
								<HugeiconsIcon icon={JusticeScale01Icon} /><span>{m.terms_of_service()}</span>
							</a>
						{/snippet}
					</Sidebar.MenuButton>
				</Sidebar.MenuItem>
				<Sidebar.MenuItem>
					<Sidebar.MenuButton>
						{#snippet child({ props }: { props: MenuButtonProps })}
							<a href="/legal/privacy" onclick={handlePrivacyClick} class={`${props.class}`}>
								<HugeiconsIcon icon={ShieldUserIcon} /><span>{m.privacy_policy()}</span>
							</a>
						{/snippet}
					</Sidebar.MenuButton>
				</Sidebar.MenuItem>
			</Sidebar.Menu>
		</Sidebar.Footer>
	{/if}
</Sidebar.Root>

<style>
	.link-2 {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		padding-inline: 0.25rem;
		padding-top: 0.75rem;
		padding-bottom: 0.25rem;
	}

	.copy-11 {
		display: block;
		flex-shrink: 0;
		--ear-color: var(--primary);
	}

	.copy-11::before {
		left: 0.25rem !important;
		height: 0.75rem !important;
		content: "";
		width: 0.875rem !important;
	}

	.copy-11::after {
		left: 22px !important;
		height: 0.75rem !important;
		content: "";
		width: 0.875rem !important;
	}

	.image {
		width: 2.5rem;
		height: 2.5rem;
		border-radius: var(--radius-2xl);
		box-shadow: 0 0 0 2px var(--primary);
	}

	.column-3 {
		display: flex;
		min-width: 0;
		flex-direction: column;
		line-height: 1.25;
	}

	.figure-4 {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 1.25rem;
		line-height: 1.4;
		font-weight: 700;
	}

	:global(.app-sidebar-stack) {
		border-radius: var(--radius-2xl);
		border-style: solid;
		border-width: 1px;
		background-color: var(--card);
		padding: 0.75rem;
		box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
	}

	:global(:where(.app-sidebar-stack > :not(:last-child))) {
		margin-bottom: 0.5rem;
		box-shadow: none;
	}

	:global(.app-sidebar-skeleton) {
		height: 1rem;
		width: 1rem;
		border-radius: 0.25rem;
	}

	:global(.app-sidebar-skeleton-2) {
		height: 1.25rem;
		width: 4rem;
		border-radius: 0.25rem;
	}

	:global(.app-sidebar-skeleton-3) {
		height: 0.75rem;
		width: 2rem;
	}

	:global(.app-sidebar-skeleton-4) {
		height: 0.75rem;
		width: 2.5rem;
	}

	.bar-7 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		column-gap: 0.5rem;
		row-gap: 0.25rem;
	}

	.copy-12 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		white-space: nowrap;
	}

	:global(.app-sidebar-stack-2) {
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	:global(:where(.app-sidebar-stack-2 > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	.copy-13 {
		font-weight: 700;
		color: var(--success);
		font-variant-numeric: tabular-nums;
	}

	.button-3 {
		margin-left: 0.125rem;
		display: flex;
		width: 1rem;
		height: 1rem;
		cursor: pointer;
		align-items: center;
		justify-content: center;
		border-radius: 0.25rem;
		color: var(--muted-foreground);
	}

	@media (hover: hover) {
		.button-3:hover {
			background-color: var(--sidebar-accent);
			color: var(--sidebar-accent-foreground);
		}
	}

	.spaced-5 {
		padding-inline: 0.5rem;
		padding-block: 0.25rem;
	}

	:global(.app-sidebar-skeleton-5) {
		height: 2rem;
		width: 100%;
		border-radius: 0.25rem;
	}

	:global(.app-sidebar-sidebar-group) {
		padding-block: 0.25rem;
	}

	:global(.app-sidebar-sidebar-group-label) {
		font-size: 11px;
		line-height: 1.5;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	:global(.app-sidebar-link) {
		height: 2rem !important;
	}

	.copy-14 {
		margin-left: auto;
		width: 0.875rem;
		height: 0.875rem;
		rotate: 12deg;
	}

	:global(.app-sidebar-sidebar-menu-badge) {
		background-color: var(--primary);
		color: var(--primary-foreground);
	}

	:global(.app-sidebar-sidebar-menu-badge-2) {
		background-color: oklch(79.5% 0.184 86.047);
		color: #000;
	}

	.button-4 {
		cursor: pointer;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.button-4:hover {
			color: var(--foreground);
		}
	}

	:global(.app-sidebar-stack-3) {
		padding-inline: 0.5rem;
		padding-block: 0.25rem;
	}

	:global(:where(.app-sidebar-stack-3 > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	.inline-box-9 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding-block: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	:global(.app-sidebar-skeleton-6) {
		height: 0.75rem;
		width: 0.75rem;
		border-radius: 9999px;
	}

	:global(.app-sidebar-skeleton-7) {
		height: 1rem;
		width: 2rem;
	}

	:global(.app-sidebar-skeleton-8) {
		height: 0.75rem;
		width: 7rem;
	}

	.fine-print-6 {
		padding-block: 0.5rem;
		text-align: center;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.button-5 {
		display: flex;
		width: 100%;
		cursor: pointer;
		align-items: center;
		gap: 0.5rem;
		border-radius: 0.25rem;
		padding-inline: 0.25rem;
		padding-block: 0.25rem;
		text-align: left;
		font-size: 0.75rem;
		line-height: 1.3333;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.button-5:hover {
			background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		}
	}

	:global(.app-sidebar-icon-12) {
		height: 0.75rem;
		width: 0.75rem;
		color: oklch(62.3% 0.214 259.815);
	}

	:global(.app-sidebar-badge) {
		height: 1rem;
		border-color: oklch(62.3% 0.214 259.815);
		padding-inline: 0.25rem;
		padding-block: 0;
		font-size: 10px;
		color: oklch(62.3% 0.214 259.815);
	}

	:global(.app-sidebar-icon-12-2) {
		height: 0.75rem;
		width: 0.75rem;
		color: oklch(72.3% 0.219 149.579);
	}

	:global(.app-sidebar-badge-2) {
		height: 1rem;
		border-color: oklch(72.3% 0.219 149.579);
		padding-inline: 0.25rem;
		padding-block: 0;
		font-size: 10px;
		color: oklch(72.3% 0.219 149.579);
	}

	:global(.app-sidebar-icon-12-3) {
		height: 0.75rem;
		width: 0.75rem;
		color: oklch(63.7% 0.237 25.331);
	}

	:global(.app-sidebar-badge-3) {
		height: 1rem;
		border-color: oklch(63.7% 0.237 25.331);
		padding-inline: 0.25rem;
		padding-block: 0;
		font-size: 10px;
		color: oklch(63.7% 0.237 25.331);
	}

	.part-9 {
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.copy-15 {
		font-weight: 500;
		color: var(--foreground);
	}

	:global(.app-sidebar-sidebar-menu-button[data-state="open"]) {
		background-color: var(--sidebar-accent);
		color: var(--sidebar-accent-foreground);
	}

	:global(.app-sidebar-avatar) {
		width: 2rem;
		height: 2rem;
		border-radius: var(--radius);
	}

	:global(.app-sidebar-avatar-fallback) {
		border-radius: var(--radius);
	}

	.grid-box-5 {
		display: grid;
		flex: 1;
		text-align: left;
		font-size: 0.875rem;
		line-height: 1.25;
	}

	.ellipsis-5 {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-weight: 500;
	}

	.ellipsis-6 {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	:global(.app-sidebar-icon-16) {
		margin-left: auto;
		width: 1rem;
		height: 1rem;
	}

	:global(.app-sidebar-dropdown-menu-content) {
		width: var(--bits-dropdown-menu-anchor-width);
		min-width: 14rem;
		border-radius: var(--radius);
		padding: 0.5rem;
	}

	:global(.app-sidebar-dropdown-menu-label) {
		padding: 0;
		font-weight: 400;
	}

	.inline-box-10 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding-inline: 0.25rem;
		padding-block: 0.375rem;
		text-align: left;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(.app-sidebar-dropdown-menu-item) {
		color: oklch(70.5% 0.213 47.604);
	}

	:global(.app-sidebar-dropdown-menu-item:focus) {
		background-color: color-mix(in oklab, oklch(70.5% 0.213 47.604) 10%, transparent);
		color: oklch(70.5% 0.213 47.604) !important;
	}

	:global(.app-sidebar-icon) {
		color: oklch(70.5% 0.213 47.604);
	}

	:global(.app-sidebar-dropdown-menu-item-2) {
		color: var(--primary);
	}

	@media (hover: hover) {
		:global(.app-sidebar-dropdown-menu-item-2:hover) {
			color: var(--primary) !important;
		}
	}

	:global(.app-sidebar-tone-primary) {
		color: var(--primary);
	}

	:global(.app-sidebar-dimmed) {
		pointer-events: none;
		opacity: 50%;
	}
</style>
