<script lang="ts">
	import { onSurface } from '$lib/utils/keyboard';
	import { m } from '$lib/paraglide/messages';
	import { translateText } from '$lib/i18n';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import { Input } from '$lib/components/ui/input';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Search01Icon,
		UserGroupIcon,
		Add01Icon,
		Locker01Icon,
		Globe02Icon,
		Refresh01Icon
	} from '@hugeicons/core-free-icons';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import { USER_DATA } from '$lib/stores/user-data';
	import { formatValue } from '$lib/utils';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Label } from '$lib/components/ui/label';
	import { Textarea } from '$lib/components/ui/textarea';
	import { Switch } from '$lib/components/ui/switch';

	let allGroups = $state<any[]>([]);
	let myGroups = $state<any[]>([]);
	let loading = $state(true);
	let myLoading = $state(true);
	let search = $state('');
	let page = $state(1);
	let totalPages = $state(1);
	let createOpen = $state(false);
	let creating = $state(false);

	let newName = $state('');
	let newDesc = $state('');
	let newPublic = $state(true);

	const CREATION_COST = 500;

	onMount(async () => {
		await Promise.all([fetchGroups(), fetchMyGroups()]);
	});

	async function fetchGroups() {
		loading = true;
		try {
			const params = new URLSearchParams({ page: page.toString() });
			if (search) params.set('search', search);
			const r = await fetch(`/api/groups?${params}`);
			if (r.ok) {
				const d = await r.json();
				allGroups = d.groups;
				totalPages = d.totalPages;
			}
		} catch {
			toast.error(m.failed_to_load_groups());
		} finally {
			loading = false;
		}
	}

	async function fetchMyGroups() {
		if (!$USER_DATA) {
			myLoading = false;
			return;
		}
		myLoading = true;
		try {
			const r = await fetch('/api/groups?mine=true');
			if (r.ok) myGroups = (await r.json()).groups;
		} catch {
		} finally {
			myLoading = false;
		}
	}

	async function handleCreate() {
		if (!newName.trim()) {
			toast.error(m.name_required());
			return;
		}
		creating = true;
		try {
			const r = await fetch('/api/groups', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name: newName, description: newDesc, isPublic: newPublic })
			});
			const d = await r.json();
			if (!r.ok) {
				toast.error(translateText(d.message || m.failed_to_create_group()));
				return;
			}
			toast.success(m.group_created());
			createOpen = false;
			newName = '';
			newDesc = '';
			newPublic = true;
			goto(`/groups/${d.group.id}`);
		} catch {
			toast.error(m.failed_to_create_group());
		} finally {
			creating = false;
		}
	}

	let searchTimeout: any;
	function onSearchInput() {
		clearTimeout(searchTimeout);
		searchTimeout = setTimeout(() => {
			page = 1;
			fetchGroups();
		}, 400);
	}
</script>

<Dialog.Root bind:open={createOpen}>
	<Dialog.Content class="dialog-content">
		<Dialog.Header>
			<Dialog.Title>{m.create_a_group()}</Dialog.Title>
			<Dialog.Description
				>{m.costs_creation_cost_to_create_a({ CREATION_COST })}</Dialog.Description
			>
		</Dialog.Header>
		<div class="card-content-2">
			<div class="stack-2">
				<Label>{m.name()}</Label>
				<Input bind:value={newName} placeholder={m.my_awesome_group()} maxlength={50} />
				<p class="fine-print">{m.letters_numbers_spaces_dashes_underscores()}</p>
			</div>
			<div class="stack-2">
				<Label>{m.description()}</Label>
				<Textarea
					bind:value={newDesc}
					placeholder={m.what_is_this_group_about()}
					maxlength={500}
					rows={3}
				/>
			</div>
			<div class="bar-6">
				<div>
					<p class="user-name">{m.public_group()}</p>
					<p class="fine-print">{m.anyone_can_join_without_approval()}</p>
				</div>
				<Switch aria-label={m.public_group()} bind:checked={newPublic} />
			</div>
		</div>
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (createOpen = false)}>{m.cancel()}</Button>
			<Button onclick={handleCreate} disabled={creating || !newName.trim()}>
				{creating ? m.creating() : m.create_creation_cost({ CREATION_COST })}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<div class="page">
	<header class="header">
		<div class="column-2">
			<div>
				<h1>{m.groups()}</h1>
				<p class="tone-muted">{m.join_communities_and_manage_a_shared()}</p>
			</div>
			{#if $USER_DATA}
				<Button onclick={() => (createOpen = true)}>
					<HugeiconsIcon icon={Add01Icon} class="" />
					{m.create_group()}
				</Button>
			{/if}
		</div>
	</header>

	{#if $USER_DATA && myGroups.length > 0}
		<section class="header">
			<h2 class="title-3">{m.my_groups()}</h2>
			{#if myLoading}
				<div class="grid-box-5">
					{#each Array(3) as _}<Skeleton class="groups-skeleton" />{/each}
				</div>
			{:else}
				<div class="grid-box-5">
					{#each myGroups as g}
						<button
							class="button-3"
							onclick={() => goto(`/groups/${g.id}`)}
						>
							<div class="bar">
								<span class="copy-5">{g.name}</span>
								<div class="inline-box-9">
									<Badge
										variant={g.role === 'owner'
											? 'default'
											: g.role === 'admin'
												? 'secondary'
												: 'outline'}
										class="groups-badge">{g.role}</Badge
									>
									{#if !g.isPublic}<HugeiconsIcon
											icon={Locker01Icon}
											class="groups-icon-12"
										/>{/if}
								</div>
							</div>
							{#if g.description}<p class="note-8">
									{g.description}
								</p>{/if}
							<p class="fine-print">{m.membercount_members({ memberCount: g.memberCount })}</p>
						</button>
					{/each}
				</div>
			{/if}
		</section>
	{/if}

	<section>
		<div class="inline-box-10">
			<div class="part-6">
				<HugeiconsIcon
					icon={Search01Icon}
					class="icon-3"
				/>
				<Input
					bind:value={search}
					oninput={onSearchInput}
					placeholder={m.search_groups()}
					class="groups-input"
				/>
			</div>
			<Button aria-label={m.refresh()}
				variant="outline"
				onclick={() => {
					page = 1;
					fetchGroups();
				}}
				disabled={loading}
			>
				<HugeiconsIcon icon={Refresh01Icon} class="" />
			</Button>
		</div>

		{#if loading}
			<div class="grid-box-5">
				{#each Array(6) as _}<Skeleton class="groups-skeleton-2" />{/each}
			</div>
		{:else if allGroups.length === 0}
			<div class="column-3">
				<HugeiconsIcon icon={UserGroupIcon} class="groups-icon" />
				<p class="tone-muted">{m.no_groups_found()}</p>
			</div>
		{:else}
			<div class="grid-box-5">
				{#each allGroups as g}
					<Card.Root class="groups-card"
						onclick={onSurface(() => goto(`/groups/${g.id}`))}
					>
						<Card.Header>
							<div class="bar">
								<Card.Title><a href="/groups/{g.id}">{g.name}</a></Card.Title>
								<HugeiconsIcon
									icon={g.isPublic ? Globe02Icon : Locker01Icon}
									class="icon-16-2"
								/>
							</div>
							{#if g.ownerName}
								<Card.Description class="copy-3">{m.by_ownername({ ownerName: g.ownerName })}</Card.Description>
							{/if}
						</Card.Header>
						<Card.Content>
							{#if g.description}
								<p class="note-9">{g.description}</p>
							{/if}
							<div class="inline-box-11">
								<span>{m.membercount_members({ memberCount: g.memberCount })}</span>
								<span>{m.treasury_treasurybalance({ treasuryBalance: formatValue(Number(g.treasuryBalance)) })}</span>
							</div>
						</Card.Content>
					</Card.Root>
				{/each}
			</div>

			{#if totalPages > 1}
				<div class="inline-box-12">
					<Button
						variant="outline"
						size="sm"
						disabled={page <= 1}
						onclick={() => {
							page--;
							fetchGroups();
						}}>{m.previous()}</Button
					>
					<span class="inline-box-13">{page} / {totalPages}</span>
					<Button
						variant="outline"
						size="sm"
						disabled={page >= totalPages}
						onclick={() => {
							page++;
							fetchGroups();
						}}>{m.next()}</Button
					>
				</div>
			{/if}
		{/if}
	</section>
</div>

<style>
	.title-3 {
		margin-bottom: 1rem;
		font-size: 1.25rem;
		line-height: 1.4;
		font-weight: 700;
	}

	.grid-box-5 {
		display: grid;
		gap: 1rem;
	}

	@media (width >= 40rem) {
		.grid-box-5 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (width >= 64rem) {
		.grid-box-5 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	:global(.groups-skeleton) {
		height: 8rem;
		border-radius: var(--radius-xl);
	}

	.button-3 {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		border-radius: var(--radius-xl);
		border-style: solid;
		border-width: 1px;
		padding: 1rem;
		text-align: left;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.button-3:hover {
			background-color: color-mix(in oklab, var(--card) 80%, transparent);
		}
	}

	.inline-box-9 {
		display: flex;
		gap: 0.25rem;
	}

	:global(.groups-badge) {
		font-size: 0.75rem;
		line-height: 1.3333;
		text-transform: capitalize;
	}

	:global(.groups-icon-12) {
		height: 0.75rem;
		width: 0.75rem;
		color: var(--muted-foreground);
	}

	.note-8 {
		overflow: hidden;
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.inline-box-10 {
		margin-bottom: 1rem;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	:global(.groups-input) {
		padding-left: 2.5rem;
	}

	:global(.groups-skeleton-2) {
		height: 10rem;
		border-radius: var(--radius-xl);
	}

	.column-3 {
		display: flex;
		height: 15rem;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 1rem;
		text-align: center;
	}

	:global(.groups-icon) {
		height: 4rem;
		width: 4rem;
		color: color-mix(in oklab, var(--muted-foreground) 40%, transparent);
	}

	:global(.groups-card) {
		cursor: pointer;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		:global(.groups-card:hover) {
			background-color: color-mix(in oklab, var(--card) 80%, transparent);
		}
	}

	.note-9 {
		margin-bottom: 0.5rem;
		overflow: hidden;
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.inline-box-11 {
		display: flex;
		gap: 1rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.inline-box-12 {
		margin-top: 1.5rem;
		display: flex;
		justify-content: center;
		gap: 0.5rem;
	}

	.inline-box-13 {
		display: flex;
		align-items: center;
		font-size: 0.875rem;
		line-height: 1.4286;
	}
</style>
