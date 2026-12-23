<script lang="ts">
	import { m as i18n } from '$lib/paraglide/messages';
	import { currentLocale, translateText } from '$lib/i18n';
	import * as Card from '$lib/components/ui/card';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Separator } from '$lib/components/ui/separator';
	import * as HoverCard from '$lib/components/ui/hover-card';
	import { formatValue, getPublicUrl } from '$lib/utils';
	import { USER_DATA } from '$lib/stores/user-data';
	import { fetchPortfolioData } from '$lib/stores/portfolio-data';
	import SeasonBackground from '$lib/components/self/SeasonBackground.svelte';
	import UserProfilePreview from '$lib/components/self/UserProfilePreview.svelte';
	import UserName from '$lib/components/self/UserName.svelte';
	import SeasonSkeleton from '$lib/components/self/skeletons/SeasonSkeleton.svelte';
	import SEO from '$lib/components/self/SEO.svelte';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';
	import {
		MedalFirstPlaceIcon,
		MedalSecondPlaceIcon,
		MedalThirdPlaceIcon,
		ArrowLeft01Icon,
		ArrowRight01Icon,
		Award05Icon
	} from '@hugeicons/core-free-icons';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { onMount, onDestroy } from 'svelte';
	import { page } from '$app/state';
	import { toast } from 'svelte-sonner';
	import { haptic } from '$lib/stores/haptics';

	let data = $state<any>(null);
	let loading = $state(true);
	let joining = $state(false);
	let confirmOpen = $state(false);
	let shouldSignIn = $state(false);

	let now = $state(Date.now());
	let timer: ReturnType<typeof setInterval> | undefined;

	let archiveNumber = $derived(page.url.searchParams.get('c'));

	async function load(archive: string | null) {
		loading = true;
		try {
			const query = archive !== null ? `?c=${encodeURIComponent(archive)}` : '?limit=100';
			const res = await fetch(`/api/season${query}`);
			if (res.ok) {
				data = await res.json();
			} else {
				data = null;
				toast.error(translateText(archive !== null ? i18n.season_not_found() : i18n.failed_to_load_season()));
			}
		} catch (e) {
			console.error('Failed to load season:', e);
			toast.error(i18n.failed_to_load_season());
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		load(archiveNumber);
	});

	onMount(() => {
		timer = setInterval(() => (now = Date.now()), 1000);
	});
	onDestroy(() => clearInterval(timer));

	let archived = $derived(!!data?.archived);
	let season = $derived(data?.season ?? null);
	let leaderboard = $derived(data?.leaderboard ?? []);
	let me = $derived(data?.me ?? null);

	let endsAt = $derived(season ? new Date(season.endsAt).getTime() : 0);
	let msLeft = $derived(Math.max(0, endsAt - now));

	let countdown = $derived.by(() => {
		const total = Math.floor(msLeft / 1000);
		const d = Math.floor(total / 86400);
		const h = Math.floor((total % 86400) / 3600);
		const m = Math.floor((total % 3600) / 60);
		const s = total % 60;
		if (d > 0) return `${d}d ${h}h ${m}m`;
		if (h > 0) return `${h}h ${m}m ${s}s`;
		return `${m}m ${s}s`;
	});

	let showOwnRow = $derived(
		!archived && me?.joined && me?.rank != null && !leaderboard.some((e: any) => e.userId === me.userId)
	);

	function formatDate(value: string | null | undefined) {
		if (!value) return '';
		return new Date(value).toLocaleDateString(currentLocale(), {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}

	async function join() {
		joining = true;
		try {
			const res = await fetch('/api/season/join', { method: 'POST' });
			const result = await res.json();
			if (!res.ok) throw new Error(result.message || result.error || i18n.failed_to_enter());

			haptic.trigger('success');
			toast.success(i18n.youre_in_seasonname({ seasonName: result.seasonName }), {
				description: i18n.starting_stake_startingstake_sacrificed_burned_o({ startingStake: formatValue(result.startingStake), sacrificed: formatValue(result.sacrificed) })
			});

			confirmOpen = false;
			await Promise.all([load(null), fetchPortfolioData()]);
		} catch (e) {
			haptic.trigger('error');
			toast.error(i18n.could_not_enter(), { description: translateText((e as Error).message) });
		} finally {
			joining = false;
		}
	}

	function onEnterClick() {
		if (!$USER_DATA) {
			shouldSignIn = true;
			return;
		}
		confirmOpen = true;
	}
</script>

<SEO
	title={season ? i18n.name_catplay({ name: translateText(season.name) }) : i18n.season_catplay()}
	description="Catplay season standings. Everyone starts from the same stake."
/>
<SignInConfirmDialog bind:open={shouldSignIn} />

<div class="page">
	{#if loading}
		<SeasonSkeleton />
	{:else if !season}
		<div class="spaced-3">
			<h1>
				{archiveNumber !== null ? i18n.season_not_found() : i18n.no_active_season()}
			</h1>
			<p class="note-5">
				{archiveNumber !== null ? i18n.that_season_has_no_archive() : i18n.check_back_shortly()}
			</p>
			{#if archiveNumber !== null}
				<Button variant="outline" class="season-button" href="/season">{i18n.back_to_current_season()}</Button>
			{/if}
		</div>
	{:else}
		<header class="card-2">
			{#if archived}
				<a
					href="/season"
					class="link-2"
				>
					<HugeiconsIcon icon={ArrowLeft01Icon} class="icon-16" />
					{i18n.current_season()}
				</a>
			{/if}
			<div class="column-3">
				<h1 class="title-3">
					<span class="ellipsis-2">{translateText(season.name)}</span>
					{#if archived}
						<Badge variant="secondary" class="avatar">{i18n.archived()}</Badge>
					{:else}
						<Badge variant="success" class="avatar">{i18n.live()}</Badge>
					{/if}
				</h1>
				<div class="inline-box-9">
					{#if archived}
						<div class="figure-4">{formatDate(season.endedAt)}</div>
						<div class="fine-print">{i18n.final_standings()}</div>
					{:else}
						<div class="figure-5">{countdown}</div>
						<div class="fine-print">{i18n.remaining()}</div>
					{/if}
				</div>
			</div>
			<p class="note-5">
				{i18n.everyone_starts_from_the_same_stake()}
			</p>
		</header>

		{#if !archived && !me?.joined}
			<Card.Root class="card-2">
				<Card.Content>
					<div class="column-2">
						<div class="sized-2">
							<h2 class="copy-5">{i18n.hey()}</h2>
							<p class="note-6">
								{i18n.you_arent_in_yet_entering_sells()}
								<b>{formatValue(season.rankedStake)}</b>.
								<br />{i18n.every_ranked_player_starts_from_the()}
							</p>
						</div>
						<Button class="season-button-2" onclick={onEnterClick}>{i18n.enter()}</Button>
					</div>
				</Card.Content>
			</Card.Root>
		{/if}

		<Card.Root class="season-card">
			<SeasonBackground backgroundImage={season.backgroundImage} height="16rem" hold="30%" fade="100%" />
			<Card.Header class="part-3">
				<Card.Title class="part-3">
					{archived ? i18n.final_standings_2() : i18n.standings()}
				</Card.Title>
			</Card.Header>
			<Card.Content>
				{#if leaderboard.length === 0}
					<p class="note-8">
						{archived ? i18n.no_standings_were_recorded_for_this() : i18n.no_one_has_entered_yet_be()}
					</p>
				{:else}
					<div class="part-9">
						<div class="spaced-5">
							{#each leaderboard as entry (entry.userId)}
								<HoverCard.Root openDelay={200} closeDelay={100}>
									<HoverCard.Trigger
										href={`/user/${entry.username}`}
										class="season-hover-card-trigger {me?.userId ===
									entry.userId
										? 'season-hover-card-trigger-2'
										: ''}"
								>
									<span class="inline-box-10">
										{#if entry.rank === 1}
											<HugeiconsIcon icon={MedalFirstPlaceIcon} class="season-icon-16" />
										{:else if entry.rank === 2}
											<HugeiconsIcon icon={MedalSecondPlaceIcon} class="icon-16-2" />
										{:else if entry.rank === 3}
											<HugeiconsIcon icon={MedalThirdPlaceIcon} class="season-icon-16" />
										{:else}
											<span class="copy-8">{entry.rank}</span>
										{/if}
									</span>
									<Avatar.Root class="season-avatar">
										<Avatar.Image
											src={getPublicUrl(entry.image)}
											alt={entry.name ?? entry.username}
										/>
										<Avatar.Fallback class="copy-3">
											{(entry.name ?? entry.username ?? '?').charAt(0).toUpperCase()}
										</Avatar.Fallback>
									</Avatar.Root>
									<span class="ellipsis-3">
										<UserName name={entry.name ?? entry.username} nameColor={entry.nameColor} />
										<span class="note-9">(@{entry.username})</span>
									</span>
									<span
										class="column-4"
									>
										<span
											class="copy-11 {entry.growth >= 1
												? 'tone-up-2'
												: 'tone-down-2'}"
										>
											{entry.growth.toFixed(2)}x
										</span>
										<span
											class="copy-12"
										>
											{formatValue(entry.score)}
										</span>
									</span>
									</HoverCard.Trigger>
									<HoverCard.Content class="hover-card-content" side="top" sideOffset={14}>
										<UserProfilePreview userId={entry.userId} />
									</HoverCard.Content>
								</HoverCard.Root>
							{/each}

							{#if showOwnRow}
								<Separator class="season-separator" />
								<div class="inline-box-11">
									<span class="copy-13">
										{me.rank}
									</span>
									<Avatar.Root class="season-avatar">
										<Avatar.Image src={getPublicUrl($USER_DATA?.image ?? null)} alt={i18n.you()} />
										<Avatar.Fallback class="copy-3">
											{($USER_DATA?.name ?? 'Y').charAt(0).toUpperCase()}
										</Avatar.Fallback>
									</Avatar.Root>
									<span class="ellipsis-3">{i18n.you()}</span>
									<span
										class="column-4"
									>
										<span
											class="copy-11 {me.growth >= 1
												? 'tone-up-2'
												: 'tone-down-2'}"
										>
											{me.growth.toFixed(2)}x
										</span>
										<span
											class="copy-12"
										>
											{formatValue(me.score)}
										</span>
									</span>
								</div>
							{/if}
						</div>
					</div>
				{/if}
			</Card.Content>
		</Card.Root>

		{#if data?.pastSeasons?.length}
			<Card.Root class="season-card-2">
				<Card.Header>
					<Card.Title>{i18n.past_seasons()}</Card.Title>
				</Card.Header>
				<Card.Content class="stack-2">
					{#each data.pastSeasons as past (past.number)}
						<a
							href={`/season?c=${past.number}`}
							class="season-link {archived &&
							season.number === past.number
								? 'season-hover-card-trigger-2'
								: ''}"
						>
							<HugeiconsIcon icon={Award05Icon} class="season-icon-16-2" />
							<span class="ellipsis-3">{translateText(past.name)}</span>
							<span class="fine-print-6">
								{formatDate(past.endedAt)}
							</span>
							<HugeiconsIcon icon={ArrowRight01Icon} class="season-icon-16-2" />
						</a>
					{/each}
				</Card.Content>
			</Card.Root>
		{/if}
	{/if}
</div>

<Dialog.Root bind:open={confirmOpen}>
	<Dialog.Content class="dialog-content">
		<Dialog.Header>
			<Dialog.Title>{i18n.enter_name({ name: translateText(season?.name) })}</Dialog.Title>
			<Dialog.Description>{i18n.this_cannot_be_undone()}</Dialog.Description>
		</Dialog.Header>

		<div class="season-stack">
			<div class="season-stack-2">
				<div class="bar-7">
					<span class="tone-muted">{i18n.all_coin_holdings()}</span>
					<span class="copy-2">{i18n.sold_at_market()}</span>
				</div>
				<div class="bar-7">
					<span class="tone-muted">{i18n.your_balance_becomes()}</span>
					<span class="copy-2">{formatValue(season?.rankedStake ?? 0)}</span>
				</div>
				<Separator />
				<div class="bar-7">
					<span class="tone-muted">{i18n.everything_above_that()}</span>
					<span class="copy-14">{i18n.burned()}</span>
				</div>
			</div>
			<p class="fine-print">
				{i18n.rankings_are_based_only_on_your()}
			</p>
		</div>

		<Dialog.Footer class="season-dialog-footer">
			<Button
				variant="outline"
				class="season-button-3"
				onclick={() => (confirmOpen = false)}
				disabled={joining}
			>
				{i18n.cancel()}
			</Button>
			<Button class="season-button-3" onclick={join} disabled={joining}>
				{joining ? i18n.entering() : i18n.confirm_entry()}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<style>
	:global(.season-button) {
		margin-top: 1rem;
	}

	.link-2 {
		margin-bottom: 0.75rem;
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.link-2:hover {
			color: var(--foreground);
		}
	}

	.column-3 {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	@media (width >= 40rem) {
		.column-3 {
			flex-direction: row;
			align-items: flex-start;
			justify-content: space-between;
			gap: 1rem;
		}
	}

	.title-3 {
		display: flex;
		min-width: 0;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.inline-box-9 {
		display: flex;
		flex-shrink: 0;
		align-items: baseline;
		gap: 0.5rem;
	}

	@media (width >= 40rem) {
		.inline-box-9 {
			display: block;
			text-align: right;
		}
	}

	.figure-4 {
		font-size: 1.125rem;
		line-height: 1.5556;
		font-weight: 700;
	}

	@media (width >= 40rem) {
		.figure-4 {
			font-size: 1.25rem;
			line-height: 1.4;
		}
	}

	.figure-5 {
		font-size: 1.25rem;
		line-height: 1.4;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 40rem) {
		.figure-5 {
			font-size: 1.875rem;
			line-height: 1.2;
		}
	}

	:global(.season-button-2) {
		width: 100%;
		flex-shrink: 0;
	}

	@media (width >= 40rem) {
		:global(.season-button-2) {
			width: auto;
		}
	}

	:global(.season-card) {
		position: relative;
		isolation: isolate;
	}

	.note-8 {
		padding-block: 2rem;
		text-align: center;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.part-9 {
		margin-inline: -0.5rem;
	}

	.spaced-5 {
		padding-inline: 0.5rem;
	}

	:global(.season-hover-card-trigger) {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		border-radius: var(--radius-md);
		padding-inline: 0.5rem;
		padding-block: 0.5rem;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		:global(.season-hover-card-trigger:hover) {
			background-color: color-mix(in oklab, var(--muted) 60%, transparent);
		}
	}

	@media (width >= 40rem) {
		:global(.season-hover-card-trigger) {
			gap: 0.75rem;
		}
	}

	.inline-box-10 {
		display: flex;
		width: 1.75rem;
		flex-shrink: 0;
		justify-content: center;
	}

	:global(.season-icon-16) {
		height: 1rem;
		width: 1rem;
		color: var(--warning);
	}

	:global(.season-avatar) {
		height: 1.75rem;
		width: 1.75rem;
		flex-shrink: 0;
	}

	.note-9 {
		display: none;
		font-weight: 400;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		.note-9 {
			display: inline;
		}
	}

	.column-4 {
		display: flex;
		flex-shrink: 0;
		flex-direction: column;
		align-items: flex-end;
		line-height: 1.25;
	}

	@media (width >= 40rem) {
		.column-4 {
			flex-direction: row;
			align-items: center;
			gap: 0.75rem;
		}
	}

	.copy-11 {
		order: 2;
		text-align: right;
		font-size: 10px;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 40rem) {
		.copy-11 {
			order: 1;
			width: 4rem;
			font-size: 0.75rem;
			line-height: 1.3333;
		}
	}

	.copy-12 {
		order: 1;
		text-align: right;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 40rem) {
		.copy-12 {
			order: 2;
			width: 6rem;
		}
	}

	:global(.season-separator) {
		margin-block: 0.5rem;
	}

	.inline-box-11 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		border-radius: var(--radius-md);
		background-color: color-mix(in oklab, var(--muted) 40%, transparent);
		padding-inline: 0.5rem;
		padding-block: 0.5rem;
	}

	@media (width >= 40rem) {
		.inline-box-11 {
			gap: 0.75rem;
		}
	}

	.copy-13 {
		width: 1.75rem;
		flex-shrink: 0;
		text-align: center;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	:global(.season-card-2) {
		margin-top: 1.5rem;
	}

	:global(.season-link) {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		border-radius: var(--radius-md);
		padding-inline: 0.5rem;
		padding-block: 0.5rem;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		:global(.season-link:hover) {
			background-color: color-mix(in oklab, var(--muted) 60%, transparent);
		}
	}

	:global(.season-icon-16-2) {
		height: 1rem;
		width: 1rem;
		flex-shrink: 0;
		color: var(--muted-foreground);
	}

	.fine-print-6 {
		flex-shrink: 0;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	:global(.season-stack) {
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(:where(.season-stack > :not(:last-child))) {
		margin-bottom: 0.75rem;
	}

	:global(.season-stack-2) {
		border-radius: var(--radius);
		background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		padding: 0.75rem;
	}

	:global(:where(.season-stack-2 > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	.bar-7 {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.copy-14 {
		font-weight: 500;
		color: var(--destructive);
	}

	:global(.season-dialog-footer) {
		flex-direction: column;
		gap: 0.5rem;
	}

	@media (width >= 40rem) {
		:global(.season-dialog-footer) {
			flex-direction: row;
		}
	}

	:global(.season-button-3) {
		width: 100%;
	}

	@media (width >= 40rem) {
		:global(.season-button-3) {
			width: auto;
		}
	}

	:global(.season-hover-card-trigger-2) {
		background-color: color-mix(in oklab, var(--muted) 40%, transparent);
	}

	.tone-up-2 {
		color: var(--success);
	}

	.tone-down-2 {
		color: var(--destructive);
	}
</style>
