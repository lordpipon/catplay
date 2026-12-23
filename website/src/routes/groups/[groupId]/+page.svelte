<script lang="ts">
	import { m as i18n } from '$lib/paraglide/messages';
	import { translateText } from '$lib/i18n';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import { Input } from '$lib/components/ui/input';
	import { Textarea } from '$lib/components/ui/textarea';
	import * as Avatar from '$lib/components/ui/avatar';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Switch } from '$lib/components/ui/switch';
	import { Label } from '$lib/components/ui/label';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Locker01Icon,
		Globe02Icon,
		Delete01Icon,
		Settings01Icon,
		UserAdd01Icon,
		UserRemove01Icon,
		Message01Icon,
		ArrowLeft01Icon
	} from '@hugeicons/core-free-icons';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { USER_DATA } from '$lib/stores/user-data';
	import { formatValue, getPublicUrl, formatDate } from '$lib/utils';
	import { fetchPortfolioSummary } from '$lib/stores/portfolio-data';

	let { data } = $props();
	let group = $state(data.group);
	let activeTab = $state('wall');

	let members = $state<any[]>([]);
	let wallPosts = $state<any[]>([]);
	let treasury = $state<{ treasuryBalance: string; transactions: any[] } | null>(null);
	let requests = $state<any[]>([]);
	let membersLoaded = $state(false);
	let wallLoaded = $state(false);
	let treasuryLoaded = $state(false);
	let requestsLoaded = $state(false);

	let wallContent = $state('');
	let postingWall = $state(false);
	let depositAmount = $state('');
	let withdrawAmount = $state('');
	let depositNote = $state('');
	let withdrawNote = $state('');
	let treasuryLoading = $state(false);

	let settingsOpen = $state(false);
	let settingsDesc = $state(group.description || '');
	let settingsPublic = $state(group.isPublic);
	let savingSettings = $state(false);

	let deleteOpen = $state(false);
	let deleting = $state(false);

	const isOwner = $derived(group.memberRole === 'owner');
	const isAdmin = $derived(group.memberRole === 'admin' || group.memberRole === 'owner');
	const isMember = $derived(!!group.memberRole);

	onMount(() => {
		loadWall();
	});

	async function reload() {
		const r = await fetch(`/api/groups/${group.id}`);
		if (r.ok) group = await r.json();
	}

	async function loadMembers() {
		if (membersLoaded) return;
		const r = await fetch(`/api/groups/${group.id}/members`);
		if (r.ok) {
			const d = await r.json();
			members = d.members;
		}
		membersLoaded = true;
	}

	async function loadWall() {
		if (wallLoaded) return;
		const r = await fetch(`/api/groups/${group.id}/wall`);
		if (r.ok) {
			const d = await r.json();
			wallPosts = d.posts;
		}
		wallLoaded = true;
	}

	async function loadTreasury() {
		if (treasuryLoaded) return;
		const r = await fetch(`/api/groups/${group.id}/treasury`);
		if (r.ok) {
			treasury = await r.json();
		}
		treasuryLoaded = true;
	}

	async function loadRequests() {
		if (requestsLoaded) return;
		const r = await fetch(`/api/groups/${group.id}/requests`);
		if (r.ok) {
			const d = await r.json();
			requests = d.requests;
		}
		requestsLoaded = true;
	}

	function switchTab(tab: string) {
		activeTab = tab;
		if (tab === 'members') loadMembers();
		if (tab === 'treasury') loadTreasury();
		if (tab === 'requests' && isAdmin) loadRequests();
		if (tab === 'wall') loadWall();
	}

	async function joinOrRequest() {
		const r = await fetch(`/api/groups/${group.id}/members`, { method: 'POST' });
		const d = await r.json();
		if (!r.ok) {
			toast.error(translateText(d.message || i18n.failed()));
			return;
		}
		if (d.joined) {
			toast.success(i18n.joined_group());
			await reload();
			membersLoaded = false;
			loadMembers();
		} else if (d.requested) {
			toast.success(i18n.join_request_sent());
		}
	}

	async function leaveGroup() {
		const r = await fetch(`/api/groups/${group.id}/members`, { method: 'DELETE' });
		const d = await r.json();
		if (!r.ok) {
			toast.error(translateText(d.message || i18n.failed()));
			return;
		}
		toast.success(i18n.left_group());
		goto('/groups');
	}

	async function postWall() {
		if (!wallContent.trim()) return;
		postingWall = true;
		try {
			const r = await fetch(`/api/groups/${group.id}/wall`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ content: wallContent })
			});
			const d = await r.json();
			if (!r.ok) {
				toast.error(translateText(d.message || i18n.failed()));
				return;
			}
			wallPosts = [d.post, ...wallPosts];
			wallContent = '';
		} finally {
			postingWall = false;
		}
	}

	async function deletePost(postId: number) {
		const r = await fetch(`/api/groups/${group.id}/wall?postId=${postId}`, { method: 'DELETE' });
		if (!r.ok) {
			toast.error(i18n.failed_to_delete());
			return;
		}
		wallPosts = wallPosts.filter((p) => p.id !== postId);
	}

	async function kickMember(userId: number) {
		const r = await fetch(`/api/groups/${group.id}/members/${userId}`, { method: 'DELETE' });
		const d = await r.json();
		if (!r.ok) {
			toast.error(translateText(d.message || i18n.failed()));
			return;
		}
		members = members.filter((m) => m.userId !== userId);
		toast.success(i18n.member_kicked());
	}

	async function changeRole(userId: number, newRole: string) {
		const r = await fetch(`/api/groups/${group.id}/members/${userId}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ role: newRole })
		});
		const d = await r.json();
		if (!r.ok) {
			toast.error(translateText(d.message || i18n.failed()));
			return;
		}
		members = members.map((m) => (m.userId === userId ? { ...m, role: newRole } : m));
		toast.success(i18n.role_updated());
	}

	async function handleRequest(requestId: number, action: 'accept' | 'deny') {
		const r = await fetch(`/api/groups/${group.id}/requests`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ requestId, action })
		});
		const d = await r.json();
		if (!r.ok) {
			toast.error(translateText(d.message || i18n.failed()));
			return;
		}
		requests = requests.filter((req) => req.id !== requestId);
		if (action === 'accept') {
			toast.success(i18n.request_accepted());
			membersLoaded = false;
			loadMembers();
			await reload();
		} else toast.success(i18n.request_denied());
	}

	async function doDeposit() {
		const amount = Number(depositAmount);
		if (!amount || amount <= 0) {
			toast.error(i18n.invalid_amount());
			return;
		}
		treasuryLoading = true;
		try {
			const r = await fetch(`/api/groups/${group.id}/treasury`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ type: 'deposit', amount, note: depositNote || null })
			});
			const d = await r.json();
			if (!r.ok) {
				toast.error(translateText(d.message || i18n.failed()));
				return;
			}
			toast.success(i18n.deposited_amount({ amount: formatValue(amount) }));
			depositAmount = '';
			depositNote = '';
			treasury = null;
			treasuryLoaded = false;
			loadTreasury();
			await reload();
			fetchPortfolioSummary();
		} finally {
			treasuryLoading = false;
		}
	}

	async function doWithdraw() {
		const amount = Number(withdrawAmount);
		if (!amount || amount <= 0) {
			toast.error(i18n.invalid_amount());
			return;
		}
		treasuryLoading = true;
		try {
			const r = await fetch(`/api/groups/${group.id}/treasury`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ type: 'withdraw', amount, note: withdrawNote || null })
			});
			const d = await r.json();
			if (!r.ok) {
				toast.error(translateText(d.message || i18n.failed()));
				return;
			}
			toast.success(i18n.withdrew_amount({ amount: formatValue(amount) }));
			withdrawAmount = '';
			withdrawNote = '';
			treasury = null;
			treasuryLoaded = false;
			loadTreasury();
			await reload();
			fetchPortfolioSummary();
		} finally {
			treasuryLoading = false;
		}
	}

	async function saveSettings() {
		savingSettings = true;
		try {
			const r = await fetch(`/api/groups/${group.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ description: settingsDesc, isPublic: settingsPublic })
			});
			const d = await r.json();
			if (!r.ok) {
				toast.error(translateText(d.message || i18n.failed()));
				return;
			}
			toast.success(i18n.settings_saved());
			settingsOpen = false;
			await reload();
		} finally {
			savingSettings = false;
		}
	}

	async function deleteGroup() {
		deleting = true;
		try {
			const r = await fetch(`/api/groups/${group.id}`, { method: 'DELETE' });
			const d = await r.json();
			if (!r.ok) {
				toast.error(translateText(d.message || i18n.failed()));
				return;
			}
			toast.success(i18n.group_deleted());
			goto('/groups');
		} finally {
			deleting = false;
		}
	}

	const tabs = [
		{ id: 'wall', label: i18n.wall() },
		{ id: 'members', label: i18n.members() },
		{ id: 'treasury', label: i18n.treasury() },
		...(isAdmin ? [{ id: 'requests', label: i18n.requests() }] : [])
	];
</script>

<Dialog.Root bind:open={settingsOpen}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>{i18n.group_settings()}</Dialog.Title>
		</Dialog.Header>
		<div class="card-content-2">
			<div class="stack-2">
				<Label>{i18n.description()}</Label>
				<Textarea bind:value={settingsDesc} maxlength={500} rows={3} />
			</div>
			<div class="bar-6">
				<div>
					<p class="user-name">{i18n.public_group()}</p>
					<p class="fine-print">{i18n.anyone_can_join_without_approval()}</p>
				</div>
				<Switch aria-label={i18n.public_group()} bind:checked={settingsPublic} />
			</div>
		</div>
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (settingsOpen = false)}>{i18n.cancel()}</Button>
			<Button onclick={saveSettings} disabled={savingSettings}
				>{savingSettings ? i18n.saving() : i18n.save()}</Button
			>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={deleteOpen}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title class="tone-down">{i18n.delete_group_2()}</Dialog.Title>
			<Dialog.Description
				>{i18n.this_is_permanent_treasury_funds_will()}</Dialog.Description
			>
		</Dialog.Header>
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (deleteOpen = false)}>{i18n.cancel()}</Button>
			<Button variant="destructive" onclick={deleteGroup} disabled={deleting}>
				{deleting ? i18n.deleting() : i18n.delete()}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<div class="page">
	<Button variant="ghost" size="sm" onclick={() => goto('/groups')} class="card-3">
		<HugeiconsIcon icon={ArrowLeft01Icon} class="" />
		{i18n.back_to_groups()}
	</Button>

	<Card.Root class="card-2">
		<Card.Content>
			<div class="column-3">
				<div class="inline-box-8">
					<div
						class="center-3"
					>
						{group.name.charAt(0).toUpperCase()}
					</div>
					<div>
						<div class="inline-box-9">
							<h1>{group.name}</h1>
							<Badge variant={group.isPublic ? 'outline' : 'secondary'} class="copy-3">
								<HugeiconsIcon
									icon={group.isPublic ? Globe02Icon : Locker01Icon}
									class="icon-2"
								/>
								{group.isPublic ? i18n.public() : i18n.private()}
							</Badge>
						</div>
						{#if group.description}<p class="note-8">
								{group.description}
							</p>{/if}
						<div class="inline-box-10">
							<span>{i18n.membercount_members({ memberCount: group.memberCount })}</span>
							{#if isMember}<span>{i18n.treasury_treasurybalance({ treasuryBalance: formatValue(Number(group.treasuryBalance)) })}</span>{/if}
							{#if group.ownerName}<span>{i18n.owner_ownername({ ownerName: group.ownerName })}</span>{/if}
						</div>
					</div>
				</div>

				<div class="inline-box-7">
					{#if $USER_DATA}
						{#if isMember}
							{#if isOwner}
								<Button
									variant="outline"
									size="sm"
									onclick={() => {
										settingsDesc = group.description || '';
										settingsPublic = group.isPublic;
										settingsOpen = true;
									}}
								>
									<HugeiconsIcon icon={Settings01Icon} class="" />
									{i18n.settings()}
								</Button>
								<Button variant="destructive" size="sm" onclick={() => (deleteOpen = true)}>
									<HugeiconsIcon icon={Delete01Icon} class="" />
									{i18n.delete()}
								</Button>
							{:else}
								<Button variant="outline" size="sm" onclick={leaveGroup}>
									<HugeiconsIcon icon={UserRemove01Icon} class="" />
									{i18n.leave()}
								</Button>
							{/if}
							{#if group.memberRole}
								<Badge variant="secondary" class="groups-group-id-badge">{group.memberRole}</Badge>
							{/if}
						{:else}
							<Button size="sm" onclick={joinOrRequest}>
								<HugeiconsIcon icon={UserAdd01Icon} class="" />
								{group.isPublic ? i18n.join() : i18n.request_to_join()}
							</Button>
						{/if}
					{/if}
				</div>
			</div>
		</Card.Content>
	</Card.Root>

	<div class="inline-box-11">
		{#each tabs as tab}
			<button
				onclick={() => switchTab(tab.id)}
				class="button-3 {activeTab === tab.id
					? 'highlighted'
					: 'state'}"
			>
				{tab.label}
			</button>
		{/each}
	</div>

	{#if activeTab === 'wall'}
		<div class="card-content-2">
			{#if isMember}
				<Card.Root>
					<Card.Content>
						<Textarea
							bind:value={wallContent}
							placeholder={i18n.post_something_on_the_wall()}
							maxlength={500}
							rows={2}
						/>
						<div class="bar-7">
							<span class="fine-print">{wallContent.length}/500</span>
							<Button size="sm" onclick={postWall} disabled={postingWall || !wallContent.trim()}>
								{postingWall ? i18n.posting() : i18n.post()}
							</Button>
						</div>
					</Card.Content>
				</Card.Root>
			{/if}
			{#if !wallLoaded}
				{#each Array(3) as _}<Skeleton class="groups-group-id-skeleton" />{/each}
			{:else if wallPosts.length === 0}
				<div class="column-4">
					<HugeiconsIcon icon={Message01Icon} class="groups-group-id-icon" />
					<p class="tone-muted">{i18n.no_posts_yet()}</p>
				</div>
			{:else}
				{#each wallPosts as post}
					<Card.Root>
						<Card.Content>
							<div class="bar-4">
								<div class="inline-box-12">
									<Avatar.Root class="groups-group-id-avatar">
										<Avatar.Image src={getPublicUrl(post.userImage)} alt={post.userName} />
										<Avatar.Fallback class="copy-3"
											>{(post.userName || '?').charAt(0)}</Avatar.Fallback
										>
									</Avatar.Root>
									<div>
										<button
											class="button-4"
											onclick={() => goto(`/user/${post.username}`)}
										>
											{post.userName || i18n.deleted_user()}
										</button>
										<p class="copy-11">{post.content}</p>
										<p class="fine-print-3">{formatDate(post.createdAt)}</p>
									</div>
								</div>
								{#if $USER_DATA && (post.userId === Number($USER_DATA.id) || isAdmin)}
									<Button aria-label={i18n.delete()}
										variant="ghost"
										size="sm"
										class="groups-group-id-button"
										onclick={() => deletePost(post.id)}
									>
										<HugeiconsIcon icon={Delete01Icon} class="" />
									</Button>
								{/if}
							</div>
						</Card.Content>
					</Card.Root>
				{/each}
			{/if}
		</div>
	{/if}

	{#if activeTab === 'members'}
		<div class="stack">
			{#if !membersLoaded}
				{#each Array(5) as _}<Skeleton class="groups-group-id-skeleton-2" />{/each}
			{:else}
				{#each members as member}
					<Card.Root>
						<Card.Content class="bar">
							<button
								class="inline-box-2"
								onclick={() => goto(`/user/${member.username}`)}
							>
								<Avatar.Root class="groups-group-id-avatar-2">
									<Avatar.Image src={getPublicUrl(member.image)} alt={member.name} />
									<Avatar.Fallback class="copy-3">{member.name.charAt(0)}</Avatar.Fallback>
								</Avatar.Root>
								<div class="part-9">
									<p class="button-4">{member.name}</p>
									<p class="fine-print">@{member.username}</p>
								</div>
							</button>
							<div class="inline-box">
								<Badge
									variant={member.role === 'owner'
										? 'default'
										: member.role === 'admin'
											? 'secondary'
											: 'outline'}
									class="groups-group-id-badge-2"
								>
									{member.role}
								</Badge>
								{#if isAdmin && member.userId !== Number($USER_DATA?.id) && member.role !== 'owner'}
									{#if isOwner}
										{#if member.role === 'member'}
											<Button
												variant="ghost"
												size="sm"
												class="groups-group-id-button-2"
												onclick={() => changeRole(member.userId, 'admin')}>{i18n.promote()}</Button
											>
										{:else if member.role === 'admin'}
											<Button
												variant="ghost"
												size="sm"
												class="groups-group-id-button-2"
												onclick={() => changeRole(member.userId, 'member')}>{i18n.demote()}</Button
											>
										{/if}
									{/if}
									{#if member.role === 'member' || (isOwner && member.role === 'admin')}
										<Button aria-label={i18n.remove()}
											variant="ghost"
											size="sm"
											class="groups-group-id-button"
											onclick={() => kickMember(member.userId)}
										>
											<HugeiconsIcon icon={UserRemove01Icon} class="" />
										</Button>
									{/if}
								{/if}
							</div>
						</Card.Content>
					</Card.Root>
				{/each}
			{/if}
		</div>
	{/if}

	{#if activeTab === 'treasury' && isMember}
		<div class="grid-box-5">
			<Card.Root>
				<Card.Header>
					<Card.Title>{i18n.treasury()}</Card.Title>
				</Card.Header>
				<Card.Content class="card-content-2">
					<div class="box">
						<p class="note">{i18n.balance()}</p>
						<p class="figure-4">{formatValue(Number(group.treasuryBalance))}</p>
					</div>
					<div class="stack">
						<Label>{i18n.deposit()}</Label>
						<div class="inline-box-3">
							<Input
								type="number"
								bind:value={depositAmount}
								placeholder={i18n.amount_2()}
								min="0.01"
								step="0.01"
							/>
							<Input bind:value={depositNote} placeholder={i18n.note_optional()} maxlength={200} />
						</div>
						<Button class="button" onclick={doDeposit} disabled={treasuryLoading || !depositAmount}>
							{treasuryLoading ? i18n.processing() : i18n.deposit()}
						</Button>
					</div>
					{#if isAdmin}
						<div class="stack">
							<Label>{i18n.withdraw()}</Label>
							<div class="inline-box-3">
								<Input
									type="number"
									bind:value={withdrawAmount}
									placeholder={i18n.amount_2()}
									min="0.01"
									step="0.01"
								/>
								<Input bind:value={withdrawNote} placeholder={i18n.note_optional()} maxlength={200} />
							</div>
							<Button
								variant="outline"
								class="button"
								onclick={doWithdraw}
								disabled={treasuryLoading || !withdrawAmount}
							>
								{treasuryLoading ? i18n.processing() : i18n.withdraw()}
							</Button>
						</div>
					{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{i18n.recent_transactions()}</Card.Title>
				</Card.Header>
				<Card.Content>
					{#if !treasuryLoaded}
						{#each Array(4) as _}<Skeleton class="groups-group-id-skeleton-3" />{/each}
					{:else if !treasury || treasury.transactions.length === 0}
						<p class="note">{i18n.no_transactions_yet()}</p>
					{:else}
						<div class="stack">
							{#each treasury.transactions as tx}
								<div class="bar-8">
									<div>
										<span class={tx.type === 'deposit' ? 'tone-up-2' : 'tone-down-2'}>
											{tx.type === 'deposit' ? '+' : '-'}{formatValue(Number(tx.amount))}
										</span>
										{#if tx.username}<span class="note-9">{i18n.by_username({ username: tx.username })}</span
											>{/if}
										{#if tx.note}<p class="fine-print-6">{tx.note}</p>{/if}
									</div>
									<span class="fine-print">{formatDate(tx.createdAt)}</span>
								</div>
							{/each}
						</div>
					{/if}
				</Card.Content>
			</Card.Root>
		</div>
	{/if}

	{#if activeTab === 'requests' && isAdmin}
		<div class="stack">
			{#if !requestsLoaded}
				{#each Array(3) as _}<Skeleton class="groups-group-id-skeleton-2" />{/each}
			{:else if requests.length === 0}
				<div class="column-4">
					<p class="tone-muted">{i18n.no_pending_join_requests()}</p>
				</div>
			{:else}
				{#each requests as req}
					<Card.Root>
						<Card.Content class="bar">
							<button class="inline-box-2" onclick={() => goto(`/user/${req.username}`)}>
								<Avatar.Root class="groups-group-id-avatar-2">
									<Avatar.Image src={getPublicUrl(req.image)} alt={req.name} />
									<Avatar.Fallback class="copy-3">{req.name.charAt(0)}</Avatar.Fallback>
								</Avatar.Root>
								<div class="part-9">
									<p class="button-4">{req.name}</p>
									<p class="fine-print">
										@{req.username} · {formatDate(req.createdAt)}
									</p>
								</div>
							</button>
							<div class="inline-box-3">
								<Button size="sm" onclick={() => handleRequest(req.id, 'accept')}>{i18n.accept()}</Button>
								<Button variant="outline" size="sm" onclick={() => handleRequest(req.id, 'deny')}
									>{i18n.deny()}</Button
								>
							</div>
						</Card.Content>
					</Card.Root>
				{/each}
			{/if}
		</div>
	{/if}
</div>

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
			justify-content: space-between;
		}
	}

	.center-3 {
		display: flex;
		height: 4rem;
		width: 4rem;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background-color: color-mix(in oklab, var(--primary) 10%, transparent);
		font-size: 1.875rem;
		line-height: 1.2;
	}

	.inline-box-9 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.note-8 {
		margin-top: 0.25rem;
		color: var(--muted-foreground);
	}

	.inline-box-10 {
		margin-top: 0.5rem;
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(.groups-group-id-badge) {
		text-transform: capitalize;
	}

	.inline-box-11 {
		margin-bottom: 1rem;
		display: flex;
		gap: 0.5rem;
		overflow-x: auto;
	}

	.button-3 {
		border-radius: var(--radius-md);
		padding-inline: 1rem;
		padding-block: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	.bar-7 {
		margin-top: 0.5rem;
		display: flex;
		justify-content: space-between;
	}

	:global(.groups-group-id-skeleton) {
		height: 5rem;
		border-radius: var(--radius-xl);
	}

	.column-4 {
		display: flex;
		height: 10rem;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		text-align: center;
	}

	:global(.groups-group-id-icon) {
		height: 2.5rem;
		width: 2.5rem;
		color: color-mix(in oklab, var(--muted-foreground) 40%, transparent);
	}

	.inline-box-12 {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
	}

	:global(.groups-group-id-avatar) {
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
	}

	.button-4 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
	}

	@media (hover: hover) {
		.button-4:hover {
			text-decoration-line: underline;
		}
	}

	.copy-11 {
		margin-top: 0.25rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(.groups-group-id-button) {
		height: 1.75rem;
		width: 1.75rem;
		padding: 0;
		color: var(--destructive);
	}

	:global(.groups-group-id-skeleton-2) {
		height: 3.5rem;
		border-radius: var(--radius-xl);
	}

	:global(.groups-group-id-avatar-2) {
		height: 2rem;
		width: 2rem;
	}

	.part-9 {
		text-align: left;
	}

	:global(.groups-group-id-badge-2) {
		font-size: 0.75rem;
		line-height: 1.3333;
		text-transform: capitalize;
	}

	:global(.groups-group-id-button-2) {
		height: 1.75rem;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.grid-box-5 {
		display: grid;
		gap: 1rem;
	}

	@media (width >= 64rem) {
		.grid-box-5 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	.box {
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding: 1rem;
		text-align: center;
	}

	.figure-4 {
		font-size: 1.875rem;
		line-height: 1.2;
		font-weight: 700;
	}

	:global(.groups-group-id-skeleton-3) {
		margin-bottom: 0.5rem;
		height: 2.5rem;
		border-radius: 0.25rem;
	}

	.bar-8 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.note-9 {
		margin-left: 0.25rem;
		color: var(--muted-foreground);
	}

	.fine-print-6 {
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
		font-style: italic;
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

	.tone-up-2 {
		color: var(--success);
	}

	.tone-down-2 {
		color: var(--destructive);
	}
</style>
