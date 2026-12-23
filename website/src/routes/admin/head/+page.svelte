<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import * as Tabs from '$lib/components/ui/tabs';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Textarea } from '$lib/components/ui/textarea';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Delete01Icon,
		CrownIcon,
		BinaryCodeIcon,
		StarIcon,
		Rocket01Icon,
		LanternIcon,
		Award01Icon,
		UserGroupIcon,
		GiftIcon
	} from '@hugeicons/core-free-icons';
	import { toast } from 'svelte-sonner';
	import { onMount } from 'svelte';
	import { formatRelativeTime } from '$lib/utils';

	// Toggle Admin State
	let usernameToAction = $state('');
	let actionLoading = $state(false);

	// Balance State
	let balanceUsername = $state('');
	let balanceAmount = $state('');
	let balanceLoading = $state(false);
	// Gems State
	let gemsUsername = $state('');
	let gemsAmount = $state('');
	let gemsLoading = $state(false);

	// VIP State
	let vipUsername = $state('');
	let vipLoading = $state(false);

	// Special Badges State
	let badgeUsername = $state('');
	let badgeLoading = $state<'supporter' | 'developer' | 'owner' | 'contributor' | 'halloween' | 'christmas' | 'easter' | null>(null);

	// Prestige State
	let prestigeUsername = $state('');
	let prestigeLevel = $state('');
	let prestigeLoading = $state(false);

	// Delist State
	let delistCoinSymbol = $state('');
	let delistLoading = $state(false);

	// Delete Coin State
	let deleteCoinSymbol = $state('');
	let deleteCoinLoading = $state(false);

	// Remove Portfolio State
	let removePortfolioUsername = $state('');
	let removePortfolioSymbol = $state('');
	let removePortfolioLoading = $state(false);

	// Changelog State
	interface ChangelogEntry { id: number; title: string; content: string; tag: string; createdAt: string; }
	let changelogEntries = $state<ChangelogEntry[]>([]);
	let newTitle = $state('');
	let newContent = $state('');
	let newTag = $state('update');
	let changelogLoading = $state(false);
	let webhookUrl = $state('');
	let webhookConfigured = $state(false);
	let webhookLoading = $state(false);

	const TAGS = ['update', 'feature', 'fix', 'hotfix', 'event', 'maintenance'];
	const TAG_COLORS: Record<string, string> = {
		update: 'admin-head-cell',
		fix: 'admin-head-cell-2',
		feature: 'admin-head-cell',
		event: 'admin-head-cell-3',
		hotfix: 'admin-head-cell-4',
		maintenance: 'admin-head-cell-5'
	};

	onMount(async () => {
		// Load changelog
		await loadChangelog();
	});

	async function loadChangelog() {
		const res = await fetch('/api/admin/head/changelog');
		if (res.ok) {
			const data = await res.json();
			changelogEntries = data.entries || [];
			webhookUrl = data.webhookUrl || '';
			webhookConfigured = data.webhookConfigured || false;
		}
	}

	async function saveWebhook() {
		if (!webhookUrl.trim()) { toast.error('Paste your Discord webhook URL first.'); return; }
		webhookLoading = true;
		try {
			const res = await fetch('/api/admin/head/changelog', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action: 'set-webhook', webhookUrl: webhookUrl.trim() })
			});
			const data = await res.json();
			if (res.ok) {
				webhookConfigured = true;
				webhookUrl = data.webhookUrl || webhookUrl;
				toast.success('Discord webhook saved! New posts will appear here.');
			} else {
				toast.error(data.error || 'Failed to save webhook');
			}
		} catch { toast.error('Server error'); } finally { webhookLoading = false; }
	}

	async function clearWebhook() {
		webhookLoading = true;
		try {
			const res = await fetch('/api/admin/head/changelog', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action: 'clear-webhook' })
			});
			if (res.ok) { webhookConfigured = false; webhookUrl = ''; toast.success('Webhook removed.'); }
			else toast.error('Failed to remove webhook');
		} catch { toast.error('Server error'); } finally { webhookLoading = false; }
	}

	async function toggleAdmin(makeAdmin: boolean) {
		if (!usernameToAction.trim()) return;
		actionLoading = true;
		try {
			const response = await fetch('/api/admin/head/toggle-admin', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ username: usernameToAction.trim(), makeAdmin })
			});
			if (response.ok) { toast.success((await response.json()).message); usernameToAction = ''; }
			else toast.error((await response.json()).message || 'Failed');
		} catch { toast.error('Server error'); } finally { actionLoading = false; }
	}

	async function updateBalance(action: 'set' | 'add' | 'subtract') {
		const amountNum = Number(balanceAmount);
		if (!balanceUsername.trim() || isNaN(amountNum)) { toast.error('Provide a valid username and amount.'); return; }
		balanceLoading = true;
		try {
			const response = await fetch('/api/admin/head/balance', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ username: balanceUsername.trim(), amount: amountNum, action })
			});
			if (response.ok) { toast.success((await response.json()).message); balanceUsername = ''; balanceAmount = ''; }
			else toast.error((await response.json()).message || 'Failed');
		} catch { toast.error('Server error'); } finally { balanceLoading = false; }
	}

	async function updateGems(action: 'set' | 'add' | 'subtract') {
		const amountNum = Number(gemsAmount);
		if (!gemsUsername.trim() || isNaN(amountNum) || !Number.isInteger(amountNum)) { toast.error('Provide a valid username and whole gem amount.'); return; }
		gemsLoading = true;
		try {
			const response = await fetch('/api/admin/head/gems', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ username: gemsUsername.trim(), amount: amountNum, action })
			});
			if (response.ok) { toast.success((await response.json()).message); gemsUsername = ''; gemsAmount = ''; }
			else toast.error((await response.json()).message || 'Failed');
		} catch { toast.error('Server error'); } finally { gemsLoading = false; }
	}

	async function toggleVip() {
		if (!vipUsername.trim()) return;
		vipLoading = true;
		try {
			const res = await fetch('/api/admin/users/toggle-vip', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ username: vipUsername.trim() })
			});
			const data = await res.json();
			if (res.ok) {
				toast.success(`VIP ${data.isVip ? 'granted' : 'revoked'} for @${data.username} (30 days)`);
				vipUsername = '';
			} else {
				toast.error(data.message || 'Failed to toggle VIP');
			}
		} catch {
			toast.error('Failed to toggle VIP');
		} finally {
			vipLoading = false;
		}
	}

	async function toggleBadge(badge: 'supporter' | 'developer' | 'owner' | 'contributor' | 'halloween' | 'christmas' | 'easter') {
		if (!badgeUsername.trim()) { toast.error('Enter a username first.'); return; }
		badgeLoading = badge;
		try {
			const res = await fetch('/api/admin/users/toggle-badge', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ username: badgeUsername.trim(), badge })
			});
			const data = await res.json();
			if (res.ok) {
				toast.success(
					`${badge.charAt(0).toUpperCase() + badge.slice(1)} badge ${data.granted ? 'granted' : 'revoked'} for @${data.username}`
				);
			} else {
				toast.error(data.message || 'Failed to toggle badge');
			}
		} catch {
			toast.error('Failed to toggle badge');
		} finally {
			badgeLoading = null;
		}
	}

	async function updatePrestige() {
		const levelNum = parseInt(prestigeLevel);
		if (!prestigeUsername.trim() || isNaN(levelNum) || levelNum < 0) { toast.error('Provide valid username and level.'); return; }
		prestigeLoading = true;
		try {
			const response = await fetch('/api/admin/head/prestige', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ username: prestigeUsername.trim(), level: levelNum })
			});
			if (response.ok) { toast.success((await response.json()).message); prestigeUsername = ''; prestigeLevel = ''; }
			else toast.error((await response.json()).message || 'Failed');
		} catch { toast.error('Server error'); } finally { prestigeLoading = false; }
	}

	async function delistCoin() {
		if (!delistCoinSymbol.trim()) return;
		delistLoading = true;
		try {
			const response = await fetch('/api/admin/head/delist', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ coinSymbol: delistCoinSymbol.trim() })
			});
			if (response.ok) { toast.success((await response.json()).message); delistCoinSymbol = ''; }
			else toast.error((await response.json()).message || 'Failed');
		} catch { toast.error('Server error'); } finally { delistLoading = false; }
	}

	async function deleteCoin() {
		if (!deleteCoinSymbol.trim() || deleteCoinLoading) return;
		deleteCoinLoading = true;
		try {
			const response = await fetch('/api/coins/delete', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ symbol: deleteCoinSymbol.trim() })
			});
			const data = await response.json();
			if (response.ok) { toast.success(data.message || 'Coin deleted'); deleteCoinSymbol = ''; }
			else toast.error(data.error || 'Failed to delete coin');
		} catch { toast.error('Server error'); } finally { deleteCoinLoading = false; }
	}

	async function removePortfolio() {
		if (!removePortfolioUsername.trim() || !removePortfolioSymbol.trim()) return;
		removePortfolioLoading = true;
		try {
			const response = await fetch('/api/admin/head/remove-portfolio', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ username: removePortfolioUsername.trim(), coinSymbol: removePortfolioSymbol.trim() })
			});
			if (response.ok) { toast.success((await response.json()).message); removePortfolioUsername = ''; removePortfolioSymbol = ''; }
			else toast.error((await response.json()).message || 'Failed');
		} catch { toast.error('Server error'); } finally { removePortfolioLoading = false; }
	}

	async function postChangelog() {
		if (!newTitle.trim() || !newContent.trim()) { toast.error('Title and content are required'); return; }
		changelogLoading = true;
		try {
			const response = await fetch('/api/admin/head/changelog', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ title: newTitle.trim(), content: newContent.trim(), tag: newTag })
			});
			if (response.ok) {
				const result = await response.json();
				toast.success(result.pushedToDiscord ? 'Post published and sent to Discord!' : 'Post published!');
				newTitle = ''; newContent = ''; newTag = 'update'; await loadChangelog();
			}
			else toast.error('Failed to post');
		} catch { toast.error('Server error'); } finally { changelogLoading = false; }
	}

	async function deleteChangelog(id: number) {
		const response = await fetch('/api/admin/head/changelog', {
			method: 'DELETE',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ id })
		});
		if (response.ok) { toast.success('Deleted'); await loadChangelog(); }
		else toast.error('Failed to delete');
	}
</script>

<div class="page page-narrow card-content-3">
	<div class="inline-box">
		<h1>Head Admin Panel</h1>
	</div>

	<Tabs.Root value="users">
		<Tabs.List class="button">
			<Tabs.Trigger value="users">Users</Tabs.Trigger>
			<Tabs.Trigger value="economy">Economy</Tabs.Trigger>
			<Tabs.Trigger value="changelog">Changelog</Tabs.Trigger>
		</Tabs.List>

		<Tabs.Content value="users" class="admin-head-tabs-content">
			<Card.Root>
				<Card.Header>
					<Card.Title>Toggle Admin</Card.Title>
					<Card.Description>Grant or revoke admin privileges.</Card.Description>
				</Card.Header>
				<Card.Content>
					<div class="admin-head-stack">
						<Input bind:value={usernameToAction} placeholder="Username (without @)" />
						<div class="inline-box-5">
							<Button onclick={() => toggleAdmin(true)} disabled={!usernameToAction.trim() || actionLoading} class="admin-head-button">Make Admin</Button>
							<Button variant="destructive" onclick={() => toggleAdmin(false)} disabled={!usernameToAction.trim() || actionLoading} class="part">Revoke Admin</Button>
						</div>
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>Coin Management</Card.Title>
				</Card.Header>
				<Card.Content class="card-content-2">
					<div class="admin-head-stack-2">
						<p class="user-name">Delist Coin</p>
						<div class="inline-box-3">
							<Input bind:value={delistCoinSymbol} placeholder="Coin symbol (e.g. BTC)" />
							<Button variant="destructive" onclick={delistCoin} disabled={!delistCoinSymbol.trim() || delistLoading}>Delist</Button>
						</div>
					</div>
					<div class="admin-head-stack-2">
						<p class="user-name">Remove Portfolio Entry</p>
						<Input bind:value={removePortfolioUsername} placeholder="Username" class="input" />
						<div class="inline-box-3">
							<Input bind:value={removePortfolioSymbol} placeholder="Coin symbol" />
							<Button variant="destructive" onclick={removePortfolio} disabled={!removePortfolioUsername.trim() || !removePortfolioSymbol.trim() || removePortfolioLoading}>Remove</Button>
						</div>
					</div>
					<div class="admin-head-stack-3">
						<p class="copy-11">Delete Coin (Permanent)</p>
						<p class="fine-print">
							Deletes the coin, its price history, comments and all holder positions. Remaining
							pool liquidity is refunded to the creator. This cannot be undone.
						</p>
						<div class="inline-box-3">
							<Input bind:value={deleteCoinSymbol} placeholder="Coin symbol (e.g. BTC)" />
							<Button variant="destructive" onclick={() => {
								if (confirm(`Permanently delete *${deleteCoinSymbol.trim().toUpperCase()}? This cannot be undone.`)) deleteCoin();
							}} disabled={!deleteCoinSymbol.trim() || deleteCoinLoading}>
								{deleteCoinLoading ? 'Deleting...' : 'Delete'}
							</Button>
						</div>
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>Prestige</Card.Title>
				</Card.Header>
				<Card.Content>
					<div class="admin-head-stack-4">
						<Input bind:value={prestigeUsername} placeholder="Username" />
						<div class="inline-box-3">
							<Input type="number" min="0" bind:value={prestigeLevel} placeholder="Prestige level" />
							<Button onclick={updatePrestige} disabled={!prestigeUsername.trim() || !prestigeLevel || prestigeLoading} class="admin-head-button-2">Set</Button>
						</div>
					</div>
				</Card.Content>
			</Card.Root>
		</Tabs.Content>

		<Tabs.Content value="economy" class="admin-head-tabs-content-2">
			<Card.Root>
				<Card.Header>
					<Card.Title>Balance Management</Card.Title>
					<Card.Description>Set, add, or subtract from a user's balance.</Card.Description>
				</Card.Header>
				<Card.Content>
					<div class="admin-head-stack">
						<Input bind:value={balanceUsername} placeholder="Username (without @)" />
						<Input type="number" bind:value={balanceAmount} placeholder="Amount" step="0.01" />
						<div class="inline-box-3">
							<Button onclick={() => updateBalance('set')} disabled={!balanceUsername.trim() || !balanceAmount || balanceLoading} class="admin-head-button-3">Set Exact</Button>
							<Button onclick={() => updateBalance('add')} disabled={!balanceUsername.trim() || !balanceAmount || balanceLoading} class="admin-head-button-4">+ Add</Button>
							<Button variant="destructive" onclick={() => updateBalance('subtract')} disabled={!balanceUsername.trim() || !balanceAmount || balanceLoading} class="part">- Subtract</Button>
						</div>
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root class="admin-head-tabs-content-2">
				<Card.Header>
					<Card.Title>Gems Management</Card.Title>
					<Card.Description>Set, add, or subtract gems from a user.</Card.Description>
				</Card.Header>
				<Card.Content>
					<div class="admin-head-stack">
						<Input bind:value={gemsUsername} placeholder="Username (without @)" />
						<Input type="number" bind:value={gemsAmount} placeholder="Gems" step="1" min="0" />
						<div class="inline-box-3">
							<Button onclick={() => updateGems('set')} disabled={!gemsUsername.trim() || !gemsAmount || gemsLoading} class="admin-head-button-3">Set Exact</Button>
							<Button onclick={() => updateGems('add')} disabled={!gemsUsername.trim() || !gemsAmount || gemsLoading} class="admin-head-button-4">+ Add</Button>
							<Button variant="destructive" onclick={() => updateGems('subtract')} disabled={!gemsUsername.trim() || !gemsAmount || gemsLoading} class="part">- Subtract</Button>
						</div>
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root class="admin-head-tabs-content-2">
				<Card.Header>
					<Card.Title>VIP Management</Card.Title>
					<Card.Description>Grant or revoke 30-day VIP status.</Card.Description>
				</Card.Header>
				<Card.Content>
					<div class="inline-box-9">
						<Input
							bind:value={vipUsername}
							placeholder="Username (without @)"
							class="part"
							onkeydown={(e) => { if (e.key === 'Enter') toggleVip(); }}
						/>
						<Button onclick={toggleVip} disabled={!vipUsername.trim() || vipLoading} class="admin-head-button-2">
							<HugeiconsIcon icon={CrownIcon} class="" />
							{vipLoading ? 'Toggling...' : 'Toggle VIP'}
						</Button>
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root class="admin-head-tabs-content-2">
				<Card.Header>
					<Card.Title>Special Badges</Card.Title>
					<Card.Description>Grant or revoke cosmetic badges for a user.</Card.Description>
				</Card.Header>
				<Card.Content class="stack-3">
					<Input
						bind:value={badgeUsername}
						placeholder="Username (without @)"
						class="admin-head-input"
						onkeydown={(e) => { if (e.key === 'Enter') toggleBadge('supporter'); }}
					/>
					<div class="inline-box-7">
						<Button
							onclick={() => toggleBadge('supporter')}
							disabled={!badgeUsername.trim() || badgeLoading !== null}
							class="admin-head-button-5"
						>
							<HugeiconsIcon icon={Rocket01Icon} class="" />
							{badgeLoading === 'supporter' ? 'Toggling...' : 'Supporter'}
						</Button>
						<Button
							onclick={() => toggleBadge('developer')}
							disabled={!badgeUsername.trim() || badgeLoading !== null}
							class="admin-head-button-5"
						>
							<HugeiconsIcon icon={BinaryCodeIcon} class="" />
							{badgeLoading === 'developer' ? 'Toggling...' : 'Developer'}
						</Button>
						<Button
							onclick={() => toggleBadge('owner')}
							disabled={!badgeUsername.trim() || badgeLoading !== null}
							class="admin-head-button-2"
						>
							<HugeiconsIcon icon={Award01Icon} class="" />
							{badgeLoading === 'owner' ? 'Toggling...' : 'Owner'}
						</Button>
						<Button
							onclick={() => toggleBadge('contributor')}
							disabled={!badgeUsername.trim() || badgeLoading !== null}
							class="admin-head-button-6"
						>
							<HugeiconsIcon icon={UserGroupIcon} class="" />
							{badgeLoading === 'contributor' ? 'Toggling...' : 'Contributor'}
						</Button>
						<Button
							onclick={() => toggleBadge('halloween')}
							disabled={!badgeUsername.trim() || badgeLoading !== null}
							class="admin-head-button-2"
						>
							<HugeiconsIcon icon={LanternIcon} class="" />
							{badgeLoading === 'halloween' ? 'Toggling...' : 'Halloween'}
						</Button>
						<Button
							onclick={() => toggleBadge('christmas')}
							disabled={!badgeUsername.trim() || badgeLoading !== null}
							class="admin-head-button-6"
						>
							<HugeiconsIcon icon={GiftIcon} class="" />
							{badgeLoading === 'christmas' ? 'Toggling...' : 'Christmas'}
						</Button>
						<Button
							onclick={() => toggleBadge('easter')}
							disabled={!badgeUsername.trim() || badgeLoading !== null}
							class="admin-head-button-5"
						>
							<HugeiconsIcon icon={StarIcon} class="" />
							{badgeLoading === 'easter' ? 'Toggling...' : 'Easter'}
						</Button>
					</div>
				</Card.Content>
			</Card.Root>
		</Tabs.Content>

		<Tabs.Content value="changelog" class="admin-head-tabs-content">
			<Card.Root>
				<Card.Header>
					<Card.Title>Post Update</Card.Title>
				</Card.Header>
				<Card.Content class="card-content-2">
					<Input bind:value={newTitle} placeholder="Update title..." />
					<Textarea bind:value={newContent} placeholder="What changed? Markdown-like text is fine." rows={4} />
					<div class="inline-box-2">
						<label class="user-name">Tag:</label>
						<div class="inline-box-7">
							{#each TAGS as tag}
								<button
									onclick={() => newTag = tag}
									class="button-3 {newTag === tag ? TAG_COLORS[tag] + '' : 'highlighted'}"
								>{tag}</button>
							{/each}
						</div>
					</div>
<Button onclick={postChangelog} disabled={!newTitle.trim() || !newContent.trim() || changelogLoading} class="admin-head-button-5">
					{changelogLoading ? 'Posting...' : 'Publish'}
				</Button>
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title>Discord Webhook Sync</Card.Title>
				<Card.Description>Paste the webhook URL of a Discord channel. Every changelog update you post below is sent to that channel automatically.</Card.Description>
			</Card.Header>
			<Card.Content class="card-content-2">
				{#if webhookConfigured}
					<div class="inline-box-10">
						<span class="note-8">{webhookUrl}</span>
						<span class="copy-12">Connected</span>
					</div>
					<Button variant="destructive" size="sm" onclick={clearWebhook} disabled={webhookLoading}>
						{webhookLoading ? 'Removing...' : 'Disconnect'}
					</Button>
				{:else}
					<Input bind:value={webhookUrl} placeholder="https://discord.com/api/webhooks/xxxxxxxx/yyyyyyyy" />
					<p class="fine-print">Create a webhook in your Discord channel (Channel Settings → Integrations → Webhooks) and paste its URL here.</p>
					<Button onclick={saveWebhook} disabled={!webhookUrl.trim() || webhookLoading} class="admin-head-button-5">
						{webhookLoading ? 'Saving...' : 'Connect Webhook'}
					</Button>
				{/if}
			</Card.Content>
		</Card.Root>

			<div class="stack-3">
				{#each changelogEntries as entry}
					<Card.Root>
						<Card.Content>
							<div class="bar-7">
								<div class="part">
									<div class="inline-box-11">
										<span class="copy-2">{entry.title}</span>
										<span class="admin-head-copy {TAG_COLORS[entry.tag] ?? ''}">{entry.tag}</span>
										<span class="fine-print">{formatRelativeTime(entry.createdAt)}</span>
									</div>
									<p class="note-9">{entry.content}</p>
								</div>
								<Button variant="ghost" size="sm" aria-label="Delete" onclick={() => deleteChangelog(entry.id)} class="admin-head-button-7">
									<HugeiconsIcon icon={Delete01Icon} class="" />
								</Button>
							</div>
						</Card.Content>
					</Card.Root>
				{/each}
				{#if changelogEntries.length === 0}
					<p class="note-10">No changelog entries yet.</p>
				{/if}
			</div>
		</Tabs.Content>
	</Tabs.Root>
</div>

<style>
	:global(.admin-head-tabs-content) {
		margin-top: 1rem;
	}

	:global(:where(.admin-head-tabs-content > :not(:last-child))) {
		margin-bottom: 1rem;
	}

	:global(.admin-head-stack) {
		max-width: 28rem;
	}

	:global(:where(.admin-head-stack > :not(:last-child))) {
		margin-bottom: 1rem;
	}

	:global(.admin-head-button) {
		flex: 1;
		background-color: var(--warning);
		color: #fff;
	}

	@media (hover: hover) {
		:global(.admin-head-button:hover) {
			background-color: var(--warning);
		}
	}

	:global(.admin-head-stack-2) {
		max-width: 28rem;
	}

	:global(:where(.admin-head-stack-2 > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	:global(.admin-head-stack-3) {
		max-width: 28rem;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		border-color: color-mix(in oklab, var(--destructive) 30%, transparent);
		background-color: color-mix(in oklab, var(--destructive) 5%, transparent);
		padding: 0.75rem;
	}

	:global(:where(.admin-head-stack-3 > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	.copy-11 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		color: var(--destructive);
	}

	:global(.admin-head-stack-4) {
		max-width: 28rem;
	}

	:global(:where(.admin-head-stack-4 > :not(:last-child))) {
		margin-bottom: 0.75rem;
	}

	:global(.admin-head-button-2) {
		background-color: var(--warning);
		color: #fff;
	}

	@media (hover: hover) {
		:global(.admin-head-button-2:hover) {
			background-color: var(--warning);
		}
	}

	:global(.admin-head-tabs-content-2) {
		margin-top: 1rem;
	}

	:global(.admin-head-button-3) {
		flex: 1;
		background-color: var(--info);
		color: #fff;
	}

	@media (hover: hover) {
		:global(.admin-head-button-3:hover) {
			background-color: var(--info);
		}
	}

	:global(.admin-head-button-4) {
		flex: 1;
		background-color: var(--success);
		color: #fff;
	}

	@media (hover: hover) {
		:global(.admin-head-button-4:hover) {
			background-color: var(--success);
		}
	}

	.inline-box-9 {
		display: flex;
		max-width: 28rem;
		gap: 0.75rem;
	}

	:global(.admin-head-input) {
		max-width: 28rem;
	}

	:global(.admin-head-button-5) {
		background-color: var(--info);
		color: #fff;
	}

	@media (hover: hover) {
		:global(.admin-head-button-5:hover) {
			background-color: var(--info);
		}
	}

	:global(.admin-head-button-6) {
		background-color: var(--success);
		color: #fff;
	}

	@media (hover: hover) {
		:global(.admin-head-button-6:hover) {
			background-color: var(--success);
		}
	}

	.button-3 {
		border-radius: 0.25rem;
		border-style: solid;
		border-width: 1px;
		padding-inline: 0.5rem;
		padding-block: 0.125rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		transition-property: all;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	.inline-box-10 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.note-8 {
		color: var(--muted-foreground);
		font-variant-numeric: tabular-nums;
	}

	.copy-12 {
		border-radius: 0.25rem;
		background-color: color-mix(in oklab, var(--success) 15%, transparent);
		padding-inline: 0.5rem;
		padding-block: 0.125rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--success);
	}

	.bar-7 {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.inline-box-11 {
		margin-bottom: 0.25rem;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	:global(.admin-head-copy) {
		border-radius: 0.25rem;
		padding-inline: 0.375rem;
		padding-block: 0.125rem;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.note-9 {
		font-size: 0.875rem;
		line-height: 1.4286;
		white-space: pre-wrap;
		color: var(--muted-foreground);
	}

	:global(.admin-head-button-7) {
		flex-shrink: 0;
		color: var(--destructive);
	}

	@media (hover: hover) {
		:global(.admin-head-button-7:hover) {
			color: var(--destructive);
		}
	}

	.note-10 {
		padding-block: 1rem;
		text-align: center;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(.admin-head-cell) {
		background-color: color-mix(in oklab, var(--info) 20%, transparent);
		color: var(--info);
	}

	:global(.admin-head-cell-2) {
		background-color: color-mix(in oklab, var(--success) 20%, transparent);
		color: var(--success);
	}

	:global(.admin-head-cell-3) {
		background-color: color-mix(in oklab, var(--warning) 20%, transparent);
		color: var(--warning);
	}

	:global(.admin-head-cell-4) {
		background-color: color-mix(in oklab, var(--destructive) 20%, transparent);
		color: var(--destructive);
	}

	:global(.admin-head-cell-5) {
		background-color: color-mix(in oklab, var(--muted-foreground) 20%, transparent);
		color: var(--muted-foreground);
	}

	.highlighted {
		border-color: var(--muted);
		color: var(--muted-foreground);
	}

	@media (hover: hover) {
		.highlighted:hover {
			border-color: var(--foreground);
		}
	}
</style>
