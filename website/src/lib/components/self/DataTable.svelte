<script lang="ts">
	import { onRowKey, onSurface } from '$lib/utils/keyboard';
	import * as Table from '$lib/components/ui/table';
	import * as Avatar from '$lib/components/ui/avatar';
	import * as HoverCard from '$lib/components/ui/hover-card';
	import { Badge } from '$lib/components/ui/badge';
	import CoinIcon from './CoinIcon.svelte';
	import UserProfilePreview from './UserProfilePreview.svelte';
	import UserName from './UserName.svelte';
	import { cn, getPublicUrl } from '$lib/utils';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ArrowUp01Icon, ArrowDown01Icon, ArrowUpDownIcon } from '@hugeicons/core-free-icons';
	import { m } from '$lib/paraglide/messages';

	interface Column {
		key: string;
		label: string;
		class?: string;
		sortable?: boolean;
		defaultSort?: boolean | 'asc' | 'desc';
		render?: (value: any, row: any, index: number) => any;
	}

	let {
		columns,
		data,
		onRowClick,
		emptyMessage = 'No data available',
		emptyIcon,
		emptyTitle = m.no_data(),
		emptyDescription = '',
		enableUserPreview = false,
		mobileColumnOrder,
		onUserClick
	}: {
		columns: Column[];
		data: any[];
		onRowClick?: (row: any) => void;
		emptyMessage?: string;
		emptyIcon?: any;
		emptyTitle?: string;
		emptyDescription?: string;
		enableUserPreview?: boolean;
		mobileColumnOrder?: string[];
		onUserClick?: (row: any) => void;
	} = $props();

	let displayColumns = $derived.by(() => {
		const plain = columns.map((col) => ({
			column: col,
			id: col.key,
			headClass: col.class || 'data-table-cell',
			cellClass: col.class
		}));
		if (!mobileColumnOrder?.length) return plain;
		const phoneFirst = mobileColumnOrder
			.map((key) => columns.find((col) => col.key === key))
			.filter((col): col is Column => !!col)
			.map((col) => ({
				column: col,
				id: `${col.key}:phone`,
				headClass: cn(col.class || 'data-table-cell', 'data-table-cell-2'),
				cellClass: cn(col.class, 'data-table-cell-2')
			}));
		return [
			...phoneFirst,
			...plain.map((entry) =>
				mobileColumnOrder.includes(entry.id)
					? {
							...entry,
							headClass: cn(entry.headClass, 'data-table-cell-3'),
							cellClass: cn(entry.cellClass, 'data-table-cell-3')
						}
					: entry
			)
		];
	});

	const defaultSortColumn = $derived(columns.find((col) => col.defaultSort));
	let sortColumn = $state<string | null>(null);
	let sortDirection = $state<'asc' | 'desc'>('desc');

	$effect(() => {
		if (sortColumn === null && defaultSortColumn) {
			sortColumn = defaultSortColumn.key;
			sortDirection = defaultSortColumn.defaultSort === 'asc' ? 'asc' : 'desc';
		}
	});

	let sortedData = $derived.by(() => {
		if (!sortColumn) return data;

		return [...data].sort((a, b) => {
			let aValue = a[sortColumn!];
			let bValue = b[sortColumn!];

			// Handle numeric values
			if (typeof aValue === 'string' && !isNaN(Number(aValue))) {
				aValue = Number(aValue);
			}
			if (typeof bValue === 'string' && !isNaN(Number(bValue))) {
				bValue = Number(bValue);
			}

			// Handle null/undefined values
			if (aValue == null && bValue == null) return 0;
			if (aValue == null) return sortDirection === 'asc' ? -1 : 1;
			if (bValue == null) return sortDirection === 'asc' ? 1 : -1;

			// Compare values
			if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
			if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
			return 0;
		});
	});

	function handleSort(columnKey: string) {
		if (sortColumn === columnKey) {
			sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
		} else {
			sortColumn = columnKey;
			sortDirection = 'desc';
		}
	}

	function handleUserClick(event: MouseEvent, row: any) {
		if (!onUserClick) return;
		event.stopPropagation();
		onUserClick(row);
	}

	function renderCell(column: any, row: any, value: any, index: number) {
		if (column.render) {
			const rendered = column.render(value, row, index);
			if (rendered?.component === 'badge') {
				return {
					type: 'badge',
					variant: rendered.variant || 'default',
					text: rendered.text,
					icon: rendered.icon,
					class: rendered.class || ''
				};
			}
			if (rendered?.component === 'coin') {
				return {
					type: 'coin',
					icon: rendered.icon,
					symbol: rendered.symbol,
					name: rendered.name,
					size: rendered.size || 6
				};
			}
			if (rendered?.component === 'text') {
				return {
					type: 'text',
					text: rendered.text,
					class: rendered.class || ''
				};
			}
			if (rendered?.component === 'rank') {
				return {
					type: 'rank',
					icon: rendered.icon,
					color: rendered.color,
					number: rendered.number
				};
			}
			if (rendered?.component === 'user') {
				return {
					type: 'user',
					image: rendered.image,
					name: rendered.name,
					username: rendered.username,
					nameColor: rendered.nameColor,
					founderBadge: rendered.founderBadge
				};
			}
			if (typeof rendered === 'string') {
				return { type: 'text', text: rendered };
			}
		}
		return { type: 'text', text: value };
	}
</script>

{#if data.length === 0}
	<div class="spaced-2">
		{#if emptyIcon}
			<div class="center-3">
				<emptyIcon class="note-8"></emptyIcon>
			</div>
		{/if}
		<h3 class="title-2">{emptyTitle}</h3>
		<p class="tone-muted">{emptyDescription || emptyMessage}</p>
	</div>
{:else}
	<Table.Root>
		<Table.Header>
			<Table.Row>
				{#each displayColumns as { column, id, headClass } (id)}
					<Table.Head class="{headClass} column-heading">
						{#if column.sortable}
							<button
								onclick={() => handleSort(column.key)}
								class="button-3"
							>
								{column.label}
								{#if sortColumn === column.key}
									{#if sortDirection === 'asc'}
										<HugeiconsIcon icon={ArrowUp01Icon} class="data-table-icon-16" />
									{:else}
										<HugeiconsIcon icon={ArrowDown01Icon} class="data-table-icon-16" />
									{/if}
								{:else}
									<HugeiconsIcon icon={ArrowUpDownIcon} class="data-table-icon-16-2" />
								{/if}
							</button>
						{:else}
							{column.label}
						{/if}
					</Table.Head>
				{/each}
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#each sortedData as row, index (row.symbol || row.id || index)}
				<Table.Row
					class={onRowClick ? 'data-table-table-row' : ''}
					onclick={onRowClick ? onSurface(() => onRowClick(row)) : undefined}
					tabindex={onRowClick ? 0 : undefined}
					onkeydown={onRowClick ? onRowKey(() => onRowClick(row)) : undefined}
				>
					{#each displayColumns as { column, id, cellClass } (id)}
						<Table.Cell class={cellClass}>
							{@const cellData = renderCell(column, row, row[column.key], index)}
							{#if cellData.type === 'badge'}
								<Badge variant={cellData.variant} class={cellData.class}>
									{#if cellData.icon === 'arrow-up'}
										<HugeiconsIcon icon={ArrowUp01Icon} class="icon-2" />
									{:else if cellData.icon === 'arrow-down'}
										<HugeiconsIcon icon={ArrowDown01Icon} class="icon-2" />
									{/if}
									{cellData.text}
								</Badge>
							{:else if cellData.type === 'coin'}
								<div class="inline-box-6">
									<CoinIcon icon={cellData.icon} symbol={cellData.symbol} size={cellData.size} />
									<span class="ellipsis-5">{cellData.name}</span>
								</div>
							{:else if cellData.type === 'rank'}
								<div class="inline-box">
									<span class="tone-muted">{cellData.number}</span>
								</div>
							{:else if cellData.type === 'user'}
								{#if enableUserPreview}
									<HoverCard.Root>
										<HoverCard.Trigger
											class="data-table-hover-card-trigger"
											href="/user/{cellData.username}"
										>
											<div class="inline-box">
												<Avatar.Root class="data-table-avatar">
													<Avatar.Image src={getPublicUrl(cellData.image)} alt={cellData.name} />
													<Avatar.Fallback class="copy-3">
														{cellData.name?.charAt(0) || '?'}
													</Avatar.Fallback>
												</Avatar.Root>
												<div class="column-3">
													<UserName
														name={cellData.name}
														nameColor={cellData.nameColor}
														username={cellData.username}
														founderBadge={cellData.founderBadge}
														class="user-name"
													/>
													<span class="fine-print-6">@{cellData.username}</span>
												</div>
											</div>
										</HoverCard.Trigger>
										<HoverCard.Content class="hover-card-content">
											<UserProfilePreview userId={row.userId} />
										</HoverCard.Content>
									</HoverCard.Root>
								{:else}
									<button
										type="button"
										class="data-table-hover-card-trigger"
										onclick={(event) => handleUserClick(event, row)}
									>
										<Avatar.Root class="data-table-avatar">
											<Avatar.Image src={getPublicUrl(cellData.image)} alt={cellData.name} />
											<Avatar.Fallback class="copy-3"
												>{cellData.name?.charAt(0) || '?'}</Avatar.Fallback
											>
										</Avatar.Root>
										<div class="column-3">
											<UserName
												name={cellData.name}
												nameColor={cellData.nameColor}
												username={cellData.username}
												founderBadge={cellData.founderBadge}
												class="user-name"
											/>
											<span class="fine-print-6">@{cellData.username}</span>
										</div>
									</button>
								{/if}
							{:else if cellData.type === 'text'}
								<span class={cellData.class}>{cellData.text}</span>
							{/if}
						</Table.Cell>
					{/each}
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
{/if}

<style>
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

	.note-8 {
		height: 1.5rem;
		width: 1.5rem;
		color: var(--muted-foreground);
	}

	.button-3 {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.button-3:hover {
			color: var(--foreground);
		}
	}

	:global(.data-table-icon-16) {
		height: 1rem;
		width: 1rem;
		color: var(--primary);
	}

	:global(.data-table-icon-16-2) {
		height: 1rem;
		width: 1rem;
		opacity: 50%;
	}

	.ellipsis-5 {
		max-width: 6.5rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-weight: 500;
	}

	@media (width >= 40rem) {
		.ellipsis-5 {
			max-width: 11rem;
		}
	}

	:global(.data-table-hover-card-trigger) {
		display: flex;
		width: 100%;
		align-items: center;
		gap: 0.5rem;
		text-align: left;
	}

	:global(.data-table-avatar) {
		height: 1.75rem;
		width: 1.75rem;
		flex-shrink: 0;
	}

	.column-3 {
		display: flex;
		max-width: 7.5rem;
		min-width: 0;
		flex-direction: column;
		align-items: flex-start;
	}

	@media (width >= 40rem) {
		.column-3 {
			max-width: 16rem;
		}
	}

	.fine-print-6 {
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	:global(.data-table-cell) {
		min-width: 80px;
	}

	@media (width >= 40rem) {
		:global(.data-table-cell-2) {
			display: none;
		}
	}

	@media (width < 40rem) {
		:global(.data-table-cell-3) {
			display: none;
		}
	}

	:global(.data-table-table-row) {
		cursor: pointer;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		:global(.data-table-table-row:hover) {
			background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		}
	}

	@media (pointer: coarse) {
		:global(.data-table-table-row:active) {
			background-color: var(--muted);
		}
	}

	/* Headings keep a column's width and alignment, not the look of its values */
	:global(.column-heading) {
		color: var(--muted-foreground) !important;
		font-size: 0.75rem !important;
		font-weight: 500 !important;
		line-height: 1rem !important;
	}
</style>
