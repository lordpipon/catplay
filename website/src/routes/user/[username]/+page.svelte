<script lang="ts">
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
		Wallet01Icon,
		TradeUpIcon,
		TradeDownIcon,
		Coins01Icon,
		Activity01Icon,
		PercentIcon,
		Invoice03Icon,
		Award05Icon,
		UnavailableIcon,
		ClockIcon,
		UserGroupIcon,
		Globe02Icon,
		Locker01Icon,
		Message01Icon,
		SentIcon,
		UserAdd01Icon,
		UserCheck01Icon,
		UserRemove01Icon,
		Link01Icon,
		Tick01Icon,
		Briefcase01Icon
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

	const cardMotion =
		'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300 transition-all duration-200 hover:shadow-sm';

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
			toast.success('Profile link copied');
			setTimeout(() => (linkCopied = false), 2000);
		} catch {
			toast.error('Could not copy the link');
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
				toast.success(isBlocked ? 'User blocked' : 'User unblocked');
			} else {
				const d = await res.json();
				toast.error(d.message || 'Failed to update block status');
			}
		} catch {
			toast.error('Failed to update block status');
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
				toast.success('Friend request sent');
			} else {
				toast.error(friendErrorMessage(d, 'Failed to send request'));
			}
		} catch {
			toast.error('Network error');
		} finally {
			friendLoading = false;
		}
	}

	async function removeFriend() {
		if (!$USER_DATA || friendLoading) return;
		if (!confirm('Remove this friend?')) return;
		friendLoading = true;
		try {
			const res = await fetch('/api/friends', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ targetUserId: profileData.profile.id, action: 'remove' })
			});
			if (res.ok) {
				friendStatus = null;
				toast.success('Friend removed');
			} else {
				const d = await res.json();
				toast.error(friendErrorMessage(d, 'Failed to remove friend'));
			}
		} catch {
			toast.error('Network error');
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
				toast.success('Request cancelled');
			} else {
				const d = await res.json();
				toast.error(friendErrorMessage(d, 'Failed to cancel request'));
			}
		} catch {
			toast.error('Network error');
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
				toast.success(followData.isFollowing ? 'You followed this user' : 'Unfollowed');
			} else {
				const d = await res.json();
				toast.error(d.message || 'Failed to update follow status');
			}
		} catch {
			toast.error('Failed to update follow status');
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
			toast.error('Failed to load list');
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
				toast.error(d.message || 'Cannot start chat');
			}
		} catch {
			toast.error('Network error');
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
				toast.error('Failed to load profile data');
			}
		} catch (e) {
			toast.error('Failed to load profile data');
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
			? new Date(profileData.profile.createdAt).toLocaleDateString('en-US', {
					year: 'numeric',
					month: 'long'
				})
			: ''
	);
	let holdings = $derived<any[]>(profileData?.holdings ?? []);
	let holdingsColumns = $derived([
		{
			key: 'coin',
			label: 'Coin',
			class: 'pl-6 font-medium',
			render: (value: any, row: any) => ({
				component: 'coin',
				icon: row.icon,
				symbol: row.symbol,
				name: `*${row.symbol}`
			})
		},
		{
			key: 'quantity',
			label: 'Quantity',
			class: 'font-mono',
			sortable: true,
			render: (value: any) => formatQuantity(value)
		},
		{
			key: 'currentPrice',
			label: 'Price',
			class: 'hidden font-mono sm:table-cell',
			render: (value: any) => `$${formatPrice(value)}`
		},
		{
			key: 'change24h',
			label: '24h Change',
			class: 'hidden md:table-cell',
			sortable: true,
			render: (value: any) => ({
				component: 'badge',
				variant: value >= 0 ? 'success' : 'destructive',
				text: `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
			})
		},
		{
			key: 'value',
			label: 'Value',
			class: 'font-mono font-medium',
			sortable: true,
			defaultSort: true,
			render: (value: any) => formatValue(value)
		},
		{
			key: 'share',
			label: 'Portfolio %',
			class: 'hidden lg:table-cell',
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
			label: 'Coin',
			class: 'pl-6 font-medium',
			render: (v: any, row: any) => ({
				component: 'coin',
				icon: row.icon,
				symbol: row.symbol,
				name: row.name
			})
		},
		{
			key: 'currentPrice',
			label: 'Price',
			class: 'font-mono',
			render: (v: any) => `$${formatPrice(parseFloat(v))}`
		},
		{
			key: 'marketCap',
			label: 'Market Cap',
			class: 'hidden font-mono sm:table-cell',
			render: (v: any) => formatValue(parseFloat(v))
		},
		{
			key: 'change24h',
			label: '24h Change',
			class: 'hidden md:table-cell',
			render: (v: any) => ({
				component: 'badge',
				variant: parseFloat(v) >= 0 ? 'success' : 'destructive',
				text: `${parseFloat(v) >= 0 ? '+' : ''}${parseFloat(v).toFixed(2)}%`
			})
		},
		{
			key: 'createdAt',
			label: 'Created',
			class: 'text-muted-foreground hidden text-sm lg:table-cell',
			render: (v: any) => formatDate(v)
		}
	];

	const transactionsColumns = [
		{
			key: 'type',
			label: 'Type',
			class: 'w-[12%] min-w-[60px] md:w-[8%] pl-6',
			render: (v: any, row: any) => {
				if (v === 'TRANSFER_IN' || v === 'TRANSFER_OUT')
					return {
						component: 'badge',
						variant: 'default',
						text: v === 'TRANSFER_IN' ? 'Received' : 'Sent',
						class: 'text-xs'
					};
				if (row.isTransfer)
					return {
						component: 'badge',
						variant: 'default',
						text: row.isIncoming ? 'Received' : 'Sent',
						class: 'text-xs'
					};
				return {
					component: 'badge',
					variant: v === 'BUY' ? 'success' : v === 'BURN' ? 'fire' : 'destructive',
					text: v === 'BUY' ? 'Buy' : v === 'BURN' ? 'Burn' : 'Sell',
					class: 'text-xs'
				};
			}
		},
		{
			key: 'coin',
			label: 'Coin',
			class: 'w-[20%] min-w-[100px] md:w-[12%]',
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
			label: 'Sender',
			class: 'w-[12%] min-w-[70px] md:w-[10%]',
			render: (v: any, row: any) => {
				if (row.isTransfer)
					return {
						component: 'text',
						text: row.sender || 'Unknown',
						class: row.sender && row.sender !== 'Unknown' ? 'font-medium' : 'text-muted-foreground'
					};
				if (row.type === 'TRANSFER_IN' || row.type === 'TRANSFER_OUT')
					return {
						component: 'text',
						text: row.senderUsername || 'Unknown',
						class: row.senderUsername ? 'font-medium' : 'text-muted-foreground'
					};
				return { component: 'text', text: '-', class: 'text-muted-foreground' };
			}
		},
		{
			key: 'recipient',
			label: 'Receiver',
			class: 'w-[12%] min-w-[70px] md:w-[10%]',
			render: (v: any, row: any) => {
				if (row.isTransfer)
					return {
						component: 'text',
						text: row.recipient || 'Unknown',
						class:
							row.recipient && row.recipient !== 'Unknown' ? 'font-medium' : 'text-muted-foreground'
					};
				if (row.type === 'TRANSFER_IN' || row.type === 'TRANSFER_OUT')
					return {
						component: 'text',
						text: row.recipientUsername || 'Unknown',
						class: row.recipientUsername ? 'font-medium' : 'text-muted-foreground'
					};
				return { component: 'text', text: '-', class: 'text-muted-foreground' };
			}
		},
		{
			key: 'quantity',
			label: 'Quantity',
			class: 'w-[12%] min-w-[70px] md:w-[10%] font-mono text-sm',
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
			label: 'Amount',
			class: 'w-[12%] min-w-[70px] md:w-[10%] font-mono text-sm font-medium',
			render: (v: any, row: any) =>
				row.currencyType === 'gems' ? `${v} gems` : formatValue(parseFloat(v))
		},
		{
			key: 'timestamp',
			label: 'Date',
			class: 'hidden md:table-cell md:w-[18%] text-muted-foreground text-sm',
			render: (v: any) => formatDate(v)
		},
		{
			key: 'note',
			label: 'Note',
			class: 'hidden lg:table-cell w-[20%] text-muted-foreground text-sm',
			render: (v: any, row: any) => {
				const isTransfer =
					row.isTransfer || row.type === 'TRANSFER_IN' || row.type === 'TRANSFER_OUT';
				if (!isTransfer || !v)
					return { component: 'text', text: '-', class: 'text-muted-foreground' };
				return { component: 'text', text: v, class: 'text-sm italic truncate max-w-[180px]' };
			}
		}
	];
</script>

<SEO
	title={profileData?.profile?.name
		? `${profileData.profile.name} (@${profileData.profile.username}) - Catplay`
		: `@${username} - Catplay`}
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

<div class="container mx-auto max-w-6xl py-6 sm:px-6">
	{#if loading}
		<ProfileSkeleton />
	{:else if !profileData}
		<div class="flex h-96 items-center justify-center">
			<div class="text-center">
				<div class="text-muted-foreground mb-4 text-xl">Failed to load profile</div>
				<Button onclick={fetchProfileData}>Try Again</Button>
			</div>
		</div>
	{:else}
		<Card.Root class="mb-6 py-0 {cardMotion}">
			<Card.Content class="p-4 sm:p-6">
				<div class="flex flex-col gap-4 sm:flex-row sm:items-start">
					<div class="flex-shrink-0">
						<Avatar.Root class="size-20 sm:size-24">
							<Avatar.Image
								src={getPublicUrl(profileData.profile.image)}
								alt={profileData.profile.name}
							/>
							<Avatar.Fallback class="text-xl"
								>{profileData.profile.name.charAt(0).toUpperCase()}</Avatar.Fallback
							>
						</Avatar.Root>
					</div>
					<div class="min-w-0 flex-1">
						<div class="mb-3">
							<div class="mb-1 flex flex-wrap items-center gap-2">
								<h1 class="min-w-0 break-words text-2xl font-bold sm:text-3xl">
									<UserName
										name={profileData.profile.name}
										nameColor={profileData.profile.nameColor}
										username={profileData.profile.username}
										truncate={false}
									/>
								</h1>
								<ProfileBadges user={profileData.profile} />
							</div>
							<p class="text-muted-foreground truncate text-lg">@{profileData.profile.username}</p>
						</div>
						{#if profileData.profile.bio}
							<p class="text-muted-foreground mb-3 max-w-2xl break-words leading-relaxed">
								{profileData.profile.bio}
							</p>
						{/if}
						<div class="text-muted-foreground flex items-center gap-2 text-sm">
							<HugeiconsIcon icon={ClockIcon} class="h-4 w-4" />
							<span
								><b
									>{usersTimezone.getHours().toString().padStart(2, '0')}:{usersTimezone
										.getMinutes()
										.toString()
										.padStart(2, '0')}h</b
								>
								(UTC{formatTimezone(profileData?.profile?.timezone ?? 0)})</span
							>
						</div>
						<div class="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
							<HugeiconsIcon icon={Calendar01Icon} class="h-4 w-4 shrink-0" />
							<span class="whitespace-nowrap">Joined {memberSince}</span>
						</div>
						{#if profileData.profile.country || (profileData.profile.gender && profileData.profile.gender !== 'prefer_not_to_say')}
							<div class="text-muted-foreground mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
								{#if profileData.profile.country}
									{@const c = getCountry(profileData.profile.country)}
									{#if c}
										<span class="inline-flex items-center gap-1.5" title={c.name}>
											<span class="text-base leading-none">{c.flag}</span>
											<span>{c.name}</span>
										</span>
									{/if}
								{/if}
								{#if profileData.profile.gender && profileData.profile.gender !== 'prefer_not_to_say'}
									{@const g = profileData.profile.gender}
									{@const genderLabel = g === 'female' ? 'Female' : g === 'male' ? 'Male' : g}
									{@const genderIcon = g === 'female' ? '♀' : g === 'male' ? '♂' : '✦'}
									<span class="inline-flex items-center gap-1.5" title={genderLabel}>
										<span class="inline-flex h-4 w-4 items-center justify-center rounded-full bg-muted text-[11px] leading-none text-foreground/80">{genderIcon}</span>
										<span>{genderLabel}</span>
									</span>
								{/if}
							</div>
						{/if}
						{#if followData}
							<div class="mt-3 flex items-center gap-4 text-sm">
								<button
									class="text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
									onclick={() => openFollowDialog('followers')}
									disabled={!isOwnProfile && !$USER_DATA}
								>
									<b class="text-foreground">{followData.followersCount.toLocaleString()}</b>{' '}
									Followers
								</button>
								<button
									class="text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
									onclick={() => openFollowDialog('following')}
									disabled={!isOwnProfile && !$USER_DATA}
								>
									<b class="text-foreground">{followData.followingCount.toLocaleString()}</b>{' '}
									Following
								</button>
							</div>
						{/if}
					</div>
					<div class="flex flex-wrap items-center gap-2 self-start sm:ml-auto">
						{#if $USER_DATA && !isOwnProfile}
							<Button
								variant={followData?.isFollowing ? 'outline' : 'default'}
								size="sm"
								class="h-8"
								onclick={toggleFollow}
								disabled={followLoading || !followData}
							>
								<HugeiconsIcon
									icon={followData?.isFollowing ? UserCheck01Icon : UserAdd01Icon}
									class="h-4 w-4"
								/>
								{followData?.isFollowing ? 'Following' : (followLoading ? '…' : 'Follow')}
							</Button>
							{#if friendStatus?.status === 'accepted'}
								<Tooltip.Provider>
									<Tooltip.Root>
										<Tooltip.Trigger>
											<Button
												variant="ghost"
												size="icon"
												onclick={startDM}
												disabled={!$USER_DATA}
												class="h-8 w-8 text-muted-foreground hover:text-primary"
											>
												<HugeiconsIcon icon={Message01Icon} class="h-4 w-4" />
											</Button>
										</Tooltip.Trigger>
										<Tooltip.Content>Message</Tooltip.Content>
									</Tooltip.Root>
								</Tooltip.Provider>
								<Button
									size="xs"
									variant="destructive"
									onclick={removeFriend}
									disabled={friendLoading}
								>
									<HugeiconsIcon icon={UserRemove01Icon} class="h-3.5 w-3.5" />
									Remove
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
													toast.success('Friend request accepted');
												} else {
													const d = await res.json();
													toast.error(friendErrorMessage(d, 'Failed to accept'));
												}
											} catch {
												toast.error('Network error');
											}
										};
										doAccept();
									}}
								>
									<HugeiconsIcon icon={UserCheck01Icon} class="h-3.5 w-3.5" />
									Accept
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
													toast.success('Request declined');
												} else {
													const d = await res.json().catch(() => null);
													toast.error(friendErrorMessage(d, 'Failed to decline'));
												}
											} catch {
												toast.error('Network error');
											}
										};
										doDecline();
									}}
									class="text-muted-foreground"
								>
									<HugeiconsIcon icon={UserRemove01Icon} class="h-3.5 w-3.5" />
									Decline
								</Button>
							{:else if friendStatus?.status === 'pending'}
								<Button size="xs" variant="outline" onclick={cancelRequest} disabled={friendLoading}>
									<HugeiconsIcon icon={UserCheck01Icon} class="h-3.5 w-3.5" />
									Request Pending
								</Button>
							{:else}
								<Button size="xs" onclick={sendFriendRequest} disabled={friendLoading}>
									<HugeiconsIcon icon={UserAdd01Icon} class="h-3.5 w-3.5" />
									Add Friend
								</Button>
							{/if}
						{/if}
					</div>
				</div>
			</Card.Content>
		</Card.Root>

		<div class="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
			<Card.Root class="py-0 {cardMotion} motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md">
				<Card.Content class="p-3 sm:p-4">
					<div class="flex items-start justify-between gap-2">
						<div class="text-muted-foreground text-sm font-medium">Total Portfolio</div>
						<HugeiconsIcon icon={Wallet01Icon} class="text-muted-foreground h-4 w-4 shrink-0" />
					</div>
					<div class="mt-1 text-xl font-bold sm:text-2xl">{formatValue(totalPortfolioValue)}</div>
					<p class="text-muted-foreground text-xs">{profileData.stats.holdingsCount} holdings</p>
				</Card.Content>
			</Card.Root>
			<Card.Root class="py-0 {cardMotion} motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md">
				<Card.Content class="p-3 sm:p-4">
					<div class="flex items-start justify-between gap-2">
						<div class="text-muted-foreground text-sm font-medium">Liquid Value</div>
					</div>
					<div class="text-success mt-1 text-xl font-bold sm:text-2xl">
						{formatValue(baseCurrencyBalance)}
					</div>
					<p class="text-muted-foreground text-xs">Available cash</p>
				</Card.Content>
			</Card.Root>
			<Card.Root class="py-0 {cardMotion} motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md">
				<Card.Content class="p-3 sm:p-4">
					<div class="flex items-start justify-between gap-2">
						<div class="text-muted-foreground text-sm font-medium">Illiquid Value</div>
					</div>
					<div class="text-success mt-1 text-xl font-bold sm:text-2xl">
						{formatValue(holdingsValue)}
					</div>
					<p class="text-muted-foreground text-xs">Coin holdings</p>
				</Card.Content>
			</Card.Root>
			<Card.Root class="py-0 {cardMotion} motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md">
				<Card.Content class="p-3 sm:p-4">
					<div class="flex items-start justify-between gap-2">
						<div class="text-muted-foreground text-sm font-medium">Buy/Sell Ratio</div>
						<div class="flex gap-1">
							<div class="bg-success h-2 w-2 rounded-full"></div>
							<div class="h-2 w-2 rounded-full bg-red-500"></div>
						</div>
					</div>
					<div class="mt-1 flex flex-wrap items-baseline gap-x-2">
						<span class="text-success text-xl font-bold">{buyPercentage.toFixed(1)}%</span>
						<span class="text-muted-foreground text-xs">buy</span>
						<span class="text-xl font-bold text-red-600">{sellPercentage.toFixed(1)}%</span>
						<span class="text-muted-foreground text-xs">sell</span>
					</div>
				</Card.Content>
			</Card.Root>
		</div>

		<div class="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
			<Card.Root class="py-0 {cardMotion} motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md">
				<Card.Content class="p-3 sm:p-4">
					<div class="flex items-start justify-between gap-2">
						<div class="text-foreground text-sm font-medium">Buy Activity</div>
						<HugeiconsIcon icon={TradeUpIcon} class="text-success h-4 w-4" />
					</div>
					<div class="mt-1">
						<div class="text-success text-xl font-bold sm:text-2xl">{formatValue(totalBuyVolume)}</div>
						<div class="text-muted-foreground text-xs">Total amount spent</div>
					</div>
					<div class="border-muted mt-3 border-t pt-3">
						<div class="text-success text-lg font-bold">{formatValue(buyVolume24h)}</div>
						<div class="text-muted-foreground text-xs">24h buy volume</div>
					</div>
				</Card.Content>
			</Card.Root>
			<Card.Root class="py-0 {cardMotion} motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md">
				<Card.Content class="p-3 sm:p-4">
					<div class="flex items-start justify-between gap-2">
						<div class="text-foreground text-sm font-medium">Sell Activity</div>
						<HugeiconsIcon icon={TradeDownIcon} class="h-4 w-4 text-red-600" />
					</div>
					<div class="mt-1">
						<div class="text-xl font-bold text-red-600 sm:text-2xl">{formatValue(totalSellVolume)}</div>
						<div class="text-muted-foreground text-xs">Total amount received</div>
					</div>
					<div class="border-muted mt-3 border-t pt-3">
						<div class="text-lg font-bold text-red-600">{formatValue(sellVolume24h)}</div>
						<div class="text-muted-foreground text-xs">24h sell volume</div>
					</div>
				</Card.Content>
			</Card.Root>
			<Card.Root class="py-0 {cardMotion} motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md">
				<Card.Content class="p-3 sm:p-4">
					<div class="flex items-start justify-between gap-2">
						<div class="text-muted-foreground text-sm font-medium">Total Trading Volume</div>
						<Badge variant="outline" class="hidden shrink-0 text-xs sm:inline-flex">All Time</Badge>
					</div>
					<div class="mt-1 text-xl font-bold sm:text-2xl">{formatValue(totalTradingVolumeAllTime)}</div>
					<div class="text-muted-foreground text-xs">
						{profileData.stats.totalTransactions} total trades
					</div>
				</Card.Content>
			</Card.Root>
			<Card.Root class="py-0 {cardMotion} motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md">
				<Card.Content class="p-3 sm:p-4">
					<div class="flex items-start justify-between gap-2">
						<div class="text-muted-foreground text-sm font-medium">24h Trading Volume</div>
						<Badge variant="outline" class="hidden shrink-0 text-xs sm:inline-flex">24h</Badge>
					</div>
					<div class="mt-1 text-xl font-bold sm:text-2xl">{formatValue(totalTradingVolume24h)}</div>
					<div class="text-muted-foreground text-xs">
						{profileData.stats.transactions24h || 0} trades today
					</div>
				</Card.Content>
			</Card.Root>
		</div>

		<div class="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
			<Card.Root class="py-0 {cardMotion} motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md">
				<Card.Content class="p-3 sm:p-4">
					<div class="flex items-start justify-between gap-2">
						<div class="text-foreground text-sm font-medium">Total Wins</div>
						<HugeiconsIcon icon={TradeUpIcon} class="text-success h-4 w-4" />
					</div>
					<div class="text-success mt-1 text-xl font-bold sm:text-2xl">{formatValue(arcadeWins)}</div>
					<div class="text-muted-foreground text-xs">Total arcade winnings</div>
				</Card.Content>
			</Card.Root>
			<Card.Root class="py-0 {cardMotion} motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md">
				<Card.Content class="p-3 sm:p-4">
					<div class="flex items-start justify-between gap-2">
						<div class="text-foreground text-sm font-medium">Total Losses</div>
						<HugeiconsIcon icon={TradeDownIcon} class="h-4 w-4 text-red-600" />
					</div>
					<div class="mt-1 text-xl font-bold text-red-600 sm:text-2xl">{formatValue(arcadeLosses)}</div>
					<div class="text-muted-foreground text-xs">Total arcade losses</div>
				</Card.Content>
			</Card.Root>
			<Card.Root class="py-0 {cardMotion} motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md">
				<Card.Content class="p-3 sm:p-4">
					<div class="flex items-start justify-between gap-2">
						<div class="text-muted-foreground text-sm font-medium">Win Rate</div>
						<HugeiconsIcon icon={PercentIcon} class="text-muted-foreground h-4 w-4" />
					</div>
					<div class="mt-1 text-xl font-bold sm:text-2xl">{winRate}%</div>
					<div class="text-muted-foreground text-xs">Percentage of wins</div>
				</Card.Content>
			</Card.Root>
			<Card.Root class="py-0 {cardMotion} motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md">
				<Card.Content class="p-3 sm:p-4">
					<div class="flex items-start justify-between gap-2">
						<div class="text-muted-foreground text-sm font-medium">Net Profit</div>
					</div>
					<div class="mt-1 text-xl font-bold sm:text-2xl" class:text-success={netProfit >= 0} class:text-red-600={netProfit < 0}>
						{#if netProfit >= 0}
							{formatValue(netProfit)}
						{:else}
							-{formatValue(Math.abs(netProfit))}
						{/if}
					</div>
					<div class="text-muted-foreground text-xs">
						{netProfit >= 0 ? 'Overall profit' : 'Overall loss'}
					</div>
				</Card.Content>
			</Card.Root>
		</div>

		{#if userAchievements.length > 0}
			<Card.Root class="mb-6 {cardMotion}">
				<Card.Header class="pb-3">
					<div class="flex items-center justify-between">
						<Card.Title class="flex items-center gap-2">
							<HugeiconsIcon icon={Award05Icon} class="h-5 w-5 text-yellow-500" />
							Achievements ({userAchievements.filter((a) => a.unlocked)
								.length}/{userAchievements.length})
						</Card.Title>
						<Button variant="outline" size="sm" onclick={() => goto('/achievements')}
							>View All</Button
						>
					</div>
				</Card.Header>
				<Card.Content>
					<div class="flex flex-wrap gap-2">
						{#each userAchievements as achievement}
							<Tooltip.Root>
								<Tooltip.Trigger>
									<img
										src="/achievements/{achievement.icon}"
										alt={achievement.name}
										class="h-8 w-8 cursor-pointer transition-all {achievement.unlocked
											? 'hover:scale-110'
											: 'brightness-[0.3] grayscale'}"
									/>
								</Tooltip.Trigger>
								<Tooltip.Content
									class="bg-secondary text-secondary-foreground ring-border ring-1"
									arrowClasses="bg-secondary"
								>
									<p class="font-semibold">{achievement.name}</p>
									<p class="text-muted-foreground text-xs">{achievement.description}</p>
									{#if !achievement.unlocked}<p class="mt-1 text-xs text-yellow-500">Locked</p>{/if}
								</Tooltip.Content>
							</Tooltip.Root>
						{/each}
					</div>
				</Card.Content>
			</Card.Root>
		{/if}

		{#if groupsLoading || userGroups.length > 0}
			<Card.Root class="mb-6 {cardMotion}">
				<Card.Header class="pb-3">
					<div class="flex items-center justify-between">
						<Card.Title class="flex items-center gap-2">
							<HugeiconsIcon icon={UserGroupIcon} class="h-5 w-5" />
							Groups
							{#if !groupsLoading}
								<span class="text-muted-foreground text-sm font-normal">({userGroups.length})</span>
							{/if}
						</Card.Title>
						<Button variant="outline" size="sm" onclick={() => goto('/groups')}
							>Browse Groups</Button
						>
					</div>
				</Card.Header>
				<Card.Content>
					{#if groupsLoading}
						<div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
							{#each Array(3) as _}
								<div class="bg-muted h-16 animate-pulse rounded-lg"></div>
							{/each}
						</div>
					{:else}
						<div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
							{#each userGroups as g}
								<button
									onclick={() => goto(`/groups/${g.id}`)}
									class="hover:bg-muted/60 flex items-center justify-between rounded-lg border p-3 text-left transition-colors"
								>
									<div class="min-w-0 flex-1">
										<div class="flex items-center gap-2">
											<span class="truncate text-sm font-medium">{g.name}</span>
											<HugeiconsIcon
												icon={g.isPublic ? Globe02Icon : Locker01Icon}
												class="text-muted-foreground h-3 w-3 shrink-0"
											/>
										</div>
										<p class="text-muted-foreground text-xs">{g.memberCount} members</p>
									</div>
									<Badge
										variant={(ROLE_VARIANT[g.role] as any) || 'outline'}
										class="ml-2 shrink-0 text-xs capitalize"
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
			<Card.Root class="group mb-6 overflow-hidden {cardMotion}">
				<Card.Header class="pb-3">
					<Card.Title class="flex items-center gap-2">
						<HugeiconsIcon
							icon={Briefcase01Icon}
							class="h-5 w-5 transition-transform duration-200 group-hover:scale-110"
						/>
						Holdings ({profileData.stats.holdingsCount})
					</Card.Title>
					<Card.Description>
						{profileData.stats.holdingsCount > holdings.length
							? `The ${holdings.length} largest positions held by ${profileData.profile.name}`
							: `Coins held by ${profileData.profile.name}`}
					</Card.Description>
				</Card.Header>
				<Card.Content class="px-3 pb-3 sm:px-4 sm:pb-4">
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
			<Card.Root class="group mb-6 overflow-hidden {cardMotion}">
				<Card.Header class="pb-3">
					<Card.Title class="flex items-center gap-2">
						<HugeiconsIcon
							icon={Coins01Icon}
							class="h-5 w-5 transition-transform duration-200 group-hover:scale-110"
						/>
						Created Coins ({profileData.createdCoins.length})
					</Card.Title>
					<Card.Description>Coins launched by {profileData.profile.name}</Card.Description>
				</Card.Header>
				<Card.Content class="px-3 pb-3 sm:px-4 sm:pb-4">
					<DataTable
						columns={createdCoinsColumns}
						mobileColumnOrder={['coin', 'currentPrice', 'change24h']}
						data={profileData.createdCoins}
						onRowClick={(coin) => goto(`/coin/${coin.symbol}`)}
					/>
				</Card.Content>
			</Card.Root>
		{/if}

		<Card.Root class="group overflow-hidden {cardMotion}">
			<Card.Header class="pb-3">
				<Card.Title class="flex items-center gap-2">
					<HugeiconsIcon
						icon={Activity01Icon}
						class="h-5 w-5 transition-transform duration-200 group-hover:scale-110"
					/>
					Recent Trading Activity
				</Card.Title>
				<Card.Description>Latest transactions by {profileData.profile.name}</Card.Description>
			</Card.Header>
			<Card.Content class="px-3 pb-3 sm:px-4 sm:pb-4">
				<DataTable
					columns={transactionsColumns}
					mobileColumnOrder={['type', 'coin', 'totalBaseCurrencyAmount']}
					data={recentTransactions}
					emptyIcon={Invoice03Icon}
					emptyTitle="No recent activity"
					emptyDescription="This user hasn't made any trades yet."
				/>
			</Card.Content>
		</Card.Root>
	{/if}
</div>

<Dialog.Root open={followDialogRelation !== null} onOpenChange={(o) => { if (!o) followDialogRelation = null; }}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>
				{followDialogRelation === 'followers' ? `Followers` : `Following`} ({followDialogTotal})
			</Dialog.Title>
		</Dialog.Header>
		<div class="max-h-80 space-y-1.5 overflow-y-auto pr-1">
			{#if followDialogLoading && followDialogUsers.length === 0}
				<p class="text-muted-foreground py-8 text-center text-sm">Loading…</p>
			{:else if followDialogUsers.length === 0}
				<p class="text-muted-foreground py-8 text-center text-sm">No users yet.</p>
			{:else}
				{#each followDialogUsers as u (u.id)}
					<button
						class="flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-all hover:bg-muted/50"
						onclick={() => {
							followDialogRelation = null;
							goto(`/user/${u.username}`);
						}}
					>
						<Avatar.Root class="size-9">
							<Avatar.Image src={getPublicUrl(u.image)} alt={u.name} />
							<Avatar.Fallback>{u.name.charAt(0).toUpperCase()}</Avatar.Fallback>
						</Avatar.Root>
						<div class="min-w-0 flex-1">
							<p class="truncate text-sm font-semibold">{u.name}</p>
							<p class="text-muted-foreground truncate text-xs">@{u.username}</p>
						</div>
					</button>
				{/each}
				{#if followDialogUsers.length < followDialogTotal}
					<div class="flex justify-center pt-1">
						<Button
							size="sm"
							variant="outline"
							onclick={() => loadFollowPage(followDialogRelation!, followDialogPage + 1)}
							disabled={followDialogLoading}
						>
							{followDialogLoading ? 'Loading…' : 'Load more'}
						</Button>
					</div>
				{/if}
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>
