<script lang="ts">
	import { onMount } from 'svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Textarea } from '$lib/components/ui/textarea';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { UserCheck01Icon, Cancel01Icon } from '@hugeicons/core-free-icons';
	import { toast } from 'svelte-sonner';

	interface BannedUser {
		id: number;
		name: string;
		username: string;
		banReason: string;
		banExpires?: string | null;
	}

	let bannedUsers = $state<BannedUser[]>([]);
	let loading = $state(true);
	let actionLoading = $state(false);
	let banDialogOpen = $state(false);
	let usernameToAction = $state('');
	let banReason = $state('');
	let banDuration = $state('0');

	async function loadBannedUsers() {
		loading = true;
		try {
			const response = await fetch('/api/admin/users/banned-list');
			if (response.ok) {
				bannedUsers = await response.json();
			}
		} catch (e) {
			toast.error('Failed to load banned users');
		} finally {
			loading = false;
		}
	}

	async function banUser() {
		if (!usernameToAction.trim() || !banReason.trim()) return;

		actionLoading = true;
		try {
			const response = await fetch('/api/admin/users/ban', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					username: usernameToAction.trim(),
					reason: banReason.trim(),
					durationSeconds: Number(banDuration)
				})
			});

			if (response.ok) {
				toast.success('User banned successfully');
				await loadBannedUsers();
				banDialogOpen = false;
				usernameToAction = '';
				banReason = '';
			} else {
				const error = await response.json();
				toast.error(error.message || 'Failed to ban user');
			}
		} catch (e) {
			toast.error('Failed to ban user');
		} finally {
			actionLoading = false;
		}
	}

	async function unbanUser(userId: number) {
		actionLoading = true;
		try {
			const response = await fetch('/api/admin/users/unban', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ userId })
			});

			if (response.ok) {
				toast.success('User unbanned successfully');
				await loadBannedUsers();
			} else {
				const error = await response.json();
				toast.error(error.message || 'Failed to unban user');
			}
		} catch (e) {
			toast.error('Failed to unban user');
		} finally {
			actionLoading = false;
		}
	}

	function openBanDialog() {
		usernameToAction = '';
		banReason = '';
		banDuration = '0';
		banDialogOpen = true;
	}

	onMount(() => {
		loadBannedUsers();
	});
</script>

<div class="page page-narrow">
	<Card.Root>
		<Card.Header class="admin-users-card-header">
			<Card.Title>Banned Users ({bannedUsers.length})</Card.Title>
			<Button onclick={openBanDialog}>
				<HugeiconsIcon icon={Cancel01Icon} class="" />
				Ban User
			</Button>
		</Card.Header>
		<Card.Content>
			{#if loading}
				<div class="card-content-2">
					{#each Array(5) as _}
						<div class="bar-7">
							<div class="stack-5">
								<Skeleton class="admin-users-skeleton" />
								<Skeleton class="admin-users-skeleton-2" />
								<Skeleton class="admin-users-skeleton-3" />
							</div>
							<Skeleton class="admin-users-skeleton-4" />
						</div>
					{/each}
				</div>
			{:else if bannedUsers.length === 0}
				<div class="spaced-5">
					<p class="tone-muted">No banned users found.</p>
				</div>
			{:else}
				<div class="card-content-2">
					{#each bannedUsers as user}
						<div class="bar-7">
							<div class="admin-users-stack">
								<div class="copy-2">{user.name}</div>
								<div class="note">@{user.username}</div>
								<div class="title">
									<span class="copy-2">Reason:</span>
									{user.banReason}
								</div>
								{#if user.banExpires}
									<div class="fine-print">
										Expires {new Date(user.banExpires).toLocaleString()}
									</div>
								{:else}
									<div class="fine-print">Permanent ban</div>
								{/if}
							</div>
							<Button
								size="sm"
								variant="outline"
								onclick={() => unbanUser(user.id)}
								disabled={actionLoading}
							>
								<HugeiconsIcon icon={UserCheck01Icon} class="" />
								Unban
							</Button>
						</div>
					{/each}
				</div>
			{/if}
		</Card.Content>
	</Card.Root>
</div>

<Dialog.Root bind:open={banDialogOpen}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>Ban User</Dialog.Title>
			<Dialog.Description>Enter the username and reason to ban a user.</Dialog.Description>
		</Dialog.Header>
		<div class="card-content-2">
			<div>
				<label for="username" class="label">Username</label>
				<Input
					id="username"
					bind:value={usernameToAction}
					placeholder="Enter username (without @)"
					required
				/>
			</div>
			<div>
				<label for="reason" class="label">Reason for ban</label>
				<Textarea
					id="reason"
					bind:value={banReason}
					placeholder="Enter the reason for banning this user..."
					required
				/>
			</div>
			<div>
				<label for="ban-duration" class="label">Ban duration</label>
				<select
					id="ban-duration"
					bind:value={banDuration}
					class="box"
				>
					<option value="0">Permanent</option>
					<option value="3600">1 hour</option>
					<option value="86400">24 hours</option>
					<option value="604800">7 days</option>
					<option value="2592000">30 days</option>
				</select>
			</div>
		</div>
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (banDialogOpen = false)}>Cancel</Button>
			<Button
				variant="destructive"
				onclick={banUser}
				disabled={!usernameToAction.trim() || !banReason.trim() || actionLoading}
			>
				Ban User
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<style>
	:global(.admin-users-card-header) {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
	}

	.bar-7 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		border-radius: 0.25rem;
		border-style: solid;
		border-width: 1px;
		padding: 1rem;
	}

	:global(.admin-users-skeleton) {
		height: 1rem;
		width: 12rem;
	}

	:global(.admin-users-skeleton-2) {
		height: 0.75rem;
		width: 8rem;
	}

	:global(.admin-users-skeleton-3) {
		height: 0.75rem;
		width: 16rem;
	}

	:global(.admin-users-skeleton-4) {
		height: 2rem;
		width: 4rem;
	}

	.spaced-5 {
		padding-block: 2rem;
		text-align: center;
	}

	:global(.admin-users-stack) {
		flex: 1;
	}

	:global(:where(.admin-users-stack > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	.box {
		width: 100%;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		border-color: var(--input);
		background-color: var(--background);
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.box::placeholder {
		color: var(--muted-foreground);
	}
</style>
