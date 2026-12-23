<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import * as Card from '$lib/components/ui/card';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Avatar from '$lib/components/ui/avatar';
	import { ScrollArea } from '$lib/components/ui/scroll-area/index.js';
	import { Badge } from '$lib/components/ui/badge';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { MoneyBag02Icon } from '@hugeicons/core-free-icons';
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import { getPublicUrl, formatQuantity, formatValue } from '$lib/utils';
	import DataTable from './DataTable.svelte';
	import HoldersSkeleton from './skeletons/HoldersSkeleton.svelte';

	interface Staker {
		rank: number;
		userId: number;
		username: string;
		name: string;
		image: string | null;
		quantity: number;
		percentage: number;
		value: number;
	}

	interface StakersData {
		coinSymbol: string;
		totalStakers: number;
		totalStaked: number;
		stakers: Staker[];
	}

	let { coinSymbol } = $props<{ coinSymbol: string }>();

	let loading = $state(true);
	let stakersData = $state<StakersData | null>(null);
	let modalOpen = $state(false);

	async function fetchStakers() {
		try {
			const response = await fetch(`/api/coin/${coinSymbol}/stakers?limit=50`);
			if (!response.ok) {
				if (response.status === 404) return;
				throw new Error(m.failed_to_fetch_stakers());
			}
			stakersData = await response.json();
		} catch (e) {
			toast.error(m.failed_to_load_top_stakers());
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		if (coinSymbol) {
			loading = true;
			stakersData = null;
			fetchStakers();
		}
	});

	let stakersColumns = $derived([
		{
			key: 'rank',
			label: m.rank(),
			class: 'top-stakers-cell',
			render: (value: any) => `#${value}`
		},
		{
			key: 'user',
			label: m.user(),
			class: 'top-stakers-cell-2',
			render: (value: any, row: any) => ({
				component: 'user',
				image: row.image,
				name: row.name || m.anonymous(),
				username: row.username
			})
		},
		{
			key: 'quantity',
			label: m.staked(),
			class: 'top-stakers-cell-3',
			sortable: false,
			render: (value: any) => formatQuantity(value)
		},
		{
			key: 'percentage',
			label: '% of Pool',
			class: 'top-stakers-cell-4',
			sortable: false,
			render: (value: any) => ({
				component: 'badge',
				variant: 'secondary',
				text: `${value.toFixed(1)}%`
			})
		},
		{
			key: 'value',
			label: m.est_value(),
			class: 'top-stakers-cell-5',
			sortable: true,
			defaultSort: 'desc' as const,
			render: (value: any) => formatValue(value)
		}
	]);
</script>

<Card.Root
	class="card-5 {stakersData && stakersData.stakers.length > 3
		? 'top-stakers-card'
		: ''}"
	onclick={() => stakersData && stakersData.stakers.length > 3 && (modalOpen = true)}
>
	<Card.Header>
		<Card.Title class="inline-box">
			{#if stakersData && stakersData.stakers.length > 3}
				<button
					type="button"
					aria-haspopup="dialog"
					onclick={(event) => {
						event.stopPropagation();
						modalOpen = true;
					}}>{m.top_stakers()}</button
				>
			{:else}
				{m.top_stakers()}
			{/if}
		</Card.Title>
	</Card.Header>
	<Card.Content class="part-3">
		{#if loading}
			<HoldersSkeleton />
		{:else if !stakersData || stakersData.stakers.length === 0}
			<div class="spaced-5">
				<HugeiconsIcon icon={MoneyBag02Icon} class="top-stakers-icon-32" />
				<p class="note">{m.no_stakers_found()}</p>
			</div>
		{:else}
			<div class="stack-3">
				{#each stakersData.stakers.slice(0, 3) as staker}
					<div class="inline-box">
						<div
							class="inline-box-9"
						>
							<Avatar.Root class="top-stakers-avatar">
								<Avatar.Image
									src={getPublicUrl(staker.image)}
									alt={staker.name || staker.username}
								/>
								<Avatar.Fallback class="copy-3"
									>{(staker.name || staker.username).charAt(0)}</Avatar.Fallback
								>
							</Avatar.Root>
							<div class="sized">
								<p class="ellipsis">{staker.name || m.anonymous()}</p>
								<p class="fine-print-2">@{staker.username}</p>
							</div>
						</div>
						<div class="inline-box-10">
							<div class="part-5">
								<Badge variant="secondary" class="copy-3">{staker.percentage.toFixed(1)}%</Badge>
							</div>
							<div class="column-3">
								<p class="fine-print-5">
									{formatQuantity(staker.quantity)}
								</p>
								<p class="copy-11">
									{formatValue(staker.value)}
								</p>
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}

		{#if stakersData && stakersData.stakers.length > 3}
		{/if}
	</Card.Content>
</Card.Root>

<Dialog.Root bind:open={modalOpen}>
	<Dialog.Content
		class="top-stakers-dialog-content"
	>
		<Dialog.Header class="dialog-header">
			<Dialog.Title class="inline-box">
				<HugeiconsIcon icon={MoneyBag02Icon} class="icon-20" />
				{m.top_stakers_coinsymbol({ coinSymbol: stakersData?.coinSymbol ?? '' })}
			</Dialog.Title>
			<Dialog.Description>{m.this_list_is_limited_to_the_2()}</Dialog.Description>
		</Dialog.Header>

		<div class="sized-3">
			{#if stakersData && stakersData.stakers.length > 0}
				<ScrollArea class="top-stakers-scroll-area">
					<div class="spaced-6">
						<DataTable
							columns={stakersColumns}
							data={stakersData.stakers}
							onRowClick={(staker) => goto(`/user/${staker.username}`)}
							enableUserPreview={true}
							emptyTitle={m.no_stakers_found()}
							emptyDescription={m.this_coin_doesnt_have_any_stakers()}
						/>
					</div>
				</ScrollArea>
			{:else}
				<div class="center-3">
					<div>
						<HugeiconsIcon
							icon={MoneyBag02Icon}
							class="top-stakers-icon-48"
						/>
						<h3 class="title-2">{m.no_stakers_found()}</h3>
						<p class="tone-muted">{m.this_coin_doesnt_have_any_stakers()}</p>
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

	:global(.top-stakers-icon-32) {
		margin-inline: auto;
		margin-bottom: 0.5rem;
		height: 2rem;
		width: 2rem;
		color: var(--muted-foreground);
	}

	.inline-box-9 {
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

	:global(.top-stakers-avatar) {
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
	}

	.inline-box-10 {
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

	:global(.top-stakers-dialog-content) {
		display: flex;
		max-height: 90vh;
		width: 100%;
		max-width: calc(100% - 2rem);
		flex-direction: column;
	}

	@media (width >= 40rem) {
		:global(.top-stakers-dialog-content) {
			max-width: 800px;
		}
	}

	@media (width >= 48rem) {
		:global(.top-stakers-dialog-content) {
			max-width: 42rem;
		}
	}

	.sized-3 {
		min-height: 0;
		flex: 1;
	}

	:global(.top-stakers-scroll-area) {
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

	:global(.top-stakers-icon-48) {
		margin-inline: auto;
		margin-bottom: 1rem;
		height: 3rem;
		width: 3rem;
		color: var(--muted-foreground);
	}

	:global(.top-stakers-cell) {
		width: 10%;
		min-width: 60px;
	}

	:global(.top-stakers-cell-2) {
		width: 35%;
		min-width: 150px;
	}

	:global(.top-stakers-cell-3) {
		width: 20%;
		min-width: 100px;
		font-variant-numeric: tabular-nums;
	}

	:global(.top-stakers-cell-4) {
		width: 12%;
		min-width: 70px;
	}

	:global(.top-stakers-cell-5) {
		width: 23%;
		min-width: 90px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	:global(.top-stakers-card) {
		cursor: pointer;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		:global(.top-stakers-card:hover) {
			background-color: color-mix(in oklab, var(--card) 90%, transparent);
		}
	}
</style>
