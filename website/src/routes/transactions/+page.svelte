<script lang="ts">
	import { transactionNote } from '$lib/utils/promo';
	import { m } from '$lib/paraglide/messages';
	import PullToRefresh from '$lib/components/self/PullToRefresh.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Popover from '$lib/components/ui/popover';
	import * as Pagination from '$lib/components/ui/pagination';
	import * as Select from '$lib/components/ui/select';
	import * as Table from '$lib/components/ui/table';
	import { Input } from '$lib/components/ui/input';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import { Label } from '$lib/components/ui/label';
	import CoinIcon from '$lib/components/self/CoinIcon.svelte';
	import SEO from '$lib/components/self/SEO.svelte';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Search01Icon,
		Refresh01Icon,
		SlidersHorizontalIcon,
		ArrowLeft01Icon,
		ArrowRight01Icon,
		Invoice03Icon,
		ArrowDown01Icon,
		FileEditIcon
	} from '@hugeicons/core-free-icons';
	import { formatPrice, formatValue, formatQuantity, formatDate, debounce } from '$lib/utils';
	import { MediaQuery } from 'svelte/reactivity';

	let transactions = $state<any[]>([]);
	let totalCount = $state(0);
	let loading = $state(true);
	let searchQuery = $state($page.url.searchParams.get('search') || '');
	let typeFilter = $state($page.url.searchParams.get('type') || 'all');
	let sortBy = $state($page.url.searchParams.get('sortBy') || 'timestamp');
	let sortOrder = $state($page.url.searchParams.get('sortOrder') || 'desc');
	let showFilterPopover = $state(false);
	let currentPage = $state(parseInt($page.url.searchParams.get('page') || '1'));
	let expandedRows = $state<Set<number>>(new Set());

	function toggleRow(id: number) {
		const next = new Set(expandedRows);
		if (next.has(id)) {
			next.delete(id);
		} else {
			next.add(id);
		}
		expandedRows = next;
	}

	const isDesktop = new MediaQuery('(min-width: 768px)');
	let perPage = $derived(isDesktop.current ? 20 : 15);
	let siblingCount = $derived(isDesktop.current ? 1 : 0);

	const typeFilterOptions = [
		{ value: 'all', label: m.all_transactions() },
		{ value: 'BUY', label: m.buys_only() },
		{ value: 'SELL', label: m.sells_only() },
		{ value: 'BURN', label: m.burns_only() },
		{ value: 'TRANSFER_IN', label: m.received_transfers() },
		{ value: 'TRANSFER_OUT', label: m.sent_transfers() }
	];

	const sortOrderOptions = [
		{ value: 'desc', label: m.newest_first() },
		{ value: 'asc', label: m.oldest_first() }
	];

	const debouncedSearch = debounce(performSearch, 300);
	let previousSearchQueryForEffect = $state('');

	onMount(() => {
		fetchTransactions();
	});

	function updateURL() {
		const url = new URL($page.url);

		if (searchQuery) {
			url.searchParams.set('search', searchQuery);
		} else {
			url.searchParams.delete('search');
		}

		if (typeFilter !== 'all') {
			url.searchParams.set('type', typeFilter);
		} else {
			url.searchParams.delete('type');
		}

		if (sortBy !== 'timestamp') {
			url.searchParams.set('sortBy', sortBy);
		} else {
			url.searchParams.delete('sortBy');
		}

		if (sortOrder !== 'desc') {
			url.searchParams.set('sortOrder', sortOrder);
		} else {
			url.searchParams.delete('sortOrder');
		}

		if (currentPage !== 1) {
			url.searchParams.set('page', currentPage.toString());
		} else {
			url.searchParams.delete('page');
		}

		goto(url.toString(), { noScroll: true, replaceState: true });
	}

	let transactionsRequest: AbortController | null = null;

	async function fetchTransactions() {
		// Cancel the request in flight so an older, slower response cannot land on
		// top of the results for the current search.
		transactionsRequest?.abort();
		const controller = new AbortController();
		transactionsRequest = controller;

		loading = true;
		try {
			const params = new URLSearchParams({
				search: searchQuery,
				type: typeFilter,
				sortBy,
				sortOrder,
				page: currentPage.toString(),
				limit: perPage.toString()
			});

			const response = await fetch(`/api/transactions?${params}`, { signal: controller.signal });
			if (response.ok) {
				const result = await response.json();
				if (controller.signal.aborted) return;
				transactions = result.transactions;
				totalCount = result.total;
			} else {
				toast.error(m.failed_to_load_transactions());
			}
		} catch (e) {
			if (controller.signal.aborted) return;
			console.error('Failed to fetch transactions:', e);
			toast.error(m.failed_to_load_transactions());
		} finally {
			if (transactionsRequest === controller) loading = false;
		}
	}

	function performSearch() {
		currentPage = 1;
		fetchTransactions();
	}

	function updateSearchUrl() {
		updateURL();
	}

	function handleSearchKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			updateSearchUrl();
		}
	}

	$effect(() => {
		if (searchQuery !== previousSearchQueryForEffect) {
			debouncedSearch();
			previousSearchQueryForEffect = searchQuery;
		}
	});

	function handleSortChange(newSortBy: string) {
		if (sortBy === newSortBy) {
			sortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
		} else {
			sortBy = newSortBy;
			sortOrder = newSortBy === 'timestamp' ? 'desc' : 'desc';
		}
		currentPage = 1;
		updateURL();
		fetchTransactions();
	}

	function handleTypeFilterChange() {
		currentPage = 1;
		updateURL();
		fetchTransactions();
	}

	function handleSortOrderChange() {
		currentPage = 1;
		updateURL();
		fetchTransactions();
	}

	function resetFilters() {
		searchQuery = '';
		typeFilter = 'all';
		sortBy = 'timestamp';
		sortOrder = 'desc';
		currentPage = 1;

		goto('/transactions', { noScroll: true, replaceState: true });
		fetchTransactions();
		showFilterPopover = false;
	}

	function applyFilters() {
		currentPage = 1;
		updateURL();
		fetchTransactions();
		showFilterPopover = false;
	}

	let hasActiveFilters = $derived(
		searchQuery !== '' || typeFilter !== 'all' || sortBy !== 'timestamp' || sortOrder !== 'desc'
	);

	let totalPages = $derived(Math.ceil(totalCount / perPage));
	let startIndex = $derived((currentPage - 1) * perPage + 1);
	let endIndex = $derived(Math.min(currentPage * perPage, totalCount));

	function handlePageChange(page: number) {
		currentPage = page;
		updateURL();
		fetchTransactions();
	}

	let currentTypeFilterLabel = $derived(
		typeFilterOptions.find((option) => option.value === typeFilter)?.label || m.all_transactions()
	);
	let currentSortOrderLabel = $derived(
		sortOrderOptions.find((option) => option.value === sortOrder)?.label || m.newest_first()
	);
</script>

<SEO
	title={m.transactions_catplay()}
	description="View your complete trading history and transaction records in the Catplay cryptocurrency simulation game."
	noindex={true}
	keywords="trading history game, transaction records simulator, crypto trading log, virtual trading history"
/>

<PullToRefresh onRefresh={fetchTransactions} />

<div class="page">
	<header class="header">
		<div>
			<h1 class="input">{m.transactions()}</h1>
			<p class="note-3">
				{m.complete_record_of_your_trading_activity()}
			</p>

			<div class="inline-box-9">
				<div class="part-6">
					<HugeiconsIcon
						icon={Search01Icon}
						class="icon-3"
					/>
					<Input
						bind:value={searchQuery}
						placeholder={m.search_by_coin_name_or_symbol()}
						enterkeyhint="search"
						autocapitalize="off"
						autocorrect="off"
						spellcheck="false"
						class="transactions-input"
						onblur={updateSearchUrl}
						onkeydown={handleSearchKeydown}
					/>
				</div>

				<Popover.Root bind:open={showFilterPopover}>
					<Popover.Trigger>
						{#snippet child({ props })}
							<Button {...props} variant="outline" size="default" class="inline-box">
							<HugeiconsIcon icon={SlidersHorizontalIcon} class="" />
							{m.filters()}
							{#if hasActiveFilters}
								<Badge variant="secondary" class="transactions-badge">•</Badge>
							{/if}
						</Button>
						{/snippet}
					</Popover.Trigger>
					<Popover.Content class="transactions-popover-content" align="end">
						<div class="card-content-2">
							<div class="stack">
								<Label class="user-name">{m.sort_by()}</Label>
								<div class="grid-box-2">
									<Button
										variant={sortBy === 'timestamp' ? 'default' : 'outline'}
										size="sm"
										onclick={() => handleSortChange('timestamp')}
									>
										{m.date()}
									</Button>
									<Button
										variant={sortBy === 'totalBaseCurrencyAmount' ? 'default' : 'outline'}
										size="sm"
										onclick={() => handleSortChange('totalBaseCurrencyAmount')}
									>
										{m.amount_2()}
									</Button>
									<Button
										variant={sortBy === 'quantity' ? 'default' : 'outline'}
										size="sm"
										onclick={() => handleSortChange('quantity')}
									>
										{m.quantity()}
									</Button>
									<Button
										variant={sortBy === 'pricePerCoin' ? 'default' : 'outline'}
										size="sm"
										onclick={() => handleSortChange('pricePerCoin')}
									>
										{m.price()}
									</Button>
								</div>
							</div>

							<div class="stack">
								<Label class="user-name">{m.sort_order()}</Label>
								<Select.Root
									type="single"
									bind:value={sortOrder}
									onValueChange={handleSortOrderChange}
								>
									<Select.Trigger class="button">
										{currentSortOrderLabel}
									</Select.Trigger>
									<Select.Content>
										<Select.Group>
											{#each sortOrderOptions as option}
												<Select.Item value={option.value} label={option.label}>
													{option.label}
												</Select.Item>
											{/each}
										</Select.Group>
									</Select.Content>
								</Select.Root>
							</div>

							<div class="stack">
								<Label class="user-name">{m.transaction_type()}</Label>
								<Select.Root
									type="single"
									bind:value={typeFilter}
									onValueChange={handleTypeFilterChange}
								>
									<Select.Trigger class="button">
										{currentTypeFilterLabel}
									</Select.Trigger>
									<Select.Content>
										<Select.Group>
											{#each typeFilterOptions as option}
												<Select.Item value={option.value} label={option.label}>
													{option.label}
												</Select.Item>
											{/each}
										</Select.Group>
									</Select.Content>
								</Select.Root>
							</div>

							<div class="inline-box-10">
								<Button variant="outline" size="sm" onclick={resetFilters} class="part">
									{m.reset()}
								</Button>
								<Button size="sm" onclick={applyFilters} class="part">{m.apply()}</Button>
							</div>
						</div>
					</Popover.Content>
				</Popover.Root>

				<Button aria-label={m.refresh()} variant="outline" size="default" onclick={fetchTransactions} disabled={loading}>
					<HugeiconsIcon icon={Refresh01Icon} class="" />
				</Button>
			</div>
		</div>
	</header>

	{#if !loading && totalCount > 0}
		<div class="bar-5">
			<div class="note">
				{m.showing_startindex_endindex_of_totalcount_transa({ startIndex, endIndex, totalCount })}
			</div>
			{#if hasActiveFilters}
				<Button variant="link" size="sm" onclick={resetFilters} class="transactions-button">
					{m.clear_all_filters()}
				</Button>
			{/if}
		</div>
	{/if}

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.history()}</Card.Title>
			<Card.Description>{m.complete_record_of_your_trading_activity_2()}</Card.Description>
		</Card.Header>
		<Card.Content>
			{#if loading}
				<div class="card-content-2">
					{#each Array(10) as _}
						<div class="placeholder-2"></div>
					{/each}
				</div>
			{:else if transactions.length === 0}
				<div class="spaced-2">
					<div
						class="center-3"
					>
						<HugeiconsIcon icon={Invoice03Icon} class="transactions-icon-24" />
					</div>
					<h3 class="title-2">{m.no_transactions_found()}</h3>
					<p class="tone-muted">
						{hasActiveFilters
							? m.no_transactions_match_your_current_filters()
							: m.you_havent_made_any_trades_or()}
					</p>
				</div>
			{:else}
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head class="transactions-table-head">{m.type()}</Table.Head>
							<Table.Head class="transactions-table-head-2">{m.asset()}</Table.Head>
							<Table.Head class="transactions-table-head-3">{m.sender()}</Table.Head>
							<Table.Head class="transactions-table-head-3">{m.receiver()}</Table.Head>
							<Table.Head class="transactions-table-head-4">{m.quantity()}</Table.Head>
							<Table.Head class="transactions-table-head-5">{m.price()}</Table.Head>
							<Table.Head class="transactions-table-head-5">{m.total()}</Table.Head>
							<Table.Head class="transactions-table-head-6">{m.date()}</Table.Head>
							<Table.Head class="transactions-table-head-7"><span class="sr-only">{m.show_details()}</span></Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each transactions as tx (tx.id)}
							{@const isExpanded = expandedRows.has(tx.id)}
							{@const note = transactionNote(tx)}
							{@const hasNote = tx.isTransfer && note}
							<Table.Row
								class="transactions-table-row"
								onclick={() => toggleRow(tx.id)}
							>
								<Table.Cell>
									{#if tx.isTransfer}
										<Badge variant="default" class="copy-3">
											{tx.isIncoming ? m.received() : m.sent_2()}
										</Badge>
									{:else}
										<Badge
											variant={tx.type === 'BUY'
												? 'success'
												: tx.type === 'BURN'
													? 'fire'
													: 'destructive'}
											class="copy-3"
										>
											{tx.type === 'BUY' ? m.buy_2() : tx.type === 'BURN' ? m.burn() : m.sell_2()}
										</Badge>
									{/if}
								</Table.Cell>
								<!-- Asset – link stops propagation so clicking coin navigates, not expands -->
								<Table.Cell>
									{#if tx.isTransfer && !tx.isCoinTransfer}
										<span class="copy-2">{m.cash()}</span>
									{:else if tx.coin}
										<a
											href="/coin/{tx.coin.symbol}"
											class="link-2"
											onclick={(e) => e.stopPropagation()}
										>
											<CoinIcon icon={tx.coin.icon} symbol={tx.coin.symbol} size={6} />
											<span class="ellipsis-5">*{tx.coin.symbol}</span>
										</a>
									{/if}
								</Table.Cell>
								<Table.Cell>
									{#if tx.isTransfer && tx.sender}
										<span class="copy-2">{tx.sender}</span>
									{:else}
										<span class="tone-muted">-</span>
									{/if}
								</Table.Cell>
								<Table.Cell>
									{#if tx.isTransfer && tx.recipient}
										<span class="copy-2">{tx.recipient}</span>
									{:else}
										<span class="tone-muted">-</span>
									{/if}
								</Table.Cell>
								<Table.Cell class="badge">
									{#if tx.isTransfer && tx.quantity === 0}
										<span class="tone-muted">-</span>
									{:else}
										{formatQuantity(tx.quantity)}
									{/if}
								</Table.Cell>
								<Table.Cell class="badge">
									{#if tx.isTransfer || tx.pricePerCoin === 0}
										<span class="tone-muted">-</span>
									{:else}
										${formatPrice(tx.pricePerCoin)}
									{/if}
								</Table.Cell>
								<Table.Cell class="copy-10">
									{tx.type === 'TRANSFER_IN' || tx.type === 'BUY' ? '+' : '-'}{#if tx.currencyType === 'gems'}
										{m.totalbasecurrencyamount_gems({ totalBaseCurrencyAmount: tx.totalBaseCurrencyAmount })}
									{:else}
										{formatValue(tx.totalBaseCurrencyAmount)}
									{/if}
								</Table.Cell>
								<Table.Cell class="note">
									{formatDate(tx.timestamp)}
								</Table.Cell>
								<Table.Cell class="transactions-table-cell">
									<!-- The click bubbles to the row, which does the toggling. -->
									<button
										type="button"
										class="row-toggle"
										aria-expanded={isExpanded}
										aria-label={m.show_details()}
									>
										<HugeiconsIcon
											icon={ArrowDown01Icon}
											class="transactions-icon {isExpanded
												? 'transactions-icon-2'
												: ''} {hasNote ? '' : 'transactions-icon-3'}"
										/>
									</button>
								</Table.Cell>
							</Table.Row>
							{#if isExpanded}
								<Table.Row class="transactions-table-row-2">
									<Table.Cell colspan={9} class="transactions-table-cell-2">
										<div class="inline-box-11">
											<HugeiconsIcon
												icon={FileEditIcon}
												class="transactions-icon-4"
											/>
											{#if hasNote}
												<p class="copy-11">{note}</p>
											{:else}
												<p class="note-8">
													{m.no_note_attached_to_this_transfer()}
												</p>
											{/if}
										</div>
									</Table.Cell>
								</Table.Row>
							{/if}
						{/each}
					</Table.Body>
				</Table.Root>
			{/if}
		</Card.Content>
	</Card.Root>

	{#if !loading && totalPages > 1}
		<div class="inline-box-12">
			<Pagination.Root
				count={totalCount}
				{perPage}
				{siblingCount}
				page={currentPage}
				onPageChange={handlePageChange}
			>
				{#snippet children({ pages, currentPage: paginationCurrentPage })}
					<Pagination.Content>
						<Pagination.Item>
							<Pagination.PrevButton>
								<HugeiconsIcon icon={ArrowLeft01Icon} class="" />
								<span class="part-5">{m.previous()}</span>
							</Pagination.PrevButton>
						</Pagination.Item>
						{#each pages as page (page.key)}
							{#if page.type === 'ellipsis'}
								<Pagination.Item>
									<Pagination.Ellipsis />
								</Pagination.Item>
							{:else}
								<Pagination.Item>
									<Pagination.Link {page} isActive={paginationCurrentPage === page.value}>
										{page.value}
									</Pagination.Link>
								</Pagination.Item>
							{/if}
						{/each}
						<Pagination.Item>
							<Pagination.NextButton>
								<span class="part-5">{m.next()}</span>
								<HugeiconsIcon icon={ArrowRight01Icon} class="" />
							</Pagination.NextButton>
						</Pagination.Item>
					</Pagination.Content>
				{/snippet}
			</Pagination.Root>
		</div>
	{/if}
</div>

<style>
	.inline-box-9 {
		display: flex;
		max-width: 42rem;
		align-items: center;
		gap: 0.5rem;
	}

	:global(.transactions-input) {
		padding-right: 1rem;
		padding-left: 2.5rem;
	}

	:global(.transactions-badge) {
		height: 1.25rem;
		width: 1.25rem;
		border-radius: 9999px;
		padding: 0;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	:global(.transactions-popover-content) {
		width: 20rem;
		padding: 1rem;
	}

	.inline-box-10 {
		display: flex;
		gap: 0.5rem;
		padding-top: 0.5rem;
	}

	:global(.transactions-button) {
		height: auto;
		padding: 0;
	}

	.placeholder-2 {
		height: 4rem;
		animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		border-radius: var(--radius);
		background-color: var(--muted);
	}

	.center-3 {
		margin-inline: auto;
		margin-bottom: 1rem;
		display: flex;
		height: 3rem;
		width: 3rem;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background-color: var(--muted);
	}

	:global(.transactions-icon-24) {
		height: 1.5rem;
		width: 1.5rem;
		color: var(--muted-foreground);
	}

	:global(.transactions-table-head) {
		width: 10%;
		min-width: 80px;
	}

	:global(.transactions-table-head-2) {
		width: 20%;
		min-width: 120px;
	}

	:global(.transactions-table-head-3) {
		width: 12%;
		min-width: 80px;
	}

	:global(.transactions-table-head-4) {
		width: 15%;
		min-width: 100px;
		font-variant-numeric: tabular-nums;
	}

	:global(.transactions-table-head-5) {
		width: 15%;
		min-width: 80px;
		font-variant-numeric: tabular-nums;
	}

	:global(.transactions-table-head-6) {
		width: 25%;
		min-width: 120px;
	}

	:global(.transactions-table-head-7) {
		width: 2rem;
	}

	:global(.transactions-table-row) {
		cursor: pointer;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
		-webkit-user-select: none;
		user-select: none;
	}

	@media (hover: hover) {
		:global(.transactions-table-row:hover) {
			background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		}
	}

	.link-2 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	@media (hover: hover) {
		.link-2:hover {
			text-decoration-line: underline;
		}
	}

	.ellipsis-5 {
		max-width: 11rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-weight: 500;
	}

	:global(.transactions-table-cell) {
		width: 2rem;
		text-align: right;
	}

	:global(.transactions-icon) {
		height: 1rem;
		width: 1rem;
		color: var(--muted-foreground);
		transition-property: transform, translate, scale, rotate;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 200ms;
	}

	:global(.transactions-table-row-2) {
		background-color: color-mix(in oklab, var(--muted) 30%, transparent);
	}

	@media (hover: hover) {
		:global(.transactions-table-row-2:hover) {
			background-color: color-mix(in oklab, var(--muted) 30%, transparent);
		}
	}

	:global(.transactions-table-cell-2) {
		padding-inline: 1.5rem;
		padding-block: 0.75rem;
	}

	.inline-box-11 {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(.transactions-icon-4) {
		margin-top: 0.125rem;
		height: 1rem;
		width: 1rem;
		flex-shrink: 0;
		color: var(--muted-foreground);
	}

	.copy-11 {
		white-space: pre-wrap;
		color: var(--foreground);
	}

	.note-8 {
		color: var(--muted-foreground);
		font-style: italic;
	}

	.inline-box-12 {
		margin-top: 2rem;
		display: flex;
		justify-content: center;
	}

	:global(.transactions-icon-2) {
		rotate: 180deg;
	}

	:global(.transactions-icon-3) {
		opacity: 30%;
	}

	.row-toggle {
		display: inline-flex;
		min-width: 1.5rem;
		min-height: 1.5rem;
		align-items: center;
		justify-content: center;
		cursor: pointer;
	}
</style>
