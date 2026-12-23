<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import * as Avatar from '$lib/components/ui/avatar';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Input } from '$lib/components/ui/input';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import UserName from '$lib/components/self/UserName.svelte';
	import { getPublicUrl } from '$lib/utils';

	type Player = {
		id: number;
		name: string;
		username: string;
		image: string | null;
		nameColor?: string | null;
	};

	let {
		open = $bindable(false),
		title,
		players,
		loading = false,
		emptyMessage = 'Nobody here yet.',
		footnote = ''
	}: {
		open?: boolean;
		title: string;
		players: Player[];
		loading?: boolean;
		emptyMessage?: string;
		footnote?: string;
	} = $props();

	let query = $state('');

	let filtered = $derived.by(() => {
		const q = query.trim().toLowerCase().replace(/^@/, '');
		if (!q) return players;
		return players.filter(
			(p) => p.username.toLowerCase().includes(q) || p.name?.toLowerCase().includes(q)
		);
	});

	$effect(() => {
		if (!open) query = '';
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="player-list-dialog-dialog-content">
		<Dialog.Header>
			<Dialog.Title>{title}</Dialog.Title>
		</Dialog.Header>
		{#if loading}
			<div class="stack">
				{#each Array(5) as _}
					<div class="inline-box">
						<Skeleton class="player-list-dialog-skeleton" />
						<Skeleton class="player-list-dialog-skeleton-2" />
					</div>
				{/each}
			</div>
		{:else if players.length === 0}
			<p class="note-8">{emptyMessage}</p>
		{:else}
			<Input bind:value={query} placeholder={m.filter_players()} />
			<div class="sized-3">
				{#each filtered as player (player.id)}
					<a
						href={`/user/${player.username}`}
						onclick={() => (open = false)}
						class="link-2"
					>
						<Avatar.Root class="player-list-dialog-avatar">
							<Avatar.Image src={getPublicUrl(player.image)} alt={player.name} />
							<Avatar.Fallback class="player-list-dialog-avatar-fallback">
								{player.name?.charAt(0)?.toUpperCase() ?? '?'}
							</Avatar.Fallback>
						</Avatar.Root>
						<span class="ellipsis-3">
							<UserName name={player.name} nameColor={player.nameColor} />
						</span>
						<span class="fine-print-6">
							@{player.username}
						</span>
					</a>
				{:else}
					<p class="note-8">{m.no_one_matches_query({ query })}</p>
				{/each}
			</div>
			{#if footnote}
				<p class="fine-print-4">{footnote}</p>
			{/if}
		{/if}
	</Dialog.Content>
</Dialog.Root>

<style>
	:global(.player-list-dialog-dialog-content) {
		display: flex;
		max-height: 80vh;
		flex-direction: column;
		gap: 0.75rem;
	}

	@media (width >= 40rem) {
		:global(.player-list-dialog-dialog-content) {
			max-width: 28rem;
		}
	}

	:global(.player-list-dialog-skeleton) {
		height: 1.5rem;
		width: 1.5rem;
		flex-shrink: 0;
		border-radius: 9999px;
	}

	:global(.player-list-dialog-skeleton-2) {
		height: 1rem;
		flex: 1;
	}

	.note-8 {
		padding-block: 1.5rem;
		text-align: center;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.sized-3 {
		margin-inline: -0.5rem;
		min-height: 0;
		flex: 1;
		overflow-y: auto;
	}

	.link-2 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		border-radius: var(--radius-md);
		padding-inline: 0.5rem;
		padding-block: 0.25rem;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.link-2:hover {
			background-color: var(--muted);
		}
	}

	:global(.player-list-dialog-avatar) {
		height: 1.5rem;
		width: 1.5rem;
		flex-shrink: 0;
	}

	:global(.player-list-dialog-avatar-fallback) {
		font-size: 10px;
	}

	.fine-print-6 {
		max-width: 45%;
		flex-shrink: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}
</style>
