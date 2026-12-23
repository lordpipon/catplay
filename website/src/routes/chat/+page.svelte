<script lang="ts">
	import { m as i18n } from '$lib/paraglide/messages';
	import { currentLocale, translateText } from '$lib/i18n';
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as Avatar from '$lib/components/ui/avatar';
	import { toast } from 'svelte-sonner';
	import { USER_DATA } from '$lib/stores/user-data';
	import {
		CHAT_MESSAGES,
		setChatMessages,
		CHAT_UNREAD,
		clearChatUnread,
		ACTIVE_CHANNEL_ID,
		REMOVED_CHAT_CHANNEL,
		handleChatChannelRemoved,
		CHAT_CHANNEL_REFRESH
	} from '$lib/stores/chat';
	import { getPublicUrl, formatDate } from '$lib/utils';
	import SEO from '$lib/components/self/SEO.svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import * as Dialog from '$lib/components/ui/dialog';
	import {
		Message01Icon,
		ArrowLeft01Icon,
		Search01Icon,
		SentIcon,
		UserGroupIcon,
		PlusSignIcon,
		UserRemove01Icon,
		Delete01Icon,
		Settings01Icon,
		UserAdd01Icon,
		UserCheck01Icon,
		Cancel01Icon,
		CircleArrowDataTransferHorizontalIcon,
		Upload01Icon
	} from '@hugeicons/core-free-icons';

	interface ChatChannel {
		id: number | null;
		type: string;
		user1Id: number | null;
		user2Id: number | null;
		ownerId?: number | null;
		createdAt: string;
		name: string;
		image: string | null;
		kind: 'channel' | 'friend';
		partnerId?: number;
		username?: string;
		members?: { id: number; username: string; image: string | null }[];
		lastMessage: string | null;
		lastMessageAt: string | null;
		sortAt: string;
	}

	let channels = $state<ChatChannel[]>([]);
	let loadingChannels = $state(true);
	let activeChannelId = $state<number | null>(null);
	let messageInput = $state('');
	let sending = $state(false);
	let searchQuery = $state('');

	let showCreateGroup = $state(false);
	let creatingGroup = $state(false);

	let showManageGroup = $state(false);
	let removingMemberId = $state<number | null>(null);
	let deletingGroup = $state(false);
	let deletingConversation = $state(false);
	let groupActionPending = $state(false);

	// Group settings (rename + image)
	let groupNameInput = $state('');
	let groupImageInput = $state<File | undefined>(undefined);
	let groupImagePreview = $state<string | null>(null);
	let savingGroupSettings = $state(false);
	let transferringLeaderId = $state<number | null>(null);

	$effect(() => {
		if (showManageGroup && activeChannel) {
			groupNameInput = activeChannel.name && isGroup(activeChannel) ? activeChannel.name : '';
			groupImagePreview = null;
		}
	});

	let activeChannel = $derived(channels.find((c) => c.id === activeChannelId));
	let messages = $derived($CHAT_MESSAGES[activeChannelId as number] || []);

	let scrollViewport: HTMLElement;

	function isGlobal(c: ChatChannel): boolean {
		return c.type === 'DIRECT' && c.user1Id === null && c.user2Id === null;
	}

	let filteredChannels = $derived.by(() => {
		let list = channels;
		if (searchQuery.trim()) {
			const q = searchQuery.trim().toLowerCase();
			list = list.filter((c) => (c.name || '').toLowerCase().includes(q));
		}
		return [...list].sort((a, b) => {
			const aGlobal = isGlobal(a);
			const bGlobal = isGlobal(b);
			if (aGlobal !== bGlobal) return aGlobal ? -1 : 1;
			const aAt = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
			const bAt = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
			return bAt - aAt;
		});
	});

	let isGlobalSearch = $derived(searchQuery.trim().length > 0);
	let hasResults = $derived(filteredChannels.length > 0);

	// ---- Friends tab ----
	let activeTab = $state<'chats' | 'friends'>('chats');
	interface FriendRow {
		id: number;
		requesterId: number;
		addresseeId: number;
		status: string;
		requesterName: string;
		requesterUsername: string;
		requesterImage: string | null;
		addresseeName: string;
		addresseeUsername: string;
		addresseeImage: string | null;
	}
	let friendRows = $state<FriendRow[]>([]);
	let loadingFriends = $state(false);
	let addUsername = $state('');
	let addingFriend = $state(false);

	let acceptedFriends = $derived(friendRows.filter((f) => f.status === 'accepted'));
	let incomingRequests = $derived(friendRows.filter((f) => f.status === 'pending' && f.addresseeId === myUserId));
	let outgoingRequests = $derived(friendRows.filter((f) => f.status === 'pending' && f.requesterId === myUserId));

	function otherUser(f: FriendRow) {
		const otherIsRequester = f.requesterId !== myUserId;
		return otherIsRequester
			? { id: f.requesterId, name: f.requesterName, username: f.requesterUsername, image: f.requesterImage }
			: { id: f.addresseeId, name: f.addresseeName, username: f.addresseeUsername, image: f.addresseeImage };
	}

	async function loadFriends() {
		try {
			const res = await fetch('/api/friends');
			if (res.ok) friendRows = await res.json();
		} catch (e) {
			toast.error(i18n.failed_to_load_friends());
		} finally {
			loadingFriends = false;
		}
	}

	async function sendFriendRequest() {
		if (!addUsername.trim()) return;
		addingFriend = true;
		try {
			const res = await fetch(`/api/user/lookup?username=${encodeURIComponent(addUsername.trim())}`);
			if (!res.ok) {
				toast.error(i18n.user_not_found());
				return;
			}
			const target = await res.json();
			if (Number(target.id) === myUserId) {
				toast.error(i18n.you_cant_add_yourself());
				return;
			}
			const r = await fetch('/api/friends', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ targetUserId: Number(target.id), action: 'send' })
			});
			const d = await r.json();
			if (!r.ok) {
				toast.error(translateText(d.error || i18n.failed_to_send_request()));
				return;
			}
			toast.success(i18n.friend_request_sent());
			addUsername = '';
			await loadFriends();
		} catch {
			toast.error(i18n.network_error());
		} finally {
			addingFriend = false;
		}
	}

	async function respondToFriend(f: FriendRow, action: 'accept' | 'decline' | 'remove') {
		const otherId = f.requesterId === myUserId ? f.addresseeId : f.requesterId;
		const r = await fetch('/api/friends', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ targetUserId: otherId, action })
		});
		if (r.ok) {
			toast.success(translateText(action === 'accept' ? i18n.friend_added() : i18n.removed()));
			await loadFriends();
			if (action === 'accept' || action === 'remove') await fetchChannels();
		} else {
			toast.error(i18n.failed());
		}
	}

	function unfriendFriend(f: FriendRow) {
		if (!confirm(i18n.remove_this_friend_your_old_messages())) return;
		respondToFriend(f, 'remove');
	}

	async function openFriendChat(f: FriendRow) {
		const other = otherUser(f);
		const entry: ChatChannel = {
			id: null,
			type: 'DIRECT',
			user1Id: null,
			user2Id: null,
			createdAt: new Date().toISOString(),
			name: `@${other.username}`,
			image: other.image,
			kind: 'friend',
			partnerId: other.id,
			username: other.username,
			lastMessage: null,
			lastMessageAt: null,
			sortAt: new Date().toISOString()
		};
		await openChat(entry);
	}

	onMount(async () => {
		if (!$USER_DATA) {
			goto('/');
			return;
		}

		myUserId = Number($USER_DATA?.id);
		await Promise.all([fetchChannels(), loadFriends()]);

		const channelQuery = $page.url.searchParams.get('channel');
		const userQuery = $page.url.searchParams.get('user');
		if (channelQuery) {
			const id = parseInt(channelQuery);
			const target = channels.find((c) => c.id === id);
			if (target && target.kind === 'channel') {
				selectChannel(id);
			}
		} else if (userQuery) {
			// "Message" button from the friends page: open a DM with that friend.
			const uid = parseInt(userQuery);
			const friend = acceptedFriends.find((f) => Number(otherUser(f).id) === uid);
			if (friend) await openFriendChat(friend);
			else toast.error(i18n.friend_unavailable());
		} else if (channels.length > 0) {
			selectChannel(channels[0].id!);
		}
	});

	$effect(() => {
		if (messages.length > 0 && scrollViewport) {
			setTimeout(() => {
				scrollViewport.scrollTo({ top: scrollViewport.scrollHeight, behavior: 'smooth' });
			}, 100);
		}
	});

	async function fetchChannels() {
		try {
			const res = await fetch('/api/chat/channels');
			if (res.ok) {
				const d = await res.json();
				const seen = new Set<string>();
				channels = (d.channels || []).filter((c) => {
					const key = c.id ? `id-${c.id}` : `friend-${c.partnerId}`;
					if (seen.has(key)) return false;
					seen.add(key);
					return true;
				});
			}
		} catch (e) {
			toast.error(i18n.failed_to_load_conversations());
		} finally {
			loadingChannels = false;
		}
	}

	async function selectChannel(id: number) {
		activeTab = 'chats';
		activeChannelId = id;
		ACTIVE_CHANNEL_ID.set(id);
		clearChatUnread(id);
		const url = new URL(window.location.href);
		url.searchParams.set('channel', id.toString());
		url.searchParams.delete('user');
		window.history.replaceState({}, '', url);

		try {
			const res = await fetch(`/api/chat/${id}/messages`);
			if (res.ok) {
				const d = await res.json();
				setChatMessages(id, d.messages || []);
			}
		} catch (e) {
			toast.error(i18n.failed_to_load_messages());
		}
	}

	async function openChat(entry: ChatChannel) {
		if (entry.kind === 'friend' && entry.partnerId != null) {
			try {
				const res = await fetch('/api/chat/channels', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ targetUserId: entry.partnerId })
				});
				if (!res.ok) {
					const d = await res.json();
					toast.error(translateText(d.message || d.error || i18n.cannot_start_chat()));
					return;
				}
				const d = await res.json();
				await fetchChannels();
				const fresh = channels.find((c) => c.id === d.channel.id);
				if (fresh) {
					selectChannel(fresh.id!);
				} else {
					selectChannel(d.channel.id);
				}
			} catch {
				toast.error(i18n.network_error());
			}
			return;
		}
		if (entry.id != null) selectChannel(entry.id);
	}

	async function sendMessage() {
		if (!activeChannelId || !messageInput.trim() || sending) return;

		const content = messageInput.trim();
		messageInput = '';
		sending = true;

		try {
			const res = await fetch(`/api/chat/${activeChannelId}/messages`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ content })
			});
			if (!res.ok) {
				const d = await res.json();
				toast.error(translateText(d.message || i18n.failed_to_send_message()));
				messageInput = content;
			}
		} catch {
			toast.error(i18n.network_error());
			messageInput = content;
		} finally {
			sending = false;
		}
	}

	function goBackToList() {
		activeChannelId = null;
		ACTIVE_CHANNEL_ID.set(null);
	}

	// When the websocket reports a removed channel (group deleted / member kicked),
	// drop it from the sidebar and close it if it was open.
	$effect(() => {
		const removedId = $REMOVED_CHAT_CHANNEL;
		if (removedId != null) {
			channels = channels.filter((c) => c.id !== removedId);
			if (activeChannelId === removedId) {
				ACTIVE_CHANNEL_ID.set(null);
				activeChannelId = null;
			}
			REMOVED_CHAT_CHANNEL.set(null);
		}
	});

	function substringFor(c: ChatChannel): string {
		return c.name?.charAt(c.name?.startsWith('@') ? 1 : 0)?.toUpperCase() || '?';
	}

	function relativeTime(iso: string | null): string {
		if (!iso) return '';
		const d = new Date(iso);
		const now = Date.now();
		const diff = now - d.getTime();
		if (diff < 60000) return 'now';
		if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
		if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
		return d.toLocaleDateString(currentLocale(), { month: 'short', day: 'numeric' });
	}

	function truncate(s: string | null, len: number): string {
		if (!s) return '';
		return s.length > len ? s.slice(0, len - 1).trimEnd() + '…' : s;
	}

	function isGroup(c: ChatChannel): boolean {
		return c.type === 'GROUP';
	}

	// Friends available to add to a new group:
	// - virtual friend entries (no DM channel yet)
	// - DM partners who already have a DIRECT channel
	let myUserId = $state(0);
	let groupFriendOptions = $derived.by(() => {
		const opt = new Map<number, string>();
		for (const c of channels) {
			if (c.kind === 'friend' && c.partnerId != null) {
				opt.set(c.partnerId, c.username ?? '');
			} else if (
				c.type === 'DIRECT' &&
				c.user1Id !== null &&
				c.user2Id !== null &&
				!isGlobal(c)
			) {
				const partnerId = Number(c.user1Id) === myUserId ? Number(c.user2Id) : Number(c.user1Id);
				if (partnerId === myUserId) continue;
				opt.set(partnerId, c.name?.replace(/^@/, '') ?? '');
			}
		}
		return [...opt].map(([id, username]) => ({ id, username }));
	});

	let selectedGroupFriends = $state<number[]>([]);

	function toggleGroupFriend(id: number) {
		if (selectedGroupFriends.includes(id)) {
			selectedGroupFriends = selectedGroupFriends.filter((x) => x !== id);
		} else {
			selectedGroupFriends = [...selectedGroupFriends, id];
		}
	}

	async function createGroup() {
		if (selectedGroupFriends.length < 2 || creatingGroup) return;
		creatingGroup = true;
		try {
			const res = await fetch('/api/chat/channels', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ type: 'group', memberIds: selectedGroupFriends })
			});
			if (!res.ok) {
				const d = await res.json();
				toast.error(translateText(d.message || d.error || i18n.failed_to_create_group()));
				return;
			}
			const d = await res.json();
			showCreateGroup = false;
			selectedGroupFriends = [];
			await fetchChannels();
			const fresh = channels.find((c) => c.id === d.channel.id);
			if (fresh) selectChannel(fresh.id!);
			else selectChannel(d.channel.id);
		} catch {
			toast.error(i18n.network_error());
		} finally {
			creatingGroup = false;
		}
	}

	async function kickMember(memberId: number) {
		if (!activeChannelId || removingMemberId !== null) return;
		if (!confirm(i18n.remove_this_member_from_the_group())) return;
		removingMemberId = memberId;
		try {
			const res = await fetch(`/api/chat/channels/${activeChannelId}/members/${memberId}`, {
				method: 'DELETE'
			});
			if (!res.ok) {
				const d = await res.json();
				toast.error(translateText(d.message || d.error || i18n.failed_to_remove_member()));
				return;
			}
			toast.success(i18n.member_removed());
			await fetchChannels();
		} catch (e) {
			toast.error(i18n.network_error());
		} finally {
			removingMemberId = null;
		}
	}

	async function deleteGroup() {
		if (!activeChannelId || !activeChannel || deletingGroup) return;
		if (!confirm(i18n.permanently_delete_name_for_everyone_this({ name: activeChannel.name })))
			return;
		deletingGroup = true;
		try {
			const res = await fetch(`/api/chat/channels/${activeChannelId}`, { method: 'DELETE' });
			if (!res.ok) {
				const d = await res.json();
				toast.error(translateText(d.message || d.error || i18n.failed_to_delete_group()));
				return;
			}
			showManageGroup = false;
			toast.success(i18n.group_deleted());
			ACTIVE_CHANNEL_ID.set(null);
			activeChannelId = null;
			await fetchChannels();
		} catch (e) {
			toast.error(i18n.network_error());
		} finally {
			deletingGroup = false;
		}
	}

	async function leaveGroup() {
		if (!activeChannelId || groupActionPending) return;
		if (!confirm(i18n.leave_this_group_the_group_will())) return;
		groupActionPending = true;
		try {
			const res = await fetch(`/api/chat/channels/${activeChannelId}`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action: 'leave' })
			});
			if (!res.ok) {
				const d = await res.json();
				toast.error(translateText(d.message || d.error || i18n.failed_to_leave_group()));
				return;
			}
			showManageGroup = false;
			toast.success(i18n.you_left_the_group());
			handleChatChannelRemoved(activeChannelId!);
			await fetchChannels();
		} catch (e) {
			toast.error(i18n.network_error());
		} finally {
			groupActionPending = false;
		}
	}

	async function deleteConversation() {
		if (!activeChannelId || !activeChannel || deletingConversation) return;
		if (
			!confirm(
				i18n.remove_this_conversation_from_your_chat()
			)
		)
			return;
		deletingConversation = true;
		try {
			const res = await fetch(`/api/chat/channels/${activeChannelId}`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action: 'hide' })
			});
			if (!res.ok) {
				const d = await res.json();
				toast.error(translateText(d.message || d.error || i18n.failed_to_delete_conversation()));
				return;
			}
			toast.success(i18n.conversation_removed_from_your_chat_list());
			handleChatChannelRemoved(activeChannelId!);
			ACTIVE_CHANNEL_ID.set(null);
			activeChannelId = null;
			await fetchChannels();
		} catch (e) {
			toast.error(i18n.network_error());
		} finally {
			deletingConversation = false;
		}
	}

	async function saveGroupSettings() {
		if (!activeChannelId || savingGroupSettings) return;
		const name = groupNameInput.trim();
		if (!name && !groupImageInput) {
			toast.error(i18n.enter_a_group_name_or_pick());
			return;
		}
		savingGroupSettings = true;
		try {
			const fd = new FormData();
			if (name) fd.append('name', name);
			if (groupImageInput) fd.append('image', groupImageInput);
			const res = await fetch(`/api/chat/channels/${activeChannelId}`, {
				method: 'POST',
				body: fd
			});
			const d = await res.json();
			if (!res.ok) {
				toast.error(translateText(d.message || d.error || i18n.failed_to_update_group()));
				return;
			}
			toast.success(i18n.group_updated());
			groupImageInput = undefined;
			groupImagePreview = null;
			await fetchChannels();
		} catch {
			toast.error(i18n.server_error());
		} finally {
			savingGroupSettings = false;
		}
	}

	function onGroupImagePicked(e: Event) {
		const input = e.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		if (!file.type.startsWith('image/')) {
			toast.error(i18n.pick_an_image_file());
			input.value = '';
			return;
		}
		if (file.size > 5 * 1024 * 1024) {
			toast.error(i18n.image_must_be_under_5_mb());
			input.value = '';
			return;
		}
		groupImageInput = file;
		groupImagePreview = URL.createObjectURL(file);
	}

	async function transferLeadership(memberId: number) {
		if (!activeChannelId || transferringLeaderId !== null) return;
		if (!confirm(i18n.transfer_group_leadership_to_this_member())) return;
		transferringLeaderId = memberId;
		try {
			const res = await fetch(`/api/chat/channels/${activeChannelId}`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action: 'transfer', memberId })
			});
			if (!res.ok) {
				const d = await res.json();
				toast.error(translateText(d.message || d.error || i18n.failed_to_transfer_leadership()));
				return;
			}
			toast.success(i18n.leadership_transferred());
			await fetchChannels();
		} catch {
			toast.error(i18n.network_error());
		} finally {
			transferringLeaderId = null;
		}
	}

	// Refetch channels when another client renames the group / updates its image /
	// transfers leadership, so the sidebar and header always stay in sync.
	$effect(() => {
		void $CHAT_CHANNEL_REFRESH;
		if ($USER_DATA && !loadingChannels) fetchChannels();
	});
</script>

<SEO
	title={i18n.messages_catplay()}
	description="Chat with your friends and fellow traders on Catplay."
/>

<div class="column-3">
	<div class="bar-7">
		<h1>{i18n.messages()}</h1>
	</div>

	<div class="inline-box-9">
		<Card.Root
			class="chat-card {activeChannelId
				? 'chat-card-2'
				: 'chat-card-3'} chat-card-4"
		>
			<div class="box">
					<div class="inline-box-10">
						<button
							class="button-3 {activeTab ===
							'chats'
								? 'highlighted'
								: 'state'}"
							onclick={() => (activeTab = 'chats')}
						>
							<HugeiconsIcon icon={Message01Icon} class="chat-icon-14" />
							{i18n.chats()}
						</button>
						<button
							class="button-3 {activeTab ===
							'friends'
								? 'highlighted'
								: 'state'}"
							onclick={() => (activeTab = 'friends')}
						>
							<HugeiconsIcon icon={UserGroupIcon} class="chat-icon-14" />
							{i18n.friends_count({ count: acceptedFriends.length + incomingRequests.length })}
						</button>
					</div>
					{#if activeTab === 'chats'}
						<div class="inline-box">
							<div class="part-6">
								<HugeiconsIcon
									icon={Search01Icon}
									class="chat-icon"
								/>
								<Input
									bind:value={searchQuery}
									placeholder={i18n.search_chats_and_friends()}
									class="chat-input"
								/>
							</div>
							<Button
								size="icon"
								variant="outline"
								class="chat-button"
								title={i18n.new_group_chat()}
								aria-label={i18n.new_group_chat()}
								onclick={() => (showCreateGroup = true)}
							>
								<HugeiconsIcon icon={PlusSignIcon} class="" />
							</Button>
						</div>
					{:else}
						<form
							class="inline-box"
							onsubmit={(e) => {
								e.preventDefault();
								sendFriendRequest();
							}}
						>
							<div class="part-6">
								<HugeiconsIcon
									icon={UserAdd01Icon}
									class="chat-icon"
								/>
								<Input
									bind:value={addUsername}
									placeholder={i18n.add_friend_by_username()}
									class="chat-input"
									autocomplete="off"
								/>
							</div>
							<Button
								size="icon"
								variant="outline"
								class="chat-button"
								title={i18n.send_friend_request()}
								aria-label={i18n.send_friend_request()}
								disabled={addingFriend || !addUsername.trim()}
								onclick={sendFriendRequest}
							>
								<HugeiconsIcon icon={UserAdd01Icon} class="" />
							</Button>
						</form>
					{/if}
				</div>

			<div class="part-9">
				{#if activeTab === 'chats'}
					{#if loadingChannels}
					<div class="chat-stack">
						{#each Array(6) as _}
							<div class="inline-box-2">
								<div class="placeholder-2"></div>
								<div class="stack-5">
									<div class="placeholder-3"></div>
									<div class="placeholder-4"></div>
								</div>
							</div>
						{/each}
					</div>
				{:else if !hasResults}
					<div class="column-4">
						<HugeiconsIcon icon={UserGroupIcon} class="chat-icon-40" />
						{isGlobalSearch
							? i18n.no_chats_or_friends_match_your()
							: i18n.no_conversations_yet_add_some_friends()}
					</div>
				{:else}
					<div class="column-5">
						{#each filteredChannels as channel (channel.id ?? `friend-${channel.partnerId}`)}
							{@const unread = $CHAT_UNREAD[channel.id as number] || 0}
							{@const active = activeChannelId === channel.id}
							<button
								class="chat-button-2 {active
									? 'chat-highlighted'
									: 'chat-state'}"
								onclick={() => openChat(channel)}
							>
								<div class="part-10">
									<Avatar.Root class="chat-avatar">
										{#if channel.image}
											<Avatar.Image src={getPublicUrl(channel.image)} />
										{/if}
										<Avatar.Fallback class="title">{substringFor(channel)}</Avatar.Fallback>
									</Avatar.Root>
									{#if isGlobal(channel)}
										<span class="overlay">
											<HugeiconsIcon icon={Message01Icon} class="chat-icon-10" />
										</span>
									{:else if isGroup(channel)}
										<span class="overlay">
											<HugeiconsIcon icon={UserGroupIcon} class="chat-icon-10" />
										</span>
									{/if}
								</div>
								<div class="sized">
									<div class="chat-bar">
										<span class="ellipsis-4">{channel.name}</span>
										{#if channel.lastMessageAt}
											<span class="note-8">
												{relativeTime(channel.lastMessageAt)}
											</span>
										{/if}
									</div>
									<div class="bar-8">
										<span class="fine-print-2">
											{channel.kind === 'friend' && !channel.lastMessage
												? i18n.say_hi_to_start_chatting()
												: truncate(channel.lastMessage, 40)}
										</span>
										{#if unread > 0}
											<span class="center-3">
												{unread > 99 ? '99+' : unread}
											</span>
										{/if}
									</div>
								</div>
							</button>
						{/each}
					</div>
				{/if}
				{:else}
					{#if loadingFriends}
						<div class="chat-stack">
							{#each Array(6) as _}
								<div class="inline-box-2">
									<div class="placeholder-2"></div>
									<div class="stack-5">
										<div class="placeholder-3"></div>
										<div class="placeholder-4"></div>
									</div>
								</div>
							{/each}
						</div>
					{:else}
						<div class="column-6">
							{#if incomingRequests.length > 0}
								<p class="inline-box-11">
									<HugeiconsIcon icon={UserAdd01Icon} class="icon-12" />
									{i18n.incoming_count({ count: incomingRequests.length })}
								</p>
								<div class="column-7">
									{#each incomingRequests as f}
										{@const other = otherUser(f)}
										<div class="inline-box-12">
											<Avatar.Root class="chat-avatar-2">
												{#if other.image}
													<Avatar.Image src={getPublicUrl(other.image)} />
												{/if}
												<Avatar.Fallback class="copy-3">{other.name?.charAt(0) || '?'}</Avatar.Fallback>
											</Avatar.Root>
											<div class="sized">
												<p class="ellipsis">{other.name}</p>
												<p class="fine-print-2">@{other.username}</p>
											</div>
											<Button
												size="xs"
												class="chat-button-3"
												onclick={() => respondToFriend(f, 'accept')}
											>
												<HugeiconsIcon icon={UserCheck01Icon} class="icon-2" />{i18n.accept()}
											</Button>
											<Button
												size="icon"
												variant="ghost"
												class="chat-button-4"
												title={i18n.decline()}
												onclick={() => respondToFriend(f, 'decline')}
											>
												<HugeiconsIcon icon={Cancel01Icon} class="" />
											</Button>
										</div>
									{/each}
								</div>
							{/if}

							{#if outgoingRequests.length > 0}
								<p class="inline-box-11">
									<HugeiconsIcon icon={UserAdd01Icon} class="icon-12" />
									{i18n.sent_count({ count: outgoingRequests.length })}
								</p>
								<div class="column-7">
									{#each outgoingRequests as f}
										{@const other = otherUser(f)}
										<div class="inline-box-13">
											<Avatar.Root class="chat-avatar-2">
												{#if other.image}
													<Avatar.Image src={getPublicUrl(other.image)} />
												{/if}
												<Avatar.Fallback class="copy-3">{other.name?.charAt(0) || '?'}</Avatar.Fallback>
											</Avatar.Root>
											<div class="sized">
												<p class="ellipsis">{other.name}</p>
												<p class="fine-print-2">{i18n.username_waiting({ username: other.username })}</p>
											</div>
											<Button
												size="xs"
												variant="ghost"
												class="chat-button-5"
												onclick={() => respondToFriend(f, 'remove')}
											>
												{i18n.cancel()}
											</Button>
										</div>
									{/each}
								</div>
							{/if}

							{#if acceptedFriends.length > 0}
								<p class="inline-box-11">
									<HugeiconsIcon icon={UserGroupIcon} class="icon-12" />
									{i18n.friends_count({ count: acceptedFriends.length })}
								</p>
								<div class="column-7">
									{#each acceptedFriends as f}
										{@const other = otherUser(f)}
										<div class="inline-box-12">
											<Avatar.Root class="chat-avatar-2">
												{#if other.image}
													<Avatar.Image src={getPublicUrl(other.image)} />
												{/if}
												<Avatar.Fallback class="copy-3">{other.name?.charAt(0) || '?'}</Avatar.Fallback>
											</Avatar.Root>
											<div class="sized">
												<p class="ellipsis">{other.name}</p>
												<p class="fine-print-2">@{other.username}</p>
											</div>
											<Button
												size="icon"
												variant="outline"
												class="chat-button-6"
												title={i18n.chat_with_name({ name: other.name })}
												onclick={() => openFriendChat(f)}
											>
												<HugeiconsIcon icon={Message01Icon} class="" />
											</Button>
											<Button
												size="icon"
												variant="ghost"
												class="chat-button-7"
												title={i18n.remove_friend()}
												onclick={() => unfriendFriend(f)}
											>
												<HugeiconsIcon icon={UserRemove01Icon} class="" />
											</Button>
										</div>
									{/each}
								</div>
							{/if}

							{#if acceptedFriends.length === 0 && incomingRequests.length === 0 && outgoingRequests.length === 0}
								<div class="column-8">
									<HugeiconsIcon icon={UserAdd01Icon} class="chat-icon-40" />
									{i18n.no_friends_yet()}
								</div>
							{/if}
						</div>
					{/if}
				{/if}
			</div>
		</Card.Root>

		<Card.Root
			class="chat-card-5 {activeChannelId ? 'chat-card-6' : 'chat-card-7'}"
		>
			{#if activeChannel}
				<div class="inline-box-14">
					<button class="button-4" onclick={goBackToList} aria-label={i18n.back_to_chats()}>
						<HugeiconsIcon icon={ArrowLeft01Icon} class="icon-20" />
					</button>
					<Avatar.Root class="chat-avatar-3">
						{#if activeChannel.image}
							<Avatar.Image src={getPublicUrl(activeChannel.image)} />
						{/if}
						<Avatar.Fallback class="title">{substringFor(activeChannel)}</Avatar.Fallback>
					</Avatar.Root>
					<div class="sized">
						<div class="part-11">{activeChannel.name}</div>
						<div class="fine-print">
							{isGlobal(activeChannel)
								? i18n.everyone_across_catplay()
								: activeChannel.type === 'DIRECT'
									? i18n.direct_message()
									: activeChannel.type === 'GROUP'
										? i18n.count_members({ count: activeChannel.members?.length ?? 0 })
										: activeChannel.type?.replace('_', ' ')}
						</div>
					</div>
					<div class="inline-box-15">
						{#if isGroup(activeChannel) && activeChannel.members?.some((m) => m.id === myUserId)}
							<Button
								size="xs"
								variant="outline"
								class="card-4"
								onclick={() => (showManageGroup = true)}
							>
								<HugeiconsIcon icon={Settings01Icon} class="" />
								<span class="copy-11">{i18n.manage()}</span>
							</Button>
							<Button
								size="xs"
								variant="ghost"
								class="chat-button-8"
								disabled={groupActionPending}
								onclick={leaveGroup}
							>
								<HugeiconsIcon icon={UserRemove01Icon} class="" />
								<span class="copy-11">{i18n.leave()}</span>
							</Button>
						{:else if !isGlobal(activeChannel) && activeChannel.type === 'DIRECT' && activeChannel.id !== null}
							<Button
								size="xs"
								variant="ghost"
								class="chat-button-4"
								disabled={deletingConversation}
								onclick={deleteConversation}
								title={i18n.delete_chat()}
								aria-label={i18n.delete_chat()}
							>
								<HugeiconsIcon icon={Delete01Icon} class="" />
							</Button>
						{/if}
					</div>
				</div>

				<div class="column-9" bind:this={scrollViewport}>
					{#if messages.length === 0}
						<div class="column-10">
							<HugeiconsIcon icon={Message01Icon} class="chat-icon-32" />
							<p>{i18n.no_messages_yet_say_hi()}</p>
						</div>
					{:else}
						{#each messages as msg (msg.id)}
							{@const isMe = msg.senderId === Number($USER_DATA?.id)}
							<div class="chat-inline {isMe ? 'chat-state-2' : 'chat-state-3'}">
								{#if msg.senderId && msg.senderUsername && msg.senderUsername !== 'Unknown'}
									<a
										href={`/user/${msg.senderId}`}
										class="link-2"
										aria-label={i18n.view_senderusername_s_profile({ senderUsername: msg.senderUsername })}
									>
										<Avatar.Root class="chat-avatar-4">
											{#if msg.senderImage}
												<Avatar.Image src={getPublicUrl(msg.senderImage)} />
											{/if}
											<Avatar.Fallback class="copy-3">{msg.senderUsername.charAt(0).toUpperCase()}</Avatar.Fallback>
										</Avatar.Root>
									</a>
								{:else}
									<Avatar.Root class="chat-avatar-5">
										{#if msg.senderImage}
											<Avatar.Image src={getPublicUrl(msg.senderImage)} />
										{/if}
										<Avatar.Fallback class="copy-3">?</Avatar.Fallback>
									</Avatar.Root>
								{/if}
								<div class="chat-column {isMe ? 'chat-state-4' : 'chat-state-5'}">
									<div class="inline-box-16">
										{#if msg.senderId && msg.senderUsername && msg.senderUsername !== 'Unknown'}
											<a href={`/user/${msg.senderId}`} class="link-3">{msg.senderUsername}</a>
										{:else}
											<span>{msg.senderUsername || i18n.unknown()}</span>
										{/if}
										<span>·</span>
										<span>{formatDate(msg.createdAt)}</span>
									</div>
									<div
										class="chat-spaced {isMe
											? 'chat-highlighted-2'
											: 'chat-highlighted-3'}"
									>
										{msg.content}
									</div>
								</div>
							</div>
						{/each}
					{/if}
				</div>

				<div class="box-2">
					<form
						class="inline-box"
						onsubmit={(e) => {
							e.preventDefault();
							sendMessage();
						}}
					>
						<Input
							placeholder={i18n.type_a_message()}
							bind:value={messageInput}
							disabled={sending}
							autocomplete="off"
							class="chat-input-2"
						/>
						<button
							type="submit"
							aria-label={i18n.send_message()}
							disabled={!messageInput.trim() || sending}
							class="button-5"
						>
							<HugeiconsIcon icon={SentIcon} class="icon-16" />
						</button>
					</form>
				</div>
			{:else}
				<div class="column-11">
					<HugeiconsIcon icon={Message01Icon} class="chat-icon-48" />
					<p class="title">{i18n.select_a_conversation_to_start_chatting()}</p>
					<p class="copy-12">
						{i18n.your_friends_automatically_show_up_on()}
					</p>
				</div>
			{/if}
		</Card.Root>
	</div>
</div>

<Dialog.Root bind:open={showCreateGroup}>
	<Dialog.Content class="dialog-content">
		<Dialog.Header>
			<Dialog.Title class="inline-box">
				<HugeiconsIcon icon={UserGroupIcon} class="icon-20" />
				{i18n.new_group_chat()}
			</Dialog.Title>
			<Dialog.Description>
				{i18n.pick_29_friends_to_start_a()}
			</Dialog.Description>
		</Dialog.Header>
		<div class="spaced-5">
			{#if groupFriendOptions.length === 0}
				<p class="note-9">
					{i18n.you_need_at_least_2_friends()}
				</p>
			{:else}
				<div class="column-7">
					{#each groupFriendOptions as friend (friend.id)}
						<button
							class="chat-button-9 {selectedGroupFriends.includes(
								friend.id
							)
								? 'chat-highlighted'
								: 'chat-state'}"
							onclick={() => toggleGroupFriend(friend.id)}
						>
							<Avatar.Root class="chat-avatar-6">
								<Avatar.Fallback class="title">{friend.username?.charAt(0)?.toUpperCase()}</Avatar.Fallback>
							</Avatar.Root>
							<span class="ellipsis-5">@{friend.username}</span>
							<span
								class="chat-center {selectedGroupFriends.includes(
									friend.id
								)
									? 'chat-highlighted-4'
									: 'chat-highlighted-5'}"
							>
								{#if selectedGroupFriends.includes(friend.id)}
									<svg viewBox="0 0 12 12" class="icon-12" fill="none">
										<path
											d="M2.5 6l2.5 2.5 4.5-5"
											stroke="currentColor"
											stroke-width="1.8"
											stroke-linecap="round"
											stroke-linejoin="round"
										/>
									</svg>
								{/if}
							</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>
		<Dialog.Footer>
			<Button
				variant="outline"
				disabled={creatingGroup}
				onclick={() => (showCreateGroup = false)}
			>
				{i18n.cancel()}
			</Button>
<Button
			onclick={createGroup}
			disabled={selectedGroupFriends.length < 2 || selectedGroupFriends.length > 9 || creatingGroup}
			class="chat-button-10"
		>
			<HugeiconsIcon icon={UserGroupIcon} class="" />
			{creatingGroup ? i18n.creating() : i18n.create_group_count({ count: selectedGroupFriends.length })}
		</Button>
	</Dialog.Footer>
</Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={showManageGroup}>
	<Dialog.Content class="dialog-content">
		<Dialog.Header>
			<Dialog.Title class="inline-box">
				<HugeiconsIcon icon={Settings01Icon} class="icon-20" />
				{i18n.manage_group()}
			</Dialog.Title>
			{#if activeChannel?.ownerId === myUserId}
				<Dialog.Description>
					{i18n.youre_the_leader_of_this_group()}
				</Dialog.Description>
			{:else}
				<Dialog.Description>
					{i18n.change_the_group_name_or_picture()}
				</Dialog.Description>
			{/if}
		</Dialog.Header>

		<div class="chat-stack-2">
			<div class="inline-box-2">
				<Avatar.Root class="chat-avatar-7">
					{#if groupImagePreview}
						<Avatar.Image src={groupImagePreview} />
					{:else if activeChannel?.image}
						<Avatar.Image src={getPublicUrl(activeChannel.image)} />
					{/if}
					<Avatar.Fallback class="title">{activeChannel ? substringFor(activeChannel) : '?'}</Avatar.Fallback>
				</Avatar.Root>
				<label class="label-2">
					<HugeiconsIcon icon={Upload01Icon} class="icon-16" />
					{groupImageInput ? i18n.new_image_picked() : i18n.change_group_picture()}
					<input type="file" accept="image/*" class="field" onchange={onGroupImagePicked} />
				</label>
			</div>
			<div class="inline-box">
				<Input bind:value={groupNameInput} placeholder={i18n.group_name()} maxlength={60} class="part" />
				<Button
					onclick={saveGroupSettings}
					disabled={savingGroupSettings || (!groupNameInput.trim() && !groupImageInput)}
					class="card-4"
				>
					{savingGroupSettings ? i18n.saving() : i18n.save()}
				</Button>
			</div>
		</div>

		<div class="column-12">
			{#each activeChannel?.members ?? [] as member (member.id)}
				<div class="inline-box-17">
					<Avatar.Root class="chat-avatar-8">
						{#if member.image}
							<Avatar.Image src={getPublicUrl(member.image)} />
						{/if}
						<Avatar.Fallback class="copy-3"
							>{member.username?.charAt(0)?.toUpperCase() || '?'}</Avatar.Fallback
						>
					</Avatar.Root>
					<div class="ellipsis-3">
						@{member.username}
						{#if member.id === myUserId}
							<span class="fine-print">{i18n.you_2()}</span>
						{:else if member.id === activeChannel?.ownerId}
							<span class="fine-print">{i18n.leader()}</span>
						{/if}
					</div>
					{#if activeChannel?.ownerId === myUserId && member.id !== activeChannel.ownerId}
						<Button
							size="xs"
							variant="ghost"
							class="chat-button-11"
							disabled={transferringLeaderId !== null}
							onclick={() => transferLeadership(member.id)}
							title={i18n.make_this_member_the_group_leader()}
						>
							<HugeiconsIcon icon={CircleArrowDataTransferHorizontalIcon} class="" />
							{transferringLeaderId === member.id ? i18n.transferring() : i18n.make_leader()}
						</Button>
						<Button
							size="xs"
							variant="ghost"
							class="chat-button-12"
							disabled={removingMemberId !== null}
							onclick={() => kickMember(member.id)}
						>
							<HugeiconsIcon icon={UserRemove01Icon} class="" />
							{removingMemberId === member.id ? i18n.removing() : i18n.remove()}
						</Button>
					{/if}
				</div>
			{/each}
		</div>
		<Dialog.Footer class="chat-bar">
			{#if activeChannel?.ownerId === myUserId}
				<div class="inline-box-7">
					<Button
						variant="destructive"
						class="chat-button-13"
						disabled={deletingGroup || !activeChannel}
						onclick={deleteGroup}
					>
						<HugeiconsIcon icon={Delete01Icon} class="" />
						{deletingGroup ? i18n.deleting() : i18n.delete_group()}
					</Button>
					{#if (activeChannel.members?.length ?? 0) > 1}
						<Button
							variant="outline"
							class="chat-button-10"
							disabled={groupActionPending}
							onclick={leaveGroup}
						>
							<HugeiconsIcon icon={UserRemove01Icon} class="" />
							{groupActionPending ? i18n.leaving() : i18n.leave_group()}
						</Button>
					{/if}
				</div>
			{:else}
				<Button
					variant="destructive"
					class="chat-button-10"
					disabled={groupActionPending}
					onclick={leaveGroup}
				>
					<HugeiconsIcon icon={UserRemove01Icon} class="" />
					{groupActionPending ? i18n.leaving() : i18n.leave_group()}
				</Button>
			{/if}
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<style>
	.column-3 {
		width: 100%;
		margin-inline: auto;
		display: flex;
		height: calc(100vh - 80px);
		max-width: 72rem;
		flex-direction: column;
		padding: 0.75rem;
	}

	@media (width >= 40rem) {
		.column-3 {
			max-width: 40rem;
			padding: 1.5rem;
		}
	}

	@media (width >= 48rem) {
		.column-3 {
			max-width: 48rem;
		}
	}

	@media (width >= 64rem) {
		.column-3 {
			max-width: 64rem;
		}
	}

	@media (width >= 80rem) {
		.column-3 {
			max-width: 80rem;
		}
	}

	@media (width >= 96rem) {
		.column-3 {
			max-width: 96rem;
		}
	}

	.bar-7 {
		margin-bottom: 0.75rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	@media (width >= 40rem) {
		.bar-7 {
			margin-bottom: 1rem;
		}
	}

	.inline-box-9 {
		display: flex;
		min-height: 0;
		flex: 1;
		gap: 0.5rem;
	}

	@media (width >= 40rem) {
		.inline-box-9 {
			gap: 1rem;
		}
	}

	:global(.chat-card) {
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}

	:global(.chat-card-4) {
		padding-block: 0;
	}

	.box {
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding: 0.75rem;
	}

	.inline-box-10 {
		margin-bottom: 0.5rem;
		display: flex;
		align-items: center;
		gap: 0.25rem;
		border-radius: 9999px;
		background-color: color-mix(in oklab, var(--muted) 60%, transparent);
		padding: 0.25rem;
	}

	.button-3 {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		border-radius: 9999px;
		padding-block: 0.375rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 500;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	:global(.chat-icon-14) {
		height: 0.875rem;
		width: 0.875rem;
	}

	:global(.chat-icon) {
		pointer-events: none;
		position: absolute;
		top: 50%;
		left: 0.75rem;
		height: 1rem;
		width: 1rem;
		translate: 0 -50%;
		color: var(--muted-foreground);
	}

	:global(.chat-input) {
		border-radius: 9999px;
		background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		padding-left: 2.25rem;
	}

	:global(.chat-button) {
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
		border-radius: 9999px;
	}

	.part-9 {
		flex: 1;
		overflow-y: auto;
	}

	:global(.chat-stack) {
		padding: 1rem;
	}

	:global(:where(.chat-stack > :not(:last-child))) {
		margin-bottom: 0.75rem;
	}

	.placeholder-2 {
		height: 2.75rem;
		width: 2.75rem;
		animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		border-radius: 9999px;
		background-color: var(--muted);
	}

	.placeholder-3 {
		height: 1rem;
		width: 66.6667%;
		animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		border-radius: 0.25rem;
		background-color: var(--muted);
	}

	.placeholder-4 {
		height: 0.75rem;
		width: 33.3333%;
		animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		border-radius: 0.25rem;
		background-color: var(--muted);
	}

	.column-4 {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
		padding: 2rem;
		text-align: center;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(.chat-icon-40) {
		height: 2.5rem;
		width: 2.5rem;
		opacity: 30%;
	}

	.column-5 {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding: 0.5rem;
	}

	:global(.chat-button-2) {
		display: flex;
		width: 100%;
		align-items: center;
		gap: 0.75rem;
		border-radius: var(--radius-xl);
		padding: 0.75rem;
		text-align: left;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	.part-10 {
		position: relative;
		flex-shrink: 0;
	}

	:global(.chat-avatar) {
		height: 2.75rem;
		width: 2.75rem;
		border-style: solid;
		border-width: 1px;
	}

	.overlay {
		position: absolute;
		right: -0.125rem;
		bottom: -0.125rem;
		display: flex;
		height: 1.25rem;
		width: 1.25rem;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		border-style: solid;
		border-width: 2px;
		border-color: var(--background);
		background-color: var(--primary);
	}

	:global(.chat-icon-10) {
		height: 0.625rem;
		width: 0.625rem;
		color: var(--primary-foreground);
	}

	:global(.chat-bar) {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.note-8 {
		flex-shrink: 0;
		font-size: 11px;
		color: var(--muted-foreground);
	}

	.bar-8 {
		margin-top: 0.125rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.center-3 {
		display: flex;
		height: 1.25rem;
		min-width: 1.25rem;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background-color: var(--primary);
		padding-inline: 0.375rem;
		font-size: 10px;
		font-weight: 700;
		color: var(--primary-foreground);
	}

	.column-6 {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding: 0.75rem;
	}

	.inline-box-11 {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		padding-inline: 0.25rem;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.025em;
		color: var(--muted-foreground);
		text-transform: uppercase;
	}

	.column-7 {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.inline-box-12 {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		border-radius: var(--radius-xl);
		padding: 0.5rem;
	}

	@media (hover: hover) {
		.inline-box-12:hover {
			background-color: var(--muted);
		}
	}

	:global(.chat-avatar-2) {
		height: 2.25rem;
		width: 2.25rem;
		flex-shrink: 0;
		border-style: solid;
		border-width: 1px;
	}

	:global(.chat-button-3) {
		flex-shrink: 0;
		background-color: var(--success);
	}

	@media (hover: hover) {
		:global(.chat-button-3:hover) {
			background-color: var(--success);
		}
	}

	:global(.chat-button-4) {
		color: var(--destructive);
	}

	@media (hover: hover) {
		:global(.chat-button-4:hover) {
			color: var(--destructive);
		}
	}

	.inline-box-13 {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		border-radius: var(--radius-xl);
		padding: 0.5rem;
	}

	:global(.chat-button-5) {
		flex-shrink: 0;
		color: var(--destructive);
	}

	@media (hover: hover) {
		:global(.chat-button-5:hover) {
			color: var(--destructive);
		}
	}

	:global(.chat-button-6) {
		height: 1.75rem;
		width: 1.75rem;
		flex-shrink: 0;
	}

	:global(.chat-button-7) {
		height: 1.75rem;
		width: 1.75rem;
		flex-shrink: 0;
		color: var(--destructive);
	}

	@media (hover: hover) {
		:global(.chat-button-7:hover) {
			color: var(--destructive);
		}
	}

	.column-8 {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		padding: 1.5rem;
		text-align: center;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(.chat-card-5) {
		display: flex;
		flex: 1;
		flex-direction: column;
		overflow: hidden;
		padding-block: 0;
	}

	.inline-box-14 {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.5rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding: 0.75rem;
	}

	@media (width >= 40rem) {
		.inline-box-14 {
			gap: 0.75rem;
			padding: 1rem;
		}
	}

	.button-4 {
		margin-left: -0.25rem;
		border-radius: 9999px;
		padding: 0.25rem;
	}

	@media (hover: hover) {
		.button-4:hover {
			background-color: var(--muted);
		}
	}

	:global(.chat-avatar-3) {
		height: 2.5rem;
		width: 2.5rem;
		flex-shrink: 0;
		border-style: solid;
		border-width: 1px;
	}

	.part-11 {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 1rem;
		line-height: 1.5;
		font-weight: 700;
	}

	.inline-box-15 {
		margin-left: auto;
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.25rem;
	}

	@media (width >= 40rem) {
		.inline-box-15 {
			gap: 0.5rem;
		}
	}

	.copy-11 {
		display: none;
	}

	@media (width >= 40rem) {
		.copy-11 {
			display: inline;
		}
	}

	:global(.chat-button-8) {
		gap: 0.25rem;
		color: var(--destructive);
	}

	@media (hover: hover) {
		:global(.chat-button-8:hover) {
			color: var(--destructive);
		}
	}

	.column-9 {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 0.75rem;
		overflow-y: auto;
		padding: 1rem;
	}

	.column-10 {
		margin: auto;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(.chat-icon-32) {
		height: 2rem;
		width: 2rem;
		opacity: 30%;
	}

	:global(.chat-inline) {
		display: flex;
		max-width: 80%;
		gap: 0.625rem;
	}

	.link-2 {
		margin-top: 0.25rem;
		flex-shrink: 0;
	}

	:global(.chat-avatar-4) {
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
	}

	:global(.chat-avatar-5) {
		margin-top: 0.25rem;
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
	}

	:global(.chat-column) {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 0.25rem;
	}

	.inline-box-16 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding-inline: 0.25rem;
		font-size: 11px;
		color: var(--muted-foreground);
	}

	@media (hover: hover) {
		.link-3:hover {
			text-decoration-line: underline;
		}
	}

	:global(.chat-spaced) {
		max-width: 100%;
		border-radius: var(--radius-2xl);
		padding-inline: 0.875rem;
		padding-block: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.625;
		overflow-wrap: break-word;
		white-space: pre-wrap;
		box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
	}

	.box-2 {
		flex-shrink: 0;
		border-top-style: solid;
		border-top-width: 1px;
		padding: 0.75rem;
	}

	:global(.chat-input-2) {
		flex: 1;
		border-radius: 9999px;
	}

	.button-5 {
		display: flex;
		height: 2.25rem;
		width: 2.25rem;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background-color: var(--primary);
		color: var(--primary-foreground);
		box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
		transition-property: opacity;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.button-5:hover {
			opacity: 90%;
		}
	}

	.button-5:disabled {
		pointer-events: none;
		opacity: 40%;
	}

	.column-11 {
		margin: auto;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
		color: var(--muted-foreground);
	}

	:global(.chat-icon-48) {
		height: 3rem;
		width: 3rem;
		opacity: 20%;
	}

	.copy-12 {
		max-width: 20rem;
		text-align: center;
		font-size: 0.75rem;
		line-height: 1.3333;
		opacity: 70%;
	}

	.spaced-5 {
		max-height: 45vh;
		overflow-y: auto;
		padding-inline: 1.5rem;
	}

	.note-9 {
		padding-block: 1.5rem;
		text-align: center;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(.chat-button-9) {
		display: flex;
		width: 100%;
		align-items: center;
		gap: 0.75rem;
		border-radius: var(--radius-xl);
		padding: 0.625rem;
		text-align: left;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	:global(.chat-avatar-6) {
		height: 2.25rem;
		width: 2.25rem;
		border-style: solid;
		border-width: 1px;
	}

	.ellipsis-5 {
		min-width: 0;
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(.chat-center) {
		display: flex;
		height: 1.25rem;
		width: 1.25rem;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
	}

	:global(.chat-button-10) {
		gap: 0.375rem;
	}

	:global(.chat-stack-2) {
		padding-inline: 1.5rem;
		padding-bottom: 0.75rem;
	}

	:global(:where(.chat-stack-2 > :not(:last-child))) {
		margin-bottom: 0.75rem;
	}

	:global(.chat-avatar-7) {
		height: 3rem;
		width: 3rem;
		flex-shrink: 0;
		border-style: solid;
		border-width: 1px;
	}

	.label-2 {
		display: flex;
		flex: 1;
		cursor: pointer;
		align-items: center;
		gap: 0.5rem;
		border-radius: var(--radius);
		border-width: 1px;
		border-style: dashed;
		padding: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	@media (hover: hover) {
		.label-2:hover {
			background-color: var(--muted);
		}
	}

	.field {
		display: none;
	}

	.column-12 {
		display: flex;
		max-height: 45vh;
		flex-direction: column;
		gap: 0.25rem;
		overflow-y: auto;
		padding-inline: 1.5rem;
	}

	.inline-box-17 {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		border-radius: var(--radius-xl);
		padding: 0.5rem;
	}

	@media (hover: hover) {
		.inline-box-17:hover {
			background-color: var(--muted);
		}
	}

	:global(.chat-avatar-8) {
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
		border-style: solid;
		border-width: 1px;
	}

	:global(.chat-button-11) {
		flex-shrink: 0;
		gap: 0.25rem;
		color: var(--warning);
	}

	@media (hover: hover) {
		:global(.chat-button-11:hover) {
			color: var(--warning);
		}
	}

	:global(.chat-button-12) {
		flex-shrink: 0;
		gap: 0.25rem;
		color: var(--destructive);
	}

	:global(.chat-button-13) {
		flex-shrink: 0;
		gap: 0.375rem;
	}

	:global(.chat-card-2) {
		display: none;
	}

	@media (width >= 48rem) {
		:global(.chat-card-2) {
			display: flex;
			width: 340px;
		}
	}

	:global(.chat-card-3) {
		width: 100%;
	}

	@media (width >= 48rem) {
		:global(.chat-card-3) {
			width: 340px;
		}
	}

	.highlighted {
		background-color: var(--primary);
		color: var(--primary-foreground);
		box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
	}

	.state {
		color: var(--muted-foreground);
	}

	@media (hover: hover) {
		.state:hover {
			background-color: var(--muted);
		}
	}

	:global(.chat-highlighted) {
		background-color: color-mix(in oklab, var(--primary) 10%, transparent);
	}

	@media (hover: hover) {
		:global(.chat-state:hover) {
			background-color: var(--muted);
		}
	}

	:global(.chat-card-6) {
		display: flex;
	}

	:global(.chat-card-7) {
		display: none;
	}

	@media (width >= 48rem) {
		:global(.chat-card-7) {
			display: flex;
		}
	}

	:global(.chat-state-2) {
		flex-direction: row-reverse;
		align-self: flex-end;
	}

	:global(.chat-state-3) {
		align-self: flex-start;
	}

	:global(.chat-state-4) {
		align-items: flex-end;
	}

	:global(.chat-state-5) {
		align-items: flex-start;
	}

	:global(.chat-highlighted-2) {
		border-top-right-radius: var(--radius-sm);
		background-color: var(--primary);
		color: var(--primary-foreground);
	}

	:global(.chat-highlighted-3) {
		border-top-left-radius: var(--radius-sm);
		background-color: var(--muted);
	}

	:global(.chat-highlighted-4) {
		border-color: var(--primary);
		background-color: var(--primary);
		color: var(--primary-foreground);
	}

	:global(.chat-highlighted-5) {
		border-color: var(--input);
		color: var(--primary-foreground);
	}
</style>
