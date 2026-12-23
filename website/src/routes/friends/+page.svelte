<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { translateText } from '$lib/i18n';
	import { onMount } from 'svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import SEO from '$lib/components/self/SEO.svelte';
	import { toast } from 'svelte-sonner';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { UserAdd01Icon, UserCheck01Icon, Cancel01Icon, Message01Icon } from '@hugeicons/core-free-icons';
	import { USER_DATA } from '$lib/stores/user-data';
	import { goto } from '$app/navigation';
	import { getPublicUrl } from '$lib/utils';

	interface Friend {
		id: number; requesterId: number; addresseeId: number; status: string;
		requesterName: string; requesterUsername: string; requesterImage: string | null;
		addresseeName: string; addresseeUsername: string; addresseeImage: string | null;
	}

	let friends = $state<Friend[]>([]);
	let loading = $state(true);
	let addUsername = $state('');
	let adding = $state(false);
	let activeTab = $state<'friends'|'pending'>('friends');

	const myId = $derived(Number($USER_DATA?.id));

	let accepted = $derived(friends.filter(f => f.status === 'accepted'));
	let incoming = $derived(friends.filter(f => f.status === 'pending' && f.addresseeId === myId));
	let outgoing = $derived(friends.filter(f => f.status === 'pending' && f.requesterId === myId));

	function getFriendUser(f: Friend) {
		// "other" is the user who is NOT me
		const otherIsRequester = f.requesterId !== myId;
		return otherIsRequester
			? { id: f.requesterId, name: f.requesterName, username: f.requesterUsername, image: f.requesterImage }
			: { id: f.addresseeId, name: f.addresseeName, username: f.addresseeUsername, image: f.addresseeImage };
	}

	onMount(async () => {
		if (!$USER_DATA) { goto('/'); return; }
		await loadFriends();
		loading = false;
	});

	async function loadFriends() {
		const res = await fetch('/api/friends');
		if (res.ok) {
			try { friends = await res.json(); } catch { friends = []; }
		}
	}

	async function sendRequest() {
		if (!addUsername.trim()) return;
		adding = true;
		try {
			// Look up user by username
			const res = await fetch(`/api/user/lookup?username=${encodeURIComponent(addUsername.trim())}`);
			if (!res.ok) { toast.error(m.user_not_found()); return; }
			const target = await res.json();
			const r = await fetch('/api/friends', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ targetUserId: target.id, action: 'send' })
			});
			const d = await r.json();
			if (!r.ok) { toast.error(translateText(d.error || m.failed())); return; }
			toast.success(m.friend_request_sent());
			addUsername = '';
			await loadFriends();
		} finally { adding = false; }
	}

	async function respond(f: Friend, action: 'accept'|'decline'|'remove') {
		const otherId = f.requesterId === myId ? f.addresseeId : f.requesterId;
		const r = await fetch('/api/friends', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ targetUserId: otherId, action })
		});
		if (r.ok) { toast.success(translateText(action === 'accept' ? m.friend_added() : m.removed())); await loadFriends(); }
		else toast.error(m.failed());
	}

	function removeFriend(f: Friend) {
		if (!confirm(m.remove_this_friend_your_old_messages())) return;
		respond(f, 'remove');
	}
</script>

<SEO title={m.friends_catplay()} description="Manage your friends and messages." />

<div class="page page-narrow card-content-3">
	<div class="inline-box-2">
		<h1>{m.friends()}</h1>
	</div>

	<Card.Root>
		<Card.Content>
			<div class="inline-box-3">
				<Input bind:value={addUsername} placeholder={m.add_friend_by_username()} onkeydown={(e) => e.key === 'Enter' && sendRequest()} />
				<Button onclick={sendRequest} disabled={adding || !addUsername.trim()}>
					<HugeiconsIcon icon={UserAdd01Icon} class="icon-2" />
					{m.add()}
				</Button>
			</div>
		</Card.Content>
	</Card.Root>

	<div class="inline-box-9">
		{#each [['friends', m.friends_count({ count: accepted.length })], ['pending', m.pending_count({ count: incoming.length + outgoing.length })]] as [tab, label]}
			<button
				onclick={() => activeTab = tab as any}
				class="button-3 {activeTab === tab ? 'highlighted' : 'state'}"
			>{label}</button>
		{/each}
	</div>

	{#if loading}
		<Card.Root><Card.Content class="friends-card-content">{m.loading()}</Card.Content></Card.Root>
	{:else if activeTab === 'friends'}
		{#if accepted.length === 0}
			<Card.Root><Card.Content class="friends-card-content">{m.no_friends_yet_add_someone()}</Card.Content></Card.Root>
		{:else}
			<div class="stack">
				{#each accepted as f}
					{@const other = getFriendUser(f)}
					<Card.Root>
						<Card.Content class="friends-card-content-2">
							<Avatar.Root class="friends-avatar">
								<Avatar.Image src={getPublicUrl(other.image)} alt={other.name} />
								<Avatar.Fallback>{other.name?.[0]}</Avatar.Fallback>
							</Avatar.Root>
							<div class="sized">
								<p class="ellipsis">{other.name}</p>
								<p class="fine-print-2">@{other.username}</p>
							</div>
							<Button
								size="xs"
								variant="outline"
								title={m.message()}
								onclick={() => goto(`/chat?user=${other.id}`)}
							>
								<HugeiconsIcon icon={Message01Icon} class="" />
							</Button>
							<Button aria-label={m.remove_friend()}
								size="xs"
								variant="ghost"
								class="friends-button"
								onclick={() => removeFriend(f)}
							>
								<HugeiconsIcon icon={Cancel01Icon} class="" />
							</Button>
						</Card.Content>
					</Card.Root>
				{/each}
			</div>
		{/if}

	{:else if activeTab === 'pending'}
		<div class="card-content-2">
			{#if incoming.length > 0}
				<h3 class="title-3">{m.incoming_requests()}</h3>
				{#each incoming as f}
					{@const other = getFriendUser(f)}
					<Card.Root>
						<Card.Content class="friends-card-content-2">
							<Avatar.Root class="friends-avatar">
								<Avatar.Image src={getPublicUrl(other.image)} />
								<Avatar.Fallback>{other.name?.[0]}</Avatar.Fallback>
							</Avatar.Root>
							<div class="sized">
								<p class="ellipsis">{other.name}</p>
								<p class="fine-print-2">@{other.username}</p>
							</div>
							<Button
								size="xs"
								class="friends-button-2"
								onclick={() => respond(f, 'accept')}
							>
								<HugeiconsIcon icon={UserCheck01Icon} class="icon-2" />{m.accept()}
							</Button>
							<Button aria-label={m.decline()}
								size="xs"
								variant="ghost"
								class="tone-down"
								onclick={() => respond(f, 'decline')}
							>
								<HugeiconsIcon icon={Cancel01Icon} class="" />
							</Button>
						</Card.Content>
					</Card.Root>
				{/each}
			{/if}
			{#if outgoing.length > 0}
				<h3 class="title-3">{m.sent_requests()}</h3>
				{#each outgoing as f}
					{@const other = getFriendUser(f)}
					<Card.Root>
						<Card.Content class="friends-card-content-2">
							<Avatar.Root class="friends-avatar">
								<Avatar.Image src={getPublicUrl(other.image)} />
								<Avatar.Fallback>{other.name?.[0]}</Avatar.Fallback>
							</Avatar.Root>
							<div class="sized">
								<p class="ellipsis">{other.name}</p>
								<p class="fine-print-2">{m.username_waiting_for_response({ username: other.username })}</p>
							</div>
							<Button aria-label={m.decline()}
								size="xs"
								variant="ghost"
								class="tone-down"
								onclick={() => respond(f, 'remove')}
							>
								{m.cancel()}
							</Button>
						</Card.Content>
					</Card.Root>
				{/each}
			{/if}
			{#if incoming.length === 0 && outgoing.length === 0}
				<Card.Root><Card.Content class="friends-card-content">{m.no_pending_requests()}</Card.Content></Card.Root>
			{/if}
		</div>
	{/if}
</div>

<style>
	.inline-box-9 {
		display: flex;
		gap: 0.5rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding-bottom: 0.5rem;
	}

	.button-3 {
		border-radius: var(--radius-md);
		padding-inline: 0.75rem;
		padding-block: 0.375rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	:global(.friends-card-content) {
		padding: 2rem;
		text-align: center;
		color: var(--muted-foreground);
	}

	:global(.friends-card-content-2) {
		display: flex;
		align-items: center;
		gap: 0.625rem;
	}

	:global(.friends-avatar) {
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
	}

	:global(.friends-button) {
		color: var(--destructive);
	}

	@media (hover: hover) {
		:global(.friends-button:hover) {
			color: var(--destructive);
		}
	}

	.title-3 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		color: var(--muted-foreground);
	}

	:global(.friends-button-2) {
		background-color: var(--success);
	}

	@media (hover: hover) {
		:global(.friends-button-2:hover) {
			background-color: var(--success);
		}
	}

	.highlighted {
		background-color: var(--primary);
		color: var(--primary-foreground);
	}

	.state {
		color: var(--muted-foreground);
	}

	@media (hover: hover) {
		.state:hover {
			background-color: var(--muted);
		}
	}
</style>
