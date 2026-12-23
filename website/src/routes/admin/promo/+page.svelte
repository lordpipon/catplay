<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Switch } from '$lib/components/ui/switch';
	import * as Select from '$lib/components/ui/select';
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '$lib/components/ui/card';
	import { Alert, AlertDescription } from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Add01Icon,
		Ticket01Icon,
		UserGroupIcon,
		Calendar01Icon,
		CancelCircleIcon,
		Loading03Icon,
		Tick01Icon,
		Cancel01Icon,
		People
	} from '@hugeicons/core-free-icons';
	import { USER_DATA } from '$lib/stores/user-data';
	import { formatDate, getExpirationDate } from '$lib/utils';
	import type { PlayerPromoCode, PromoCode, PromoCodeUse } from '$lib/types/promo-code';
	import { hasFlag } from '$lib/data/flags';

	let code = $state('');
	let rewardAmount = $state('');
	let maxUses = $state('');
	let expirationOption = $state('');
	let rewardType = $state('BASE_CURRENCY');

	let isCreating = $state(false);
	let createSuccess = $state(false);
	let createMessage = $state('');
	let hasCreateResult = $state(false);
	let isSecret = $state(false);

	const expirationOptions = [
		{ value: '1h', label: '1 Hour' },
		{ value: '1d', label: '1 Day' },
		{ value: '3d', label: '3 Days' },
		{ value: '7d', label: '7 Days' },
		{ value: '30d', label: '30 Days' }
	];

	let currentExpirationLabel = $derived(
		expirationOptions.find((option) => option.value === expirationOption)?.label ||
			'Select expiration'
	);

	const rewardTypeOptions = [
		{ value: 'BASE_CURRENCY', label: 'Base Currency ($)' },
		{ value: 'GEMS', label: 'Gems' }
	];

	let currentRewardTypeLabel = $derived(
		rewardTypeOptions.find((option) => option.value === rewardType)?.label || 'Base Currency ($)'
	);

	let promoCodes = $state<PromoCode[]>([]);
	let isLoading = $state(true);

	async function loadPromoCodes() {
		try {
			const response = await fetch('/api/admin/promo');
			if (response.ok) {
				const json = await response.json();

				promoCodes = json.codes;
			} else {
				console.error('Failed to load promo codes:', response.status, response.statusText);
			}
		} catch (error) {
			console.error('Failed to load promo codes:', error);
		} finally {
			isLoading = false;
		}
	}

	async function getPromocodeUses(promocode: string): Promise<PromoCodeUse[] | undefined> {
		try {
			const response = await fetch(`/api/admin/promo/uses?code=${encodeURIComponent(promocode)}`);
			if (response.ok) {
				const json = await response.json();
				return json.uses;
			} else {
				console.error('Failed to load promo codes:', response.status, response.statusText);
			}
		} catch (error) {
		} finally {
		}
	}

	let isFormValid = $derived(code.trim() && rewardAmount);

	async function createPromoCode() {
		if (!code.trim() || !rewardAmount) return;

		isCreating = true;
		hasCreateResult = false;

		try {
			const response = await fetch('/api/admin/promo', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					code: code.trim().toUpperCase(),
					rewardAmount: parseFloat(rewardAmount),
					rewardType: rewardType,
					maxUses: maxUses ? parseInt(maxUses) : null,
					expiresAt: expirationOption ? getExpirationDate(expirationOption) : null,
					isSecret: isSecret
				})
			});

			const result = await response.json();

			createSuccess = response.ok;
			createMessage = response.ok
				? 'Promo code created successfully!'
				: result.error || 'Failed to create promo code';
			hasCreateResult = true;

			if (response.ok) {
				code = '';
				rewardAmount = '';
				maxUses = '';
				expirationOption = '';
				rewardType = 'BASE_CURRENCY';
				isSecret = false;
				await loadPromoCodes();
			}
		} catch (error) {
			console.log(error);
			createSuccess = false;
			createMessage = 'Failed to create promo code. Please try again.';
			hasCreateResult = true;
		} finally {
			isCreating = false;
		}
	}

	let isDeleting = $state<number | null>(null);

	async function deletePromoCode(id: number) {
		if (!confirm('Do you want to delete this promocode?')) return;
		isDeleting = id;
		try {
			const response = await fetch('/api/admin/promo', {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ id })
			});
			if (response.ok) {
				promoCodes = promoCodes.filter((p) => p.id !== id);
			} else {
				const result = await response.json();
				console.error('Failed to delete promo code:', result.error);
			}
		} catch (e) {
			console.error('Failed to delete promo code:', e);
		} finally {
			isDeleting = null;
		}
	}

	let playerCodes = $state<PlayerPromoCode[]>([]);
	let playerSearch = $state('');
	let isLoadingPlayers = $state(true);
	let playersFailed = $state(false);

	async function loadPlayerCodes(search = '') {
		isLoadingPlayers = true;
		playersFailed = false;
		try {
			const params = new URLSearchParams({ madeBy: 'players', search });
			const response = await fetch(`/api/admin/promo?${params}`);
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			playerCodes = (await response.json()).codes;
		} catch (error) {
			console.error('Failed to load player promo codes:', error);
			playersFailed = true;
		} finally {
			isLoadingPlayers = false;
		}
	}

	function playerCodeStatus(promo: PlayerPromoCode) {
		if (!promo.isActive) return 'Off';
		if (promo.expiresAt && new Date(promo.expiresAt) <= new Date()) return 'Expired';
		if (promo.maxUses && promo.usedCount >= promo.maxUses) return 'Used up';
		return 'Active';
	}

	async function turnOffPlayerCode(promo: PlayerPromoCode) {
		if (!confirm(`Turn off ${promo.code}?`)) return;
		isDeleting = promo.id;
		try {
			const response = await fetch('/api/admin/promo', {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ id: promo.id })
			});
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			playerCodes = playerCodes.map((p) => (p.id === promo.id ? { ...p, isActive: false } : p));
		} catch (error) {
			console.error('Failed to turn off promo code:', error);
			alert('Failed to turn off this code.');
		} finally {
			isDeleting = null;
		}
	}

	function handleSubmit(event: Event) {
		event.preventDefault();
		createPromoCode();
	}

	$effect(() => {
		if (hasFlag($USER_DATA?.flags, 'IS_ADMIN', 'IS_HEAD_ADMIN')) {
			loadPromoCodes();
			loadPlayerCodes();
		}
	});
</script>

<svelte:head>
	<title>Promo Codes - Admin | Catplay</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

{#if !$USER_DATA || !hasFlag($USER_DATA?.flags, 'IS_ADMIN', 'IS_HEAD_ADMIN')}
	<div class="center-3">
		<div class="part-2">
			<h1>Access Denied</h1>
			<p class="tone-muted">You don't have permission to access this page.</p>
		</div>
	</div>
{:else}
	<div class="page card-content-2">
		<div class="inline-box">
			<h1>Promo Codes</h1>
		</div>

		<div class="grid-box-5">
			<Card>
				<CardHeader>
					<CardTitle>Create</CardTitle>
					<CardDescription class="title">
						Draft a new promo code for users to redeem.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form onsubmit={handleSubmit} class="stack-3">
						<div class="grid-box-6">
							<div class="stack-2">
								<Label for="code" class="title">Code *</Label>
								<Input
									id="code"
									bind:value={code}
									placeholder="WELCOME100"
									disabled={isCreating}
									class="admin-promo-input"
									style="text-transform: uppercase;"
									required
								/>
							</div>

							<div class="stack-2">
								<Label for="rewardType" class="title">Reward Type *</Label>
								<Select.Root type="single" bind:value={rewardType} disabled={isCreating}>
									<Select.Trigger class="admin-promo-select-trigger">
										{currentRewardTypeLabel}
									</Select.Trigger>
									<Select.Content>
										<Select.Group>
											{#each rewardTypeOptions as option}
												<Select.Item value={option.value} label={option.label}>
													{option.label}
												</Select.Item>
											{/each}
										</Select.Group>
									</Select.Content>
								</Select.Root>
							</div>

							<div class="stack-2">
								<Label for="reward" class="title">Amount *</Label>
								<Input
									id="reward"
									type="number"
									step="0.01"
									min="0"
									bind:value={rewardAmount}
									placeholder="100.00"
									disabled={isCreating}
									class="admin-promo-input-2"
									required
								/>
							</div>
						</div>

						<div class="grid-box-7">
							<div class="stack-2">
								<Label for="maxUses" class="title">Max Uses</Label>
								<Input
									id="maxUses"
									type="number"
									min="1"
									bind:value={maxUses}
									placeholder="Unlimited"
									disabled={isCreating}
									class="admin-promo-input-2"
								/>
							</div>
							<div class="stack-2">
								<Label for="expires" class="title">Expires In</Label>
								<Select.Root type="single" bind:value={expirationOption} disabled={isCreating}>
									<Select.Trigger class="admin-promo-select-trigger">
										{currentExpirationLabel}
									</Select.Trigger>
									<Select.Content>
										<Select.Group>
											{#each expirationOptions as option}
												<Select.Item value={option.value} label={option.label}>
													{option.label}
												</Select.Item>
											{/each}
										</Select.Group>
									</Select.Content>
								</Select.Root>
							</div>
						</div>

						<div class="bar-6">
							<div class="admin-promo-stack">
								<Label for="secret">Secret Promo Code</Label>
								<p class="fine-print">
									Hide this code from the list. It will still be redeemable.
								</p>
							</div>
							<Switch id="secret" bind:checked={isSecret} disabled={isCreating} />
						</div>

						{#if hasCreateResult}
							<Alert
								variant={createSuccess ? 'default' : 'destructive'}
								class={createSuccess ? 'admin-promo-tone-up' : ''}
							>
								{#if createSuccess}
									<HugeiconsIcon icon={Tick01Icon} class="admin-promo-icon-16" />
								{:else}
									<HugeiconsIcon icon={CancelCircleIcon} class="icon-16" />
								{/if}
								<AlertDescription class={createSuccess ? 'admin-promo-tone-up ' : ''}>
									{createMessage}
									{#if createSuccess && rewardAmount}
										<span class="copy-5">
											(+{rewardType === 'GEMS' ? `${rewardAmount} Gems` : `$${rewardAmount}`} reward)</span
										>
									{/if}
								</AlertDescription>
							</Alert>
						{/if}

						<Button
							type="submit"
							disabled={!isFormValid || isCreating}
							class="admin-promo-select-trigger"
							size="sm"
						>
							{#if isCreating}
								<HugeiconsIcon icon={Loading03Icon} class="icon" />
								Creating...
							{:else}
								<HugeiconsIcon icon={Add01Icon} class="" />
								Create Code
							{/if}
						</Button>
					</form>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Active</CardTitle>
					<CardDescription class="title">Manage existing promo codes.</CardDescription>
				</CardHeader>
				<CardContent>
					<div class="stack-3">
						{#if isLoading}
							{#each Array(3) as _}
								<div class="admin-promo-stack-2">
									<div class="bar">
										<Skeleton class="skeleton-2" />
										<Skeleton class="admin-promo-skeleton" />
									</div>
									<div class="grid-box-2">
										<Skeleton class="skeleton-4" />
										<Skeleton class="skeleton-6" />
									</div>
								</div>
							{/each}
						{:else if promoCodes.length === 0}
							<div class="note-8">
								<HugeiconsIcon icon={Ticket01Icon} class="admin-promo-icon-32" />
								<p class="title">No codes created yet.</p>
							</div>
						{:else}
							{#each promoCodes as promo (promo.id)}
								<div class="admin-promo-stack-2">
									<div class="bar">
										<code class="code">
											{promo.code}
										</code>
										<div class="inline-box">
											<Badge variant={promo.isActive ? 'default' : 'secondary'} class="copy-3">
												{promo.isActive ? 'Active' : 'Inactive'}
											</Badge>
											{#if hasFlag($USER_DATA.flags, 'IS_HEAD_ADMIN') && promo.isSecret}
												<Badge variant={promo.isActive ? 'default' : 'secondary'} class="copy-3">
													Secret
												</Badge>
											{/if}
											<button
												onclick={() =>
													getPromocodeUses(promo.code).then((v) =>
														alert(`Promo code uses:\n${v?.map((e) => e.username).join('\n')}`)
													)}
												disabled={isDeleting === promo.id}
												class="button-3"
												title="Show who used this code"
											>
												<HugeiconsIcon icon={People} class="icon-16" />
											</button>
											<button
												aria-label="Delete" onclick={() => deletePromoCode(promo.id)}
												disabled={isDeleting === promo.id}
												class="button-3"
												title="Delete promo code"
											>
												{#if isDeleting === promo.id}
													<HugeiconsIcon icon={Loading03Icon} class="admin-promo-icon" />
												{:else}
													<HugeiconsIcon icon={Cancel01Icon} class="icon-16" />
												{/if}
											</button>
										</div>
									</div>

									<div class="grid-box-8">
										<span class="copy-4">
											{promo.rewardType === 'GEMS'
												? `${promo.rewardAmount} Gems`
												: `$${promo.rewardAmount}`}
										</span>
										<div class="inline-box-4">
											<HugeiconsIcon icon={UserGroupIcon} class="icon-12" />
											<span>{promo.usedCount || 0}{promo.maxUses ? `/${promo.maxUses}` : ''}</span>
										</div>
										<div class="inline-box-4">
											<HugeiconsIcon icon={Calendar01Icon} class="icon-12" />
											<span>{formatDate(promo.createdAt)}</span>
										</div>
										{#if promo.expiresAt}
											<div class="inline-box-4">
												<HugeiconsIcon icon={Calendar01Icon} class="icon-12" />
												<span>Exp: {formatDate(promo.expiresAt)}</span>
											</div>
										{:else}
											<div class="inline-box-4">
												<HugeiconsIcon icon={Calendar01Icon} class="icon-12" />
												<span>No expiry</span>
											</div>
										{/if}
									</div>
								</div>
							{/each}
						{/if}
					</div>
				</CardContent>
			</Card>
		</div>

		<Card>
			<CardHeader>
				<CardTitle>Made by players</CardTitle>
				<CardDescription class="title">
					Paid from the creator's own balance. Shows the 100 newest matches.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<div class="stack-3">
					<form
						class="inline-box"
						onsubmit={(event) => {
							event.preventDefault();
							loadPlayerCodes(playerSearch);
						}}
					>
						<Input
							bind:value={playerSearch}
							placeholder="Code or username"
							aria-label="Search player codes"
							class="admin-promo-input-2"
						/>
						<Button type="submit" size="sm" disabled={isLoadingPlayers}>Search</Button>
					</form>

					{#if isLoadingPlayers}
						<Skeleton class="skeleton-4" />
					{:else if playersFailed}
						<p class="title">Could not load player codes.</p>
					{:else if playerCodes.length === 0}
						<p class="title">No player codes found.</p>
					{:else}
						{#each playerCodes as promo (promo.id)}
							{@const status = playerCodeStatus(promo)}
							<div class="admin-promo-stack-2">
								<div class="bar">
									<code class="code">{promo.code}</code>
									<div class="inline-box">
										<Badge variant={status === 'Active' ? 'default' : 'secondary'} class="copy-3">
											{status}
										</Badge>
										<button
											onclick={() =>
												getPromocodeUses(promo.code).then((v) =>
													alert(`Promo code uses:\n${v?.map((e) => e.username).join('\n')}`)
												)}
											class="button-3"
											aria-label="Show who used this code"
											title="Show who used this code"
										>
											<HugeiconsIcon icon={People} class="icon-16" />
										</button>
										{#if promo.isActive && hasFlag($USER_DATA.flags, 'IS_HEAD_ADMIN')}
											<button
												onclick={() => turnOffPlayerCode(promo)}
												disabled={isDeleting === promo.id}
												class="button-3"
												aria-label="Turn off promo code"
												title="Turn off promo code"
											>
												<HugeiconsIcon icon={Cancel01Icon} class="icon-16" />
											</button>
										{/if}
									</div>
								</div>

								<div class="grid-box-8">
									<span class="copy-4">
										{promo.rewardType === 'COIN'
											? `${promo.rewardAmount} *${promo.coinSymbol ?? 'deleted coin'}`
											: `$${promo.rewardAmount}`}
									</span>
									<div class="inline-box-4">
										<HugeiconsIcon icon={UserGroupIcon} class="icon-12" />
										<span>{promo.usedCount}{promo.maxUses ? `/${promo.maxUses}` : ''}</span>
									</div>
									{#if promo.creator}
										<a href="/user/{promo.creator}">@{promo.creator}</a>
									{:else}
										<span>Deleted user</span>
									{/if}
									<div class="inline-box-4">
										<HugeiconsIcon icon={Calendar01Icon} class="icon-12" />
										<span>
											{formatDate(promo.createdAt)}{promo.expiresAt
												? ` – ${formatDate(promo.expiresAt)}`
												: ''}
										</span>
									</div>
								</div>
							</div>
						{/each}
					{/if}
				</div>
			</CardContent>
		</Card>
	</div>
{/if}

<style>
	.center-3 {
		display: flex;
		height: 100vh;
		align-items: center;
		justify-content: center;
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

	.grid-box-6 {
		display: grid;
		gap: 0.75rem;
	}

	@media (width >= 40rem) {
		.grid-box-6 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	:global(.admin-promo-input) {
		height: 2rem;
		text-transform: uppercase;
	}

	:global(.admin-promo-select-trigger) {
		height: 2rem;
		width: 100%;
	}

	:global(.admin-promo-input-2) {
		height: 2rem;
	}

	.grid-box-7 {
		display: grid;
		gap: 0.75rem;
	}

	@media (width >= 40rem) {
		.grid-box-7 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	:global(:where(.admin-promo-stack > :not(:last-child))) {
		margin-bottom: 0.125rem;
	}

	:global(.admin-promo-icon-16) {
		height: 1rem;
		width: 1rem;
		color: var(--success);
	}

	:global(.admin-promo-stack-2) {
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding: 0.75rem;
	}

	:global(:where(.admin-promo-stack-2 > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	:global(.admin-promo-skeleton) {
		height: 1.25rem;
		width: 3.5rem;
	}

	.note-8 {
		padding-block: 1.5rem;
		text-align: center;
		color: var(--muted-foreground);
	}

	:global(.admin-promo-icon-32) {
		margin-inline: auto;
		margin-bottom: 0.5rem;
		height: 2rem;
		width: 2rem;
		opacity: 50%;
	}

	.code {
		border-radius: 0.25rem;
		background-color: var(--muted);
		padding-inline: 0.5rem;
		padding-block: 0.25rem;
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
	}

	.button-3 {
		color: var(--muted-foreground);
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.button-3:hover {
			color: var(--destructive);
		}
	}

	.button-3:disabled {
		opacity: 50%;
	}

	:global(.admin-promo-icon) {
		height: 1rem;
		width: 1rem;
		animation: spin 1s linear infinite;
	}

	.grid-box-8 {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	:global(.admin-promo-tone-up) {
		color: var(--success);
	}
</style>
