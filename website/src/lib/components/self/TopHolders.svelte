<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import * as Card from '$lib/components/ui/card';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Avatar from '$lib/components/ui/avatar';
	import { ScrollArea } from '$lib/components/ui/scroll-area/index.js';
	import { Badge } from '$lib/components/ui/badge';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { UserGroupIcon } from '@hugeicons/core-free-icons';
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import { getPublicUrl, formatQuantity, formatValue } from '$lib/utils';
	import DataTable from './DataTable.svelte';
	import HoldersSkeleton from './skeletons/HoldersSkeleton.svelte';

	interface Holder {
		rank: number;
		userId: number;
		username: string;
		name: string;
		image: string | null;
		quantity: number;
		percentage: number;
		liquidationValue: number;
	}

	interface HoldersData {
		coinSymbol: string;
		totalHolders: number;
		circulatingSupply: number;
		poolInfo: {
			coinAmount: number;
			baseCurrencyAmount: number;
			currentPrice: number;
		};
		holders: Holder[];
	}

	let { coinSymbol, refreshKey = 0 } = $props<{ coinSymbol: string; refreshKey?: number }>();

	let loading = $state(true);
	let holdersData = $state<HoldersData | null>(null);
	let modalOpen = $state(false);

	async function fetchHolders() {
		const symbol = coinSymbol;
		try {
			const response = await fetch(`/api/coin/${symbol}/holders?limit=50`);

			if (!response.ok) {
				if (response.status === 404) {
					return;
				}
				throw new Error(m.failed_to_fetch_holders());
			}

			const result = await response.json();
			if (symbol === coinSymbol) holdersData = result;
		} catch (e) {
			console.error('Failed to fetch holders:', e);
			if (symbol === coinSymbol) toast.error(m.failed_to_load_top_holders());
		} finally {
			if (symbol === coinSymbol) loading = false;
		}
	}

	let loadedSymbol: string | null = null;
	let loadedRefreshKey = 0;

	// The parent passes `coin.symbol`, so this effect re-runs every time the coin
	// object is replaced (each live price tick). Only hit the API when the symbol
	// or the refresh key really changed.
	$effect(() => {
		const symbol = coinSymbol;
		const key = refreshKey;
		if (!symbol) return;

		if (symbol !== loadedSymbol) {
			loading = true;
			holdersData = null;
		} else if (key === loadedRefreshKey) {
			return;
		}

		loadedSymbol = symbol;
		loadedRefreshKey = key;
		fetchHolders();
	});

	let holdersColumns = $derived([
		{
			key: 'rank',
			label: m.rank(),
			class: 'top-holders-cell',
			render: (value: any) => `#${value}`
		},
		{
			key: 'user',
			label: m.user(),
			class: 'top-holders-cell-2',
			render: (value: any, row: any) => ({
				component: 'user',
				image: row.image,
				name: row.name || m.anonymous(),
				username: row.username
			})
		},
		{
			key: 'quantity',
			label: m.quantity(),
			class: 'top-holders-cell-3',
			sortable: false,
			render: (value: any) => formatQuantity(value)
		},
		{
			key: 'percentage',
			label: '%',
			class: 'top-holders-cell-4',
			sortable: false,
			render: (value: any) => ({
				component: 'badge',
				variant: 'secondary',
				text: `${value.toFixed(1)}%`
			})
		},
		{
			key: 'liquidationValue',
			label: m.value(),
			class: 'top-holders-cell-5',
			sortable: true,
			defaultSort: 'desc' as const,
			render: (value: any) => formatValue(value)
		}
	]);
</script>

<Card.Root
	class="card-5 {holdersData && holdersData.holders.length > 0
		? 'top-holders-card'
		: ''}"
	onclick={() => holdersData && holdersData.holders.length > 0 && (modalOpen = true)}
>
	<Card.Header>
		<Card.Title class="inline-box">
			{#if holdersData && holdersData.holders.length > 0}
				<button
					type="button"
					aria-haspopup="dialog"
					onclick={(event) => {
						event.stopPropagation();
						modalOpen = true;
					}}>{m.top_holders()}</button
				>
			{:else}
				{m.top_holders()}
			{/if}
		</Card.Title>
	</Card.Header>
	<Card.Content class="part-3">
		{#if loading}
			<HoldersSkeleton />
		{:else if !holdersData || holdersData.holders.length === 0}
			<div class="spaced-5">
				<HugeiconsIcon icon={UserGroupIcon} class="top-holders-icon-32" />
				<p class="note">{m.no_holders_found()}</p>
			</div>
		{:else}
			<div class="stack-3">
				{#each holdersData.holders.slice(0, 3) as holder}
					<div class="inline-box">
						<button
							type="button"
							class="button-3"
							onclick={(event) => {
								event.stopPropagation();
								void goto(`/user/${holder.username}`);
							}}
						>
							<Avatar.Root class="top-holders-avatar">
								<Avatar.Image
									src={getPublicUrl(holder.image)}
									alt={holder.name || holder.username}
								/>
								<Avatar.Fallback class="copy-3">
									{(holder.name || holder.username).charAt(0)}
								</Avatar.Fallback>
							</Avatar.Root>
							<div class="sized">
								<p class="ellipsis">
									{holder.name || m.anonymous()}
								</p>
								<p class="fine-print-2">
									@{holder.username}
								</p>
							</div>
						</button>

						<div class="inline-box-9">
							<div class="part-5">
								<Badge variant="secondary" class="copy-3">
									{holder.percentage.toFixed(1)}%
								</Badge>
							</div>
							<div class="column-3">
								<p class="fine-print-5">
									{formatQuantity(holder.quantity)}
								</p>
								<p class="copy-11">
									{formatValue(holder.liquidationValue)}
								</p>
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}

		{#if holdersData && holdersData.holders.length > 0}
		{/if}
	</Card.Content>
</Card.Root>

<Dialog.Root bind:open={modalOpen}>
	<Dialog.Content
		class="top-holders-dialog-content"
	>
		<Dialog.Header class="dialog-header">
			<Dialog.Title class="inline-box">
				<HugeiconsIcon icon={UserGroupIcon} class="icon-20" />
				{m.top_holders_coinsymbol({ coinSymbol: holdersData?.coinSymbol ?? '' })}
			</Dialog.Title>
			<Dialog.Description>{m.this_list_is_limited_to_the()}</Dialog.Description>
		</Dialog.Header>

		<div class="sized-3">
			{#if holdersData && holdersData.holders.length > 0}
				<ScrollArea class="top-holders-scroll-area">
					<div class="spaced-6">
						<DataTable
							columns={holdersColumns}
							data={holdersData.holders}
							onRowClick={(holder) => goto(`/user/${holder.username}`)}
							onUserClick={(holder) => goto(`/user/${holder.username}`)}
							enableUserPreview={true}
							emptyTitle={m.no_holders_found()}
							emptyDescription={m.this_coin_doesnt_have_any_holders()}
						/>
					</div>
				</ScrollArea>
			{:else}
				<div class="center-3">
					<div>
						<HugeiconsIcon
							icon={UserGroupIcon}
							class="top-holders-icon-48"
						/>
						<h3 class="title-2">{m.no_holders_found()}</h3>
						<p class="tone-muted">{m.this_coin_doesnt_have_any_holders()}</p>
					</div>
				</div>
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>

<style>
	.spaced-5 {
		padding-block: 1rem;
		text-align: center;
	}

	:global(.top-holders-icon-32) {
		margin-inline: auto;
		margin-bottom: 0.5rem;
		height: 2rem;
		width: 2rem;
		color: var(--muted-foreground);
	}

	.button-3 {
		display: flex;
		min-width: 0;
		flex: 1;
		cursor: pointer;
		align-items: center;
		gap: 0.75rem;
		border-style: none;
		background-color: transparent;
		padding: 0;
		text-align: left;
	}

	:global(.top-holders-avatar) {
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
	}

	.inline-box-9 {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.375rem;
		text-align: right;
	}

	.column-3 {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.125rem;
	}

	.copy-11 {
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 500;
		color: var(--muted-foreground);
		font-variant-numeric: tabular-nums;
	}

	:global(.top-holders-dialog-content) {
		display: flex;
		max-height: 90vh;
		width: 100%;
		max-width: calc(100% - 2rem);
		flex-direction: column;
	}

	@media (width >= 40rem) {
		:global(.top-holders-dialog-content) {
			max-width: 800px;
		}
	}

	@media (width >= 48rem) {
		:global(.top-holders-dialog-content) {
			max-width: 42rem;
		}
	}

	.sized-3 {
		min-height: 0;
		flex: 1;
	}

	:global(.top-holders-scroll-area) {
		height: 600px;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
	}

	.spaced-6 {
		background-color: var(--card);
		padding: 0.5rem;
	}

	.center-3 {
		display: flex;
		height: 100%;
		align-items: center;
		justify-content: center;
		padding-block: 3rem;
		text-align: center;
	}

	:global(.top-holders-icon-48) {
		margin-inline: auto;
		margin-bottom: 1rem;
		height: 3rem;
		width: 3rem;
		color: var(--muted-foreground);
	}

	:global(.top-holders-cell) {
		width: 10%;
		min-width: 60px;
	}

	:global(.top-holders-cell-2) {
		width: 35%;
		min-width: 150px;
	}

	:global(.top-holders-cell-3) {
		width: 20%;
		min-width: 100px;
		font-variant-numeric: tabular-nums;
	}

	:global(.top-holders-cell-4) {
		width: 12%;
		min-width: 70px;
	}

	:global(.top-holders-cell-5) {
		width: 23%;
		min-width: 90px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	:global(.top-holders-card) {
		cursor: pointer;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		:global(.top-holders-card:hover) {
			background-color: color-mix(in oklab, var(--card) 90%, transparent);
		}
	}
</style>
