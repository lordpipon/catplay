<script lang="ts">
	import { transactionNote } from '$lib/utils/promo';
	import { m } from '$lib/paraglide/messages';
	import { currentLocale, translateText } from '$lib/i18n';
	import * as Card from '$lib/components/ui/card';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import DataTable from '$lib/components/self/DataTable.svelte';
	import ProfileBadges from '$lib/components/self/ProfileBadges.svelte';
	import UserName from '$lib/components/self/UserName.svelte';
	import ProfileSkeleton from '$lib/components/self/skeletons/ProfileSkeleton.svelte';
	import SEO from '$lib/components/self/SEO.svelte';
	import { getPublicUrl, formatPrice, formatValue, formatQuantity, formatDate } from '$lib/utils';
	import { onMount, untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Calendar01Icon,
		Invoice03Icon,
		ClockIcon,
		Globe02Icon,
		Locker01Icon,
		Message01Icon,
		UserAdd01Icon,
		UserCheck01Icon,
		UserRemove01Icon
	} from '@hugeicons/core-free-icons';
	import SendMoneyModal from '$lib/components/self/SendMoneyModal.svelte';

	import { fetchPortfolioData, fetchPortfolioSummary } from '$lib/stores/portfolio-data';
	import { goto } from '$app/navigation';
	import { USER_DATA } from '$lib/stores/user-data';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import * as Dialog from '$lib/components/ui/dialog';
	import { haptic } from '$lib/stores/haptics';
	import { formatTimezone, getTimezoneDate } from '$lib/utils/timezones.js';
	import { getCountry } from '$lib/data/countries';


	let { data } = $props();
	let username = $derived(data.username);

	let profileData = $state(data.profileData);
	let recentTransactions = $state(data.recentTransactions);
	let loading = $state(false);
	let usersTimezone = getTimezoneDate(profileData?.profile?.timezone);
	let userAchievements = $state<any[]>([]);
	let userGroups = $state<any[]>([]);
	let groupsLoading = $state(false);

	let previousUsername = $state<string | null>(null);

	let friendStatus = $state<{ status: string; direction?: string } | null>(null);
	let friendLoading = $state(false);

	$effect(() => {
		profileData = data.profileData;
		recentTransactions = data.recentTransactions;
	});

	let isOwnProfile = $derived(
		$USER_DATA && profileData?.profile && $USER_DATA.username === profileData.profile.username
	);

	let isBlocked = $state(false);
	let blockLoading = $state(false);
	let sendMoneyOpen = $state(false);
	let linkCopied = $state(false);

	async function loadRelationship() {
		if (!$USER_DATA || isOwnProfile || !profileData?.profile) {
			isBlocked = false;
			return;
		}
		const target = username;
		try {
			const res = await fetch(`/api/user/${encodeURIComponent(target)}/relationship`);
			if (!res.ok || target !== username) return;
			const d = await res.json();
			isBlocked = !!d.isBlocked;
			const current = untrack(() => followData);
			if (current) {
				followData = {
					...current,
					isFollowing: !!d.isFollowing,
					followersCount: Number(d.followers ?? current.followersCount ?? 0),
					followingCount: Number(d.following ?? current.followingCount ?? 0)
				};
			}
		} catch {
			// Relationship is optional metadata; ignore transient failures.
		}
	}

	$effect(() => {
		if (!$USER_DATA || isOwnProfile || !profileData?.profile) {
			isBlocked = false;
			return;
		}
		void loadRelationship();
	});

	async function openSendMoney() {
		// The dialog reads balances from the portfolio store, which is only filled
		// on the Portfolio page otherwise.
		void fetchPortfolioData();
		sendMoneyOpen = true;
	}

	async function copyProfileLink() {
		try {
			await navigator.clipboard.writeText(`${window.location.origin}/user/${username}`);
			linkCopied = true;
			haptic.trigger('light');
			toast.success(m.profile_link_copied());
			setTimeout(() => (linkCopied = false), 2000);
		} catch {
			toast.error(m.could_not_copy_the_link());
		}
	}

	async function toggleBlock() {
		if (!$USER_DATA || isOwnProfile || blockLoading) return;
		blockLoading = true;
		try {
			const res = await fetch(`/api/user/${username}/block`, {
				method: isBlocked ? 'DELETE' : 'POST'
			});
			if (res.ok) {
				isBlocked = !isBlocked;
				haptic.trigger(isBlocked ? 'warning' : 'light');
				toast.success(translateText(isBlocked ? m.user_blocked() : m.user_unblocked()));
			} else {
				const d = await res.json();
				toast.error(translateText(d.message || m.failed_to_update_block_status()));
			}
		} catch {
			toast.error(m.failed_to_update_block_status());
		} finally {
			blockLoading = false;
		}
	}

	async function fetchUserGroups() {
		if (!profileData?.profile?.id) return;
		groupsLoading = true;
		try {
			const res = await fetch(`/api/user/${profileData.profile.id}/groups`);
			if (res.ok) {
				const d = await res.json();
				userGroups = d.groups || [];
			}
		} catch {
		} finally {
			groupsLoading = false;
		}
	}

	async function checkFriendStatus() {
		if (!$USER_DATA || isOwnProfile || !profileData?.profile?.id) return;
		try {
			const res = await fetch(`/api/friends/status/${profileData.profile.id}`);
			if (res.ok) {
				friendStatus = await res.json();
			}
		} catch {}
	}

	function friendErrorMessage(data: any, fallback: string) {
		return data?.message || data?.error || fallback;
	}

	async function sendFriendRequest() {
		if (!$USER_DATA || friendLoading || !profileData?.profile?.id) return;
		friendLoading = true;
		try {
			const res = await fetch('/api/friends', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ targetUserId: profileData.profile.id, action: 'send' })
			});
			const d = await res.json().catch(() => null);
			if (res.ok) {
				friendStatus = { status: 'pending', direction: 'outgoing' };
				toast.success(m.friend_request_sent_2());
			} else {
				toast.error(translateText(friendErrorMessage(d, 'Failed to send request')));
			}
		} catch {
			toast.error(m.network_error());
		} finally {
			friendLoading = false;
		}
	}

	async function removeFriend() {
		if (!$USER_DATA || friendLoading) return;
		if (!confirm(m.remove_this_friend())) return;
		friendLoading = true;
		try {
			const res = await fetch('/api/friends', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ targetUserId: profileData.profile.id, action: 'remove' })
			});
			if (res.ok) {
				friendStatus = null;
				toast.success(m.friend_removed());
			} else {
				const d = await res.json();
				toast.error(translateText(friendErrorMessage(d, 'Failed to remove friend')));
			}
		} catch {
			toast.error(m.network_error());
		} finally {
			friendLoading = false;
		}
	}

	async function cancelRequest() {
		if (!$USER_DATA || friendLoading) return;
		friendLoading = true;
		try {
			const res = await fetch('/api/friends', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ targetUserId: profileData.profile.id, action: 'remove' })
			});
			if (res.ok) {
				friendStatus = null;
				toast.success(m.request_cancelled());
			} else {
				const d = await res.json();
				toast.error(translateText(friendErrorMessage(d, 'Failed to cancel request')));
			}
		} catch {
			toast.error(m.network_error());
		} finally {
			friendLoading = false;
		}
	}

	let followData = $state(profileData?.follow ?? null);
	let followLoading = $state(false);
	let isFollowing = $derived(followData?.isFollowing ?? false);
	let followerCount = $derived(followData?.followersCount ?? 0);
	let followingCount = $derived(followData?.followingCount ?? 0);
	let followDialogRelation = $state<'followers' | 'following' | null>(null);
	let followDialogUsers = $state<any[]>([]);
	let followDialogLoading = $state(false);
	let followDialogPage = $state(1);
	let followDialogTotal = $state(0);

	async function toggleFollow() {
		if (!$USER_DATA || followLoading) return;
		followLoading = true;
		try {
			const res = await fetch(`/api/user/${username}/follow`, {
				method: followData?.isFollowing ? 'DELETE' : 'POST'
			});
			if (res.ok) {
				const d = await res.json();
				followData = d.follow;
				haptic.trigger(followData.isFollowing ? 'light' : 'medium');
				toast.success(translateText(followData.isFollowing ? m.you_followed_this_user() : m.unfollowed()));
			} else {
				const d = await res.json();
				toast.error(translateText(d.message || m.failed_to_update_follow_status()));
			}
		} catch {
			toast.error(m.failed_to_update_follow_status());
		} finally {
			followLoading = false;
		}
	}

	async function openFollowDialog(relation: 'followers' | 'following') {
		followDialogRelation = relation;
		followDialogUsers = [];
		followDialogPage = 1;
		followDialogTotal = 0;
		await loadFollowPage(relation, 1);
	}

	async function loadFollowPage(relation: 'followers' | 'following', p: number) {
		followDialogLoading = true;
		try {
			const res = await fetch(
				`/api/user/${username}/follow?relation=${relation}&page=${p}&perPage=8`
			);
			if (res.ok) {
				const d = await res.json();
				followDialogUsers = p === 1 ? d.items : [...followDialogUsers, ...d.items];
				followDialogPage = d.page;
				followDialogTotal = d.totalCount;
			}
		} catch {
			toast.error(m.failed_to_load_list());
		} finally {
			followDialogLoading = false;
		}
	}

	async function startDM() {
		if (!$USER_DATA) return;
		try {
			const res = await fetch('/api/chat/channels', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ targetUserId: profileData.profile.id })
			});
			if (res.ok) {
				const d = await res.json();
				goto(`/chat?channel=${d.channel.id}`);
			} else {
				const d = await res.json();
				toast.error(translateText(d.message || m.cannot_start_chat()));
			}
		} catch {
			toast.error(m.network_error());
		}
	}

	onMount(async () => {
		previousUsername = username;
		fetchAchievements();
		fetchUserGroups();
		loadRelationship();
		checkFriendStatus();
		if (isOwnProfile) await fetchTransactions();
	});

	$effect(() => {
		if (username && previousUsername && username !== previousUsername) {
			userAchievements = [];
			userGroups = [];
			fetchAchievements();
			fetchUserGroups();
			loadRelationship();
			checkFriendStatus();
			previousUsername = username;
		}
	});

	$effect(() => {
		if (profileData?.profile?.id) checkFriendStatus();
	});

	$effect(() => {
		if (isOwnProfile && profileData) fetchTransactions();
	});

	async function fetchProfileData() {
		try {
			const response = await fetch(`/api/user/${username}`);
			if (response.ok) {
				profileData = await response.json();
				recentTransactions = profileData?.recentTransactions || [];
				followData = profileData?.follow ?? followData;
			} else {
				toast.error(m.failed_to_load_profile_data());
			}
		} catch (e) {
			toast.error(m.failed_to_load_profile_data());
		} finally {
			loading = false;
		}
	}

	async function fetchTransactions() {
		if (!isOwnProfile) return;
		try {
			const response = await fetch('/api/transactions?limit=10');
			if (response.ok) {
				const d = await response.json();
				recentTransactions = d.transactions || [];
			}
		} catch (e) {}
	}

	async function fetchAchievements() {
		try {
			const res = await fetch(`/api/user/${username}/achievements`);
			if (res.ok) {
				const d = await res.json();
				userAchievements = d.achievements || [];
			}
		} catch {}
	}

	let memberSince = $derived(
		profileData?.profile
			? new Date(profileData.profile.createdAt).toLocaleDateString(currentLocale(), {
					year: 'numeric',
					month: 'long'
				})
			: ''
	);
	let holdings = $derived<any[]>(profileData?.holdings ?? []);
	let holdingsColumns = $derived([
		{
			key: 'coin',
			label: m.coin(),
			class: 'copy-2',
			render: (value: any, row: any) => ({
				component: 'coin',
				icon: row.icon,
				symbol: row.symbol,
				name: `*${row.symbol}`
			})
		},
		{
			key: 'quantity',
			label: m.quantity(),
			class: 'badge',
			sortable: true,
			render: (value: any) => formatQuantity(value)
		},
		{
			key: 'currentPrice',
			label: m.price(),
			class: 'user-username-cell',
			render: (value: any) => `$${formatPrice(value)}`
		},
		{
			key: 'change24h',
			label: '24h Change',
			class: 'user-username-cell-2',
			sortable: true,
			render: (value: any) => ({
				component: 'badge',
				variant: value >= 0 ? 'success' : 'destructive',
				text: `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
			})
		},
		{
			key: 'value',
			label: m.value(),
			class: 'copy-10',
			sortable: true,
			defaultSort: true,
			render: (value: any) => formatValue(value)
		},
		{
			key: 'share',
			label: m.portfolio_2(),
			class: 'user-username-cell-3',
			render: (value: any, row: any) => ({
				component: 'badge',
				variant: 'outline',
				text:
					profileData?.stats?.totalPortfolioValue > 0
						? `${((row.value / profileData.stats.totalPortfolioValue) * 100).toFixed(1)}%`
						: '-'
			})
		}
	]);

	let hasCreatedCoins = $derived(
		profileData?.createdCoins?.length ? profileData.createdCoins.length > 0 : false
	);
	let totalTradingVolume = $derived(
		profileData?.stats
			? Number(profileData.stats.totalBuyVolume) + Number(profileData.stats.totalSellVolume)
			: 0
	);
	let buyPercentage = $derived(
		profileData?.stats && totalTradingVolume > 0
			? (Number(profileData.stats.totalBuyVolume) / totalTradingVolume) * 100
			: 0
	);
	let sellPercentage = $derived(
		profileData?.stats && totalTradingVolume > 0
			? (Number(profileData.stats.totalSellVolume) / totalTradingVolume) * 100
			: 0
	);
	let totalPortfolioValue = $derived(
		profileData?.stats?.totalPortfolioValue ? Number(profileData.stats.totalPortfolioValue) : 0
	);
	let baseCurrencyBalance = $derived(
		profileData?.stats?.baseCurrencyBalance ? Number(profileData.stats.baseCurrencyBalance) : 0
	);
	let holdingsValue = $derived(
		profileData?.stats?.holdingsValue ? Number(profileData.stats.holdingsValue) : 0
	);
	let totalBuyVolume = $derived(
		profileData?.stats?.totalBuyVolume ? Number(profileData.stats.totalBuyVolume) : 0
	);
	let totalSellVolume = $derived(
		profileData?.stats?.totalSellVolume ? Number(profileData.stats.totalSellVolume) : 0
	);
	let buyVolume24h = $derived(
		profileData?.stats?.buyVolume24h ? Number(profileData.stats.buyVolume24h) : 0
	);
	let sellVolume24h = $derived(
		profileData?.stats?.sellVolume24h ? Number(profileData.stats.sellVolume24h) : 0
	);
	let totalTradingVolumeAllTime = $derived(totalBuyVolume + totalSellVolume);
	let totalTradingVolume24h = $derived(buyVolume24h + sellVolume24h);
	let arcadeWins = $derived(
		profileData?.profile?.arcadeWins ? Number(profileData.profile.arcadeWins) : 0
	);
	let arcadeLosses = $derived(
		profileData?.profile?.arcadeLosses ? Number(profileData.profile.arcadeLosses) : 0
	);
	let totalPlayed = $derived(arcadeWins + arcadeLosses);
	let netProfit = $derived(arcadeWins - arcadeLosses);
	let winRate = $derived(totalPlayed > 0 ? ((arcadeWins / totalPlayed) * 100).toFixed(1) : '0.0');

	const ROLE_VARIANT: Record<string, string> = {
		owner: 'default',
		admin: 'secondary',
		member: 'outline'
	};

	const createdCoinsColumns = [
		{
			key: 'coin',
			label: m.coin(),
			class: 'copy-2',
			render: (v: any, row: any) => ({
				component: 'coin',
				icon: row.icon,
				symbol: row.symbol,
				name: row.name
			})
		},
		{
			key: 'currentPrice',
			label: m.price(),
			class: 'badge',
			render: (v: any) => `$${formatPrice(parseFloat(v))}`
		},
		{
			key: 'marketCap',
			label: m.market_cap(),
			class: 'user-username-cell',
			render: (v: any) => formatValue(parseFloat(v))
		},
		{
			key: 'change24h',
			label: '24h Change',
			class: 'user-username-cell-2',
			render: (v: any) => ({
				component: 'badge',
				variant: parseFloat(v) >= 0 ? 'success' : 'destructive',
				text: `${parseFloat(v) >= 0 ? '+' : ''}${parseFloat(v).toFixed(2)}%`
			})
		},
		{
			key: 'createdAt',
			label: m.created_2(),
			class: 'user-username-cell-4',
			render: (v: any) => formatDate(v)
		}
	];

	const transactionsColumns = [
		{
			key: 'type',
			label: m.type(),
			class: 'user-username-cell-5',
			render: (v: any, row: any) => {
				if (v === 'TRANSFER_IN' || v === 'TRANSFER_OUT')
					return {
						component: 'badge',
						variant: 'default',
						text: v === 'TRANSFER_IN' ? m.received() : m.sent_2(),
						class: 'copy-3'
					};
				if (row.isTransfer)
					return {
						component: 'badge',
						variant: 'default',
						text: row.isIncoming ? m.received() : m.sent_2(),
						class: 'copy-3'
					};
				return {
					component: 'badge',
					variant: v === 'BUY' ? 'success' : v === 'BURN' ? 'fire' : 'destructive',
					text: v === 'BUY' ? m.buy_2() : v === 'BURN' ? m.burn() : m.sell_2(),
					class: 'copy-3'
				};
			}
		},
		{
			key: 'coin',
			label: m.coin(),
			class: 'user-username-cell-6',
			render: (v: any, row: any) => {
				if (row.isTransfer) {
					if (row.isCoinTransfer && row.coin)
						return {
							component: 'coin',
							icon: row.coin.icon,
							symbol: row.coin.symbol,
							name: `*${row.coin.symbol}`,
							size: 4
						};
					return { component: 'text', text: '-' };
				}
				if (row.type === 'TRANSFER_IN' || row.type === 'TRANSFER_OUT') {
					if (row.coinSymbol && Number(row.quantity) > 0)
						return {
							component: 'coin',
							icon: row.coinIcon,
							symbol: row.coinSymbol,
							name: `*${row.coinSymbol}`,
							size: 4
						};
					return { component: 'text', text: '-' };
				}
				return {
					component: 'coin',
					icon: row.coinIcon || row.coin?.icon,
					symbol: row.coinSymbol || row.coin?.symbol,
					name: `*${row.coinSymbol || row.coin?.symbol}`,
					size: 4
				};
			}
		},
		{
			key: 'sender',
			label: m.sender(),
			class: 'user-username-cell-7',
			render: (v: any, row: any) => {
				if (row.isTransfer)
					return {
						component: 'text',
						text: row.sender || m.unknown(),
						class: row.sender && row.sender !== 'Unknown' ? 'copy-2' : 'tone-muted'
					};
				if (row.type === 'TRANSFER_IN' || row.type === 'TRANSFER_OUT')
					return {
						component: 'text',
						text: row.senderUsername || m.unknown(),
						class: row.senderUsername ? 'copy-2' : 'tone-muted'
					};
				return { component: 'text', text: '-', class: 'tone-muted' };
			}
		},
		{
			key: 'recipient',
			label: m.receiver(),
			class: 'user-username-cell-7',
			render: (v: any, row: any) => {
				if (row.isTransfer)
					return {
						component: 'text',
						text: row.recipient || m.unknown(),
						class:
							row.recipient && row.recipient !== 'Unknown' ? 'copy-2' : 'tone-muted'
					};
				if (row.type === 'TRANSFER_IN' || row.type === 'TRANSFER_OUT')
					return {
						component: 'text',
						text: row.recipientUsername || m.unknown(),
						class: row.recipientUsername ? 'copy-2' : 'tone-muted'
					};
				return { component: 'text', text: '-', class: 'tone-muted' };
			}
		},
		{
			key: 'quantity',
			label: m.quantity(),
			class: 'user-username-cell-8',
			render: (v: any, row: any) => {
				if (
					(row.isTransfer && v === 0) ||
					((row.type === 'TRANSFER_IN' || row.type === 'TRANSFER_OUT') && v === 0)
				)
					return '-';
				return formatQuantity(parseFloat(v));
			}
		},
		{
			key: 'totalBaseCurrencyAmount',
			label: m.amount_2(),
			class: 'user-username-cell-9',
			render: (v: any, row: any) =>
				row.currencyType === 'gems' ? m.v_gems({ v }) : formatValue(parseFloat(v))
		},
		{
			key: 'timestamp',
			label: m.date(),
			class: 'user-username-cell-10',
			render: (v: any) => formatDate(v)
		},
		{
			key: 'note',
			label: m.note(),
			class: 'user-username-cell-11',
			render: (v: any, row: any) => {
				const isTransfer =
					row.isTransfer || row.type === 'TRANSFER_IN' || row.type === 'TRANSFER_OUT';
				const note = transactionNote(row);
				if (!isTransfer || !note)
					return { component: 'text', text: '-', class: 'tone-muted' };
				return { component: 'text', text: note, class: 'user-username-cell-12' };
			}
		}
	];

	let statGroups = $derived(
		profileData
			? [
					{
						title: m.portfolio(),
						total: formatValue(totalPortfolioValue),
						rows: [
							{ label: m.cash_3(), value: formatValue(baseCurrencyBalance) },
							{ label: m.in_holdingscount_coins({ holdingsCount: profileData.stats.holdingsCount }), value: formatValue(holdingsValue) },
							{ label: m.buys(), value: `${buyPercentage.toFixed(1)}%` },
							{ label: m.sells(), value: `${sellPercentage.toFixed(1)}%` }
						]
					},
					{
						title: m.trading_volume(),
						total: formatValue(totalTradingVolumeAllTime),
						rows: [
							{ label: m.bought_24h_buyvolume24h({ buyVolume24h: formatValue(buyVolume24h) }), value: formatValue(totalBuyVolume) },
							{ label: m.sold_24h_sellvolume24h({ sellVolume24h: formatValue(sellVolume24h) }), value: formatValue(totalSellVolume) },
							{ label: m.trades(), value: profileData.stats.totalTransactions.toLocaleString() },
							{
								label: m.last_24h_transactions24h_trades({ transactions24h: profileData.stats.transactions24h || 0 }),
								value: formatValue(totalTradingVolume24h)
							}
						]
					},
					{
						title: m.arcade_result(),
						total: `${netProfit < 0 ? '-' : ''}${formatValue(Math.abs(netProfit))}`,
						rows: [
							{ label: m.won(), value: formatValue(arcadeWins), tone: 'tone-up' },
							{ label: m.lost_2(), value: formatValue(arcadeLosses), tone: 'tone-down' },
							{ label: m.win_rate(), value: `${winRate}%` }
						]
					}
				]
			: []
	);
</script>

<SEO
	title={profileData?.profile?.name
		? m.name_username_catplay({ name: profileData.profile.name, username: profileData.profile.username })
		: m.username_catplay({ username })}
	description={profileData?.profile?.bio
		? `${profileData.profile.bio} - View ${profileData.profile.name}'s simulated trading activity and virtual portfolio in the Catplay cryptocurrency simulation game.`
		: `View @${username}'s profile and simulated trading activity in Catplay - cryptocurrency trading simulation game platform.`}
	type="profile"
	image={profileData?.profile?.image
		? getPublicUrl(profileData.profile.image)
		: '/apple-touch-icon.png'}
	imageAlt={profileData?.profile?.name
		? `${profileData.profile.name}'s profile picture`
		: `@${username}'s profile`}
	keywords="crypto trader profile game, virtual trading portfolio, cryptocurrency simulation game, user portfolio simulator"
	twitterCard="summary"
/>

{#if $USER_DATA && !isOwnProfile}
	<SendMoneyModal
		bind:open={sendMoneyOpen}
		prefilledUsername={username}
		onSuccess={() => void fetchPortfolioSummary()}
	/>
{/if}

<div class="page">
	{#if loading}
		<ProfileSkeleton />
	{:else if !profileData}
		<div class="center">
			<div class="part-2">
				<div class="note-4">{m.failed_to_load_profile()}</div>
				<Button onclick={fetchProfileData}>{m.try_again()}</Button>
			</div>
		</div>
	{:else}
		<Card.Root class="card-2">
			<Card.Content>
				<div class="column-3">
					<div class="dialog-header">
						<Avatar.Root class="user-username-avatar">
							<Avatar.Image
								src={getPublicUrl(profileData.profile.image)}
								alt={profileData.profile.name}
							/>
							<Avatar.Fallback class="user-username-avatar-fallback"
								>{profileData.profile.name.charAt(0).toUpperCase()}</Avatar.Fallback
							>
						</Avatar.Root>
					</div>
					<div class="sized">
						<div class="spaced">
							<div class="inline-box-9">
								<h1 class="title-3">
									<UserName
										name={profileData.profile.name}
										nameColor={profileData.profile.nameColor}
										username={profileData.profile.username}
										truncate={false}
									/>
								</h1>
								<ProfileBadges user={profileData.profile} />
							</div>
							<p class="note-8">@{profileData.profile.username}</p>
						</div>
						{#if profileData.profile.bio}
							<p class="note-9">
								{profileData.profile.bio}
							</p>
						{/if}
						<div class="inline-box-10">
							<HugeiconsIcon icon={ClockIcon} class="icon-16" />
							<span
								><b
									>{usersTimezone.getHours().toString().padStart(2, '0')}:{usersTimezone
										.getMinutes()
										.toString()
										.padStart(2, '0')}h</b
								>
								{m.utc_timezone({ timezone: formatTimezone(profileData?.profile?.timezone ?? 0) })}</span
							>
						</div>
						<div class="inline-box-11">
							<HugeiconsIcon icon={Calendar01Icon} class="user-username-icon-16" />
							<span class="copy-11">{m.joined_membersince({ memberSince })}</span>
						</div>
						{#if profileData.profile.country || (profileData.profile.gender && profileData.profile.gender !== 'prefer_not_to_say')}
							<div class="inline-box-12">
								{#if profileData.profile.country}
									{@const c = getCountry(profileData.profile.country)}
									{#if c}
										<span class="inline-box-13" title={c.name}>
											<span class="copy-12">{c.flag}</span>
											<span>{c.name}</span>
										</span>
									{/if}
								{/if}
								{#if profileData.profile.gender && profileData.profile.gender !== 'prefer_not_to_say'}
									{@const g = profileData.profile.gender}
									{@const genderLabel = g === 'female' ? 'Female' : g === 'male' ? 'Male' : g}
									{@const genderIcon = g === 'female' ? '♀' : g === 'male' ? '♂' : '✦'}
									<span class="inline-box-13" title={genderLabel}>
										<span class="center-3">{genderIcon}</span>
										<span>{genderLabel}</span>
									</span>
								{/if}
							</div>
						{/if}
						{#if followData}
							<div class="inline-box-14">
								<button
									class="button-3"
									onclick={() => openFollowDialog('followers')}
									disabled={!isOwnProfile && !$USER_DATA}
								>
									<b class="tone-ink">{followData.followersCount.toLocaleString()}</b>
									{m.followers()}
								</button>
								<button
									class="button-3"
									onclick={() => openFollowDialog('following')}
									disabled={!isOwnProfile && !$USER_DATA}
								>
									<b class="tone-ink">{followData.followingCount.toLocaleString()}</b>
									{m.following()}
								</button>
							</div>
						{/if}
					</div>
					<div class="inline-box-15">
						{#if $USER_DATA && !isOwnProfile}
							<Button
								variant={followData?.isFollowing ? 'outline' : 'default'}
								size="sm"
								class="user-username-button"
								onclick={toggleFollow}
								disabled={followLoading || !followData}
							>
								<HugeiconsIcon
									icon={followData?.isFollowing ? UserCheck01Icon : UserAdd01Icon}
									class=""
								/>
								{followData?.isFollowing ? m.following() : (followLoading ? '…' : m.follow())}
							</Button>
							{#if friendStatus?.status === 'accepted'}
								<Tooltip.Provider>
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button {...props} data-slot="button" aria-label={m.message()}
												variant="ghost"
												size="icon"
												onclick={startDM}
												disabled={!$USER_DATA}
												class="user-username-button-2"
											>
												<HugeiconsIcon icon={Message01Icon} class="" />
											</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>{m.message()}</Tooltip.Content>
									</Tooltip.Root>
								</Tooltip.Provider>
								<Button
									size="xs"
									variant="destructive"
									onclick={removeFriend}
									disabled={friendLoading}
								>
									<HugeiconsIcon icon={UserRemove01Icon} class="" />
									{m.remove()}
								</Button>
							{:else if friendStatus?.status === 'pending' && friendStatus.direction === 'incoming'}
								<Button
									size="xs"
									onclick={() => {
										const doAccept = async () => {
											try {
												const res = await fetch('/api/friends', {
													method: 'POST',
													headers: { 'Content-Type': 'application/json' },
													body: JSON.stringify({
														targetUserId: profileData.profile.id,
														action: 'accept'
													})
												});
												if (res.ok) {
													friendStatus = { status: 'accepted' };
													toast.success(m.friend_request_accepted());
												} else {
													const d = await res.json();
													toast.error(translateText(friendErrorMessage(d, 'Failed to accept')));
												}
											} catch {
												toast.error(m.network_error());
											}
										};
										doAccept();
									}}
								>
									<HugeiconsIcon icon={UserCheck01Icon} class="" />
									{m.accept()}
								</Button>
								<Button
									size="xs"
									variant="outline"
									onclick={() => {
										const doDecline = async () => {
											try {
												const res = await fetch('/api/friends', {
													method: 'POST',
													headers: { 'Content-Type': 'application/json' },
													body: JSON.stringify({
														targetUserId: profileData.profile.id,
														action: 'decline'
													})
												});
												if (res.ok) {
													friendStatus = null;
													toast.success(m.request_declined());
												} else {
													const d = await res.json().catch(() => null);
													toast.error(translateText(friendErrorMessage(d, 'Failed to decline')));
												}
											} catch {
												toast.error(m.network_error());
											}
										};
										doDecline();
									}}
									class="tone-muted"
								>
									<HugeiconsIcon icon={UserRemove01Icon} class="" />
									{m.decline()}
								</Button>
							{:else if friendStatus?.status === 'pending'}
								<Button size="xs" variant="outline" onclick={cancelRequest} disabled={friendLoading}>
									<HugeiconsIcon icon={UserCheck01Icon} class="" />
									{m.request_pending()}
								</Button>
							{:else}
								<Button size="xs" onclick={sendFriendRequest} disabled={friendLoading}>
									<HugeiconsIcon icon={UserAdd01Icon} class="" />
									{m.add_friend()}
								</Button>
							{/if}
						{/if}
					</div>
				</div>
			</Card.Content>
		</Card.Root>

		<div class="grid-box-5">
			{#each statGroups as group (group.title)}
				<section class="panel">
					<h2 class="title">{group.title}</h2>
					<p class="figure-4">{group.total}</p>
					<dl>
						{#each group.rows as row (row.label)}
							<div class="bar-7">
								<dt class="tone-muted">{row.label}</dt>
								<dd class="copy-7 {'tone' in row ? row.tone : ''}">{row.value}</dd>
							</div>
						{/each}
					</dl>
				</section>
			{/each}
		</div>

		{#if userAchievements.length > 0}
			<Card.Root class="card-2">
				<Card.Header>
					<div class="bar">
						<Card.Title>
							{m.achievements_count_count2({ count: userAchievements.filter((a) => a.unlocked) .length, count2: userAchievements.length })}
						</Card.Title>
						<Button variant="outline" size="sm" onclick={() => goto('/achievements')}
							>{m.view_all()}</Button
						>
					</div>
				</Card.Header>
				<Card.Content>
					<div class="inline-box-7">
						{#each userAchievements as achievement}
							<Tooltip.Root>
								<Tooltip.Trigger>
									<img
										src="/achievements/{achievement.icon}"
										alt={achievement.name}
										class="user-username-image {achievement.unlocked
											? 'user-username-state'
											: 'user-username-dimmed'}"
									/>
								</Tooltip.Trigger>
								<Tooltip.Content
									class="user-username-tooltip-content"
									arrowClasses="user-username-tooltip-content-2"
								>
									<p class="copy-5">{achievement.name}</p>
									<p class="fine-print">{translateText(achievement.description)}</p>
									{#if !achievement.unlocked}<p class="copy-13">{m.locked()}</p>{/if}
								</Tooltip.Content>
							</Tooltip.Root>
						{/each}
					</div>
				</Card.Content>
			</Card.Root>
		{/if}

		{#if groupsLoading || userGroups.length > 0}
			<Card.Root class="card-2">
				<Card.Header>
					<div class="bar">
						<Card.Title>
							{m.groups()}
							{#if !groupsLoading}
								<span class="note-10">({userGroups.length})</span>
							{/if}
						</Card.Title>
						<Button variant="outline" size="sm" onclick={() => goto('/groups')}
							>{m.browse_groups()}</Button
						>
					</div>
				</Card.Header>
				<Card.Content>
					{#if groupsLoading}
						<div class="grid-box-6">
							{#each Array(3) as _}
								<div class="placeholder-2"></div>
							{/each}
						</div>
					{:else}
						<div class="grid-box-6">
							{#each userGroups as g}
								<button
									onclick={() => goto(`/groups/${g.id}`)}
									class="button-4"
								>
									<div class="sized">
										<div class="inline-box">
											<span class="ellipsis">{g.name}</span>
											<HugeiconsIcon
												icon={g.isPublic ? Globe02Icon : Locker01Icon}
												class="user-username-icon-12"
											/>
										</div>
										<p class="fine-print">{m.membercount_members({ memberCount: g.memberCount })}</p>
									</div>
									<Badge
										variant={(ROLE_VARIANT[g.role] as any) || 'outline'}
										class="user-username-badge"
									>
										{g.role}
									</Badge>
								</button>
							{/each}
						</div>
					{/if}
				</Card.Content>
			</Card.Root>
		{/if}

		{#if holdings.length > 0}
			<Card.Root class="group user-username-card">
				<Card.Header>
					<Card.Title>{m.holdings_holdingscount({ holdingsCount: profileData.stats.holdingsCount })}</Card.Title>
					<Card.Description>
						{profileData.stats.holdingsCount > holdings.length
							? m.the_count_largest_positions_held_by({ count: holdings.length, name: profileData.profile.name })
							: m.coins_held_by_name({ name: profileData.profile.name })}
					</Card.Description>
				</Card.Header>
				<Card.Content>
					<DataTable
						columns={holdingsColumns}
						mobileColumnOrder={['coin', 'value', 'change24h']}
						data={holdings}
						onRowClick={(holding) => goto(`/coin/${holding.symbol}`)}
					/>
				</Card.Content>
			</Card.Root>
		{/if}

		{#if hasCreatedCoins}
			<Card.Root class="group user-username-card">
				<Card.Header>
					<Card.Title>{m.created_coins_count({ count: profileData.createdCoins.length })}</Card.Title>
					<Card.Description>{m.coins_launched_by_name({ name: profileData.profile.name })}</Card.Description>
				</Card.Header>
				<Card.Content>
					<DataTable
						columns={createdCoinsColumns}
						mobileColumnOrder={['coin', 'currentPrice', 'change24h']}
						data={profileData.createdCoins}
						onRowClick={(coin) => goto(`/coin/${coin.symbol}`)}
					/>
				</Card.Content>
			</Card.Root>
		{/if}

		<Card.Root class="group user-username-card-2">
			<Card.Header>
				<Card.Title>{m.recent_trading_activity()}</Card.Title>
				<Card.Description>{m.latest_transactions_by_name({ name: profileData.profile.name })}</Card.Description>
			</Card.Header>
			<Card.Content>
				<DataTable
					columns={transactionsColumns}
					mobileColumnOrder={['type', 'coin', 'totalBaseCurrencyAmount']}
					data={recentTransactions}
					emptyIcon={Invoice03Icon}
					emptyTitle={m.no_recent_activity()}
					emptyDescription={m.this_user_hasnt_made_any_trades()}
				/>
			</Card.Content>
		</Card.Root>
	{/if}
</div>

<Dialog.Root open={followDialogRelation !== null} onOpenChange={(o) => { if (!o) followDialogRelation = null; }}>
	<Dialog.Content class="dialog-content">
		<Dialog.Header>
			<Dialog.Title>
				{followDialogRelation === 'followers' ? m.followers() : m.following()} ({followDialogTotal})
			</Dialog.Title>
		</Dialog.Header>
		<div class="user-username-stack">
			{#if followDialogLoading && followDialogUsers.length === 0}
				<p class="note-11">{m.loading_2()}</p>
			{:else if followDialogUsers.length === 0}
				<p class="note-11">{m.no_users_yet()}</p>
			{:else}
				{#each followDialogUsers as u (u.id)}
					<button
						class="button-5"
						onclick={() => {
							followDialogRelation = null;
							goto(`/user/${u.username}`);
						}}
					>
						<Avatar.Root class="user-username-avatar-2">
							<Avatar.Image src={getPublicUrl(u.image)} alt={u.name} />
							<Avatar.Fallback>{u.name.charAt(0).toUpperCase()}</Avatar.Fallback>
						</Avatar.Root>
						<div class="sized">
							<p class="ellipsis-4">{u.name}</p>
							<p class="fine-print-2">@{u.username}</p>
						</div>
					</button>
				{/each}
				{#if followDialogUsers.length < followDialogTotal}
					<div class="inline-box-16">
						<Button
							size="sm"
							variant="outline"
							onclick={() => loadFollowPage(followDialogRelation!, followDialogPage + 1)}
							disabled={followDialogLoading}
						>
							{followDialogLoading ? m.loading_2() : m.load_more()}
						</Button>
					</div>
				{/if}
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>

<style>
	.column-3 {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	@media (width >= 40rem) {
		.column-3 {
			flex-direction: row;
			align-items: flex-start;
		}
	}

	:global(.user-username-avatar) {
		width: 5rem;
		height: 5rem;
	}

	@media (width >= 40rem) {
		:global(.user-username-avatar) {
			width: 6rem;
			height: 6rem;
		}
	}

	:global(.user-username-avatar-fallback) {
		font-size: 1.25rem;
		line-height: 1.4;
	}

	.inline-box-9 {
		margin-bottom: 0.25rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.title-3 {
		min-width: 0;
		overflow-wrap: break-word;
	}

	.note-8 {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 1.125rem;
		line-height: 1.5556;
		color: var(--muted-foreground);
	}

	.note-9 {
		margin-bottom: 0.75rem;
		max-width: 42rem;
		line-height: 1.625;
		overflow-wrap: break-word;
		color: var(--muted-foreground);
	}

	.inline-box-10 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.inline-box-11 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: 0.5rem;
		row-gap: 0.25rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(.user-username-icon-16) {
		height: 1rem;
		width: 1rem;
		flex-shrink: 0;
	}

	.copy-11 {
		white-space: nowrap;
	}

	.inline-box-12 {
		margin-top: 0.5rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: 0.75rem;
		row-gap: 0.25rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.inline-box-13 {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
	}

	.copy-12 {
		font-size: 1rem;
		line-height: 1;
	}

	.center-3 {
		display: inline-flex;
		height: 1rem;
		width: 1rem;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background-color: var(--muted);
		font-size: 11px;
		line-height: 1;
		color: color-mix(in oklab, var(--foreground) 80%, transparent);
	}

	.inline-box-14 {
		margin-top: 0.75rem;
		display: flex;
		align-items: center;
		gap: 1rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.button-3 {
		cursor: pointer;
		color: var(--muted-foreground);
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.button-3:hover {
			color: var(--foreground);
		}
	}

	.tone-ink {
		color: var(--foreground);
	}

	.inline-box-15 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		align-self: flex-start;
	}

	@media (width >= 40rem) {
		.inline-box-15 {
			margin-left: auto;
		}
	}

	:global(.user-username-button) {
		height: 2rem;
	}

	:global(.user-username-button-2) {
		height: 2rem;
		width: 2rem;
		color: var(--muted-foreground);
	}

	@media (hover: hover) {
		:global(.user-username-button-2:hover) {
			color: var(--primary);
		}
	}

	.grid-box-5 {
		margin-bottom: 1.5rem;
		display: grid;
		gap: 1.5rem;
	}

	@media (width >= 48rem) {
		.grid-box-5 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.figure-4 {
		margin-bottom: 0.5rem;
		font-size: 1.5rem;
		line-height: 1.3333;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	.bar-7 {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
		border-top-style: solid;
		border-top-width: 1px;
		padding-block: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(.user-username-image) {
		height: 2rem;
		width: 2rem;
		cursor: pointer;
		transition-property: all;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	:global(.user-username-tooltip-content) {
		background-color: var(--secondary);
		color: var(--secondary-foreground);
		box-shadow: 0 0 0 1px var(--border);
	}

	:global(.user-username-tooltip-content-2) {
		background-color: var(--secondary);
	}

	.copy-13 {
		margin-top: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--warning);
	}

	.note-10 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 400;
		color: var(--muted-foreground);
	}

	.grid-box-6 {
		display: grid;
		gap: 0.5rem;
	}

	@media (width >= 40rem) {
		.grid-box-6 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (width >= 64rem) {
		.grid-box-6 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.placeholder-2 {
		height: 4rem;
		animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		border-radius: var(--radius);
		background-color: var(--muted);
	}

	.button-4 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding: 0.75rem;
		text-align: left;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.button-4:hover {
			background-color: color-mix(in oklab, var(--muted) 60%, transparent);
		}
	}

	:global(.user-username-icon-12) {
		height: 0.75rem;
		width: 0.75rem;
		flex-shrink: 0;
		color: var(--muted-foreground);
	}

	:global(.user-username-badge) {
		margin-left: 0.5rem;
		flex-shrink: 0;
		font-size: 0.75rem;
		line-height: 1.3333;
		text-transform: capitalize;
	}

	:global(.user-username-card) {
		margin-bottom: 1.5rem;
		overflow: hidden;
	}

	:global(.user-username-card-2) {
		overflow: hidden;
	}

	:global(.user-username-stack) {
		max-height: 20rem;
		overflow-y: auto;
		padding-right: 0.25rem;
	}

	:global(:where(.user-username-stack > :not(:last-child))) {
		margin-bottom: 0.375rem;
	}

	.note-11 {
		padding-block: 2rem;
		text-align: center;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.button-5 {
		display: flex;
		width: 100%;
		align-items: center;
		gap: 0.75rem;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding-inline: 0.75rem;
		padding-block: 0.625rem;
		text-align: left;
		transition-property: all;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.button-5:hover {
			background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		}
	}

	:global(.user-username-avatar-2) {
		width: 2.25rem;
		height: 2.25rem;
	}

	.inline-box-16 {
		display: flex;
		justify-content: center;
		padding-top: 0.25rem;
	}

	:global(.user-username-cell) {
		display: none;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 40rem) {
		:global(.user-username-cell) {
			display: table-cell;
		}
	}

	:global(.user-username-cell-2) {
		display: none;
	}

	@media (width >= 48rem) {
		:global(.user-username-cell-2) {
			display: table-cell;
		}
	}

	:global(.user-username-cell-3) {
		display: none;
	}

	@media (width >= 64rem) {
		:global(.user-username-cell-3) {
			display: table-cell;
		}
	}

	:global(.user-username-cell-4) {
		display: none;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	@media (width >= 64rem) {
		:global(.user-username-cell-4) {
			display: table-cell;
		}
	}

	:global(.user-username-cell-5) {
		width: 12%;
		min-width: 60px;
	}

	@media (width >= 48rem) {
		:global(.user-username-cell-5) {
			width: 8%;
		}
	}

	:global(.user-username-cell-6) {
		width: 20%;
		min-width: 100px;
	}

	@media (width >= 48rem) {
		:global(.user-username-cell-6) {
			width: 12%;
		}
	}

	:global(.user-username-cell-7) {
		width: 12%;
		min-width: 70px;
	}

	@media (width >= 48rem) {
		:global(.user-username-cell-7) {
			width: 10%;
		}
	}

	:global(.user-username-cell-8) {
		width: 12%;
		min-width: 70px;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 48rem) {
		:global(.user-username-cell-8) {
			width: 10%;
		}
	}

	:global(.user-username-cell-9) {
		width: 12%;
		min-width: 70px;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 48rem) {
		:global(.user-username-cell-9) {
			width: 10%;
		}
	}

	:global(.user-username-cell-10) {
		display: none;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	@media (width >= 48rem) {
		:global(.user-username-cell-10) {
			display: table-cell;
			width: 18%;
		}
	}

	:global(.user-username-cell-11) {
		display: none;
		width: 20%;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	@media (width >= 64rem) {
		:global(.user-username-cell-11) {
			display: table-cell;
		}
	}

	:global(.user-username-cell-12) {
		max-width: 180px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-style: italic;
	}

	@media (hover: hover) {
		:global(.user-username-state:hover) {
			scale: 110% 110%;
		}
	}

	:global(.user-username-dimmed) {
		filter: brightness(0.3) grayscale(100%);
	}
</style>
