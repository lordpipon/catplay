<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { onMount } from 'svelte';
	import * as Card from '$lib/components/ui/card';
	import SEO from '$lib/components/self/SEO.svelte';
	import { formatRelativeTime } from '$lib/utils';

	interface ChangelogEntry {
		id: number;
		title: string;
		content: string;
		tag: string;
		createdAt: string;
	}

	let entries = $state<ChangelogEntry[]>([]);
	let loading = $state(true);

	onMount(async () => {
		try {
			const res = await fetch('/api/changelog');
			if (res.ok) entries = await res.json();
		} catch (e) {
			console.error(e);
		} finally {
			loading = false;
		}
	});
</script>

<SEO title={m.updates()} description="Latest updates, fixes and events on Catplay." />

<div class="page page-narrow card-content-3">
	<div class="inline-box-2">
		<div>
			<h1>{m.updates()}</h1>
			<p class="note">{m.latest_news_fixes_and_events()}</p>
		</div>
	</div>

	{#if loading}
		{#each Array(4) as _}
			<Card.Root>
				<Card.Content>
					<div class="placeholder-2"></div>
					<div class="placeholder-3"></div>
				</Card.Content>
			</Card.Root>
		{/each}
	{:else if entries.length === 0}
		<Card.Root>
			<Card.Content class="updates-card-content">
				<p class="tone-muted">{m.no_updates_yet_check_back_soon()}</p>
			</Card.Content>
		</Card.Root>
	{:else}
		{#each entries as entry (entry.id)}
			<article class="panel">
				<h2 class="title-3">{entry.title}</h2>
				<p class="note-8">
					<span class="copy-11">{entry.tag}</span>, {formatRelativeTime(entry.createdAt)}
				</p>
				<p class="copy-12">{entry.content}</p>
			</article>
		{/each}
	{/if}
</div>

<style>
	.placeholder-2 {
		margin-bottom: 0.5rem;
		height: 1.25rem;
		width: 33.3333%;
		animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		border-radius: 0.25rem;
		background-color: var(--muted);
	}

	.placeholder-3 {
		height: 1rem;
		width: 100%;
		animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		border-radius: 0.25rem;
		background-color: var(--muted);
	}

	:global(.updates-card-content) {
		padding: 2rem;
		text-align: center;
	}

	.title-3 {
		font-size: 1.125rem;
		line-height: 1.5556;
	}

	.note-8 {
		margin-bottom: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.copy-11 {
		text-transform: capitalize;
	}

	.copy-12 {
		max-width: 65ch;
		white-space: pre-wrap;
	}
</style>
