<script lang="ts">
	import { onMount } from 'svelte';
	import { USER_DATA } from '$lib/stores/user-data';
	import { adminLogStore, type AdminLogEntry } from '$lib/stores/websocket';
	import * as Card from '$lib/components/ui/card';
	import { Badge } from '$lib/components/ui/badge';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Shield01Icon,
		LegalHammerIcon,
		UserCheck01Icon,
		Ticket01Icon,
		Cancel01Icon
	} from '@hugeicons/core-free-icons';
	import { hasFlag } from '$lib/data/flags';

	let historicalLogs = $state<AdminLogEntry[]>([]);
	let isLoading = $state(true);
	let hasMore = $state(false);
	let offset = $state(0);
	const LIMIT = 25;

	// Merge live logs from websocket store with historical, deduplicating by id
	let allLogs = $derived.by(() => {
		const live = $adminLogStore;
		const merged = [...live];
		for (const log of historicalLogs) {
			if (!merged.find((l) => l.id === log.id)) {
				merged.push(log);
			}
		}
		return merged.sort((a, b) => b.createdAt - a.createdAt);
	});

	async function loadLogs(reset = false) {
		if (reset) {
			offset = 0;
			historicalLogs = [];
		}
		try {
			const response = await fetch(`/api/admin/logs?limit=${LIMIT}&offset=${offset}`);
			if (response.ok) {
				const data = await response.json();
				historicalLogs = reset ? data.logs : [...historicalLogs, ...data.logs];
				hasMore = data.logs.length === LIMIT;
				offset += data.logs.length;
			}
		} catch (e) {
			console.error('Failed to load admin logs:', e);
		} finally {
			isLoading = false;
		}
	}

	function actionLabel(action: AdminLogEntry['action']) {
		switch (action) {
			case 'BAN':
				return 'Ban';
			case 'UNBAN':
				return 'Unban';
			case 'PROMO_CREATE':
				return 'Promo Created';
			case 'PROMO_DELETE':
				return 'Promo Deleted';
		}
	}

	function actionIcon(action: AdminLogEntry['action']) {
		switch (action) {
			case 'BAN':
				return LegalHammerIcon;
			case 'UNBAN':
				return UserCheck01Icon;
			case 'PROMO_CREATE':
				return Ticket01Icon;
			case 'PROMO_DELETE':
				return Cancel01Icon;
		}
	}

	function actionVariant(
		action: AdminLogEntry['action']
	): 'default' | 'secondary' | 'destructive' | 'outline' {
		switch (action) {
			case 'BAN':
				return 'destructive';
			case 'UNBAN':
				return 'default';
			case 'PROMO_CREATE':
				return 'secondary';
			case 'PROMO_DELETE':
				return 'outline';
		}
	}

	function formatTime(ts: number) {
		return new Date(ts).toLocaleString();
	}

	onMount(() => {
		if (hasFlag($USER_DATA?.flags, 'IS_ADMIN', 'IS_HEAD_ADMIN')) {
			loadLogs(true);
		}
	});
</script>

<svelte:head>
	<title>Admin Logs | Catplay</title>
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
	<div class="page page-narrow card-content-2">
		<div class="inline-box-2">
			<div>
				<h1>Admin Logs</h1>
				<p class="inline-box-9">
					New actions appear here as they happen
				</p>
			</div>
		</div>

		<Card.Root>
			<Card.Content>
				{#if isLoading}
					<div class="admin-logs-stack">
						{#each Array(8) as _}
							<div class="inline-box-10">
								<Skeleton class="admin-logs-skeleton" />
								<div class="stack-5">
									<Skeleton class="admin-logs-skeleton-2" />
									<Skeleton class="admin-logs-skeleton-3" />
								</div>
								<Skeleton class="admin-logs-skeleton-4" />
							</div>
						{/each}
					</div>
				{:else if allLogs.length === 0}
					<div class="note-8">
						<HugeiconsIcon icon={Shield01Icon} class="admin-logs-icon-40" />
						<p class="title">No admin actions logged yet.</p>
					</div>
				{:else}
					<div class="part-8">
						{#each allLogs as log (log.id)}
							<div class="inline-box-11">
								<div
									class="center-4"
								>
									<HugeiconsIcon icon={actionIcon(log.action)} class="icon-16" />
								</div>
								<div class="stack-4">
									<div class="inline-box-12">
										<Badge variant={actionVariant(log.action)} class="copy-3">
											{actionLabel(log.action)}
										</Badge>
										<span class="title">
											by
											<a
												href="/user/{log.adminId}"
												class="link-2"
											>
												@{log.adminUsername}
											</a>
										</span>
										{#if log.targetUserId && log.targetUsername}
											<span class="note">
												→
												<a href="/user/{log.targetUserId}" class="link-3">
													@{log.targetUsername}
												</a>
											</span>
										{/if}
									</div>
									{#if log.details}
										<p class="fine-print">{log.details}</p>
									{/if}
								</div>
								<time class="fine-print-6">
									{formatTime(log.createdAt)}
								</time>
							</div>
						{/each}
					</div>

					{#if hasMore}
						<div class="box">
							<button onclick={() => loadLogs()} class="button-3">
								Load more
							</button>
						</div>
					{/if}
				{/if}
			</Card.Content>
		</Card.Root>
	</div>
{/if}

<style>
	.center-3 {
		display: flex;
		height: 80vh;
		align-items: center;
		justify-content: center;
	}

	.inline-box-9 {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(:where(.admin-logs-stack > :not(:last-child))) {
		margin-bottom: 0;
		border-bottom-style: solid;
		border-top-style: solid;
		border-top-width: 0;
		border-bottom-width: 1px;
	}

	.inline-box-10 {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
		padding: 1rem;
	}

	:global(.admin-logs-skeleton) {
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
		border-radius: 9999px;
	}

	:global(.admin-logs-skeleton-2) {
		height: 1rem;
		width: 12rem;
	}

	:global(.admin-logs-skeleton-3) {
		height: 0.75rem;
		width: 18rem;
	}

	:global(.admin-logs-skeleton-4) {
		height: 0.75rem;
		width: 7rem;
	}

	.note-8 {
		padding-block: 4rem;
		text-align: center;
		color: var(--muted-foreground);
	}

	:global(.admin-logs-icon-40) {
		margin-inline: auto;
		margin-bottom: 0.75rem;
		height: 2.5rem;
		width: 2.5rem;
		opacity: 30%;
	}

	.inline-box-11 {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
		padding: 1rem;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.inline-box-11:hover {
			background-color: color-mix(in oklab, var(--muted) 30%, transparent);
		}
	}

	.center-4 {
		display: flex;
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background-color: var(--muted);
	}

	.inline-box-12 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.link-2 {
		font-weight: 500;
		color: var(--primary);
	}

	@media (hover: hover) {
		.link-2:hover {
			text-decoration-line: underline;
		}
	}

	.link-3 {
		font-weight: 500;
	}

	@media (hover: hover) {
		.link-3:hover {
			text-decoration-line: underline;
		}
	}

	.fine-print-6 {
		flex-shrink: 0;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
		font-variant-numeric: tabular-nums;
	}

	.box {
		border-top-style: solid;
		border-top-width: 1px;
		padding: 1rem;
		text-align: center;
	}

	.button-3 {
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--primary);
	}

	@media (hover: hover) {
		.button-3:hover {
			text-decoration-line: underline;
		}
	}
</style>
