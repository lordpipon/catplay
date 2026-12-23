<script lang="ts" module>
	import type { UserProfileData as CachedProfile } from '$lib/types/user-profile';

	const CACHE_TTL_MS = 60_000;
	const MAX_CACHED = 100;
	const profileCache = new Map<number, { at: number; request: Promise<CachedProfile | null> }>();

	function loadProfile(id: number): Promise<CachedProfile | null> {
		const cached = profileCache.get(id);
		if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.request;

		const request = fetch(`/api/user/${id}`)
			.then((response) => (response.ok ? (response.json() as Promise<CachedProfile>) : null))
			.catch(() => null);

		if (profileCache.size >= MAX_CACHED) {
			profileCache.delete(profileCache.keys().next().value as number);
		}
		profileCache.set(id, { at: Date.now(), request });
		request.then((result) => {
			if (!result && profileCache.get(id)?.request === request) profileCache.delete(id);
		});
		return request;
	}
</script>

<script lang="ts">
	import { currentLocale } from '$lib/i18n';
	import { m } from '$lib/paraglide/messages';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import ProfileBadges from './ProfileBadges.svelte';
	import { getPublicUrl, formatValue } from '$lib/utils';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Calendar01Icon, Wallet01Icon } from '@hugeicons/core-free-icons';
	import type { UserProfileData } from '$lib/types/user-profile';

	let { userId, showBio = true }: { userId: number; showBio?: boolean } = $props();

	let userData = $state<UserProfileData | null>(null);
	let loading = $state(true);
	let error = $state(false);

	async function fetchUserData() {
		const id = userId;
		loading = true;
		error = false;
		userData = null;

		try {
			const result = await loadProfile(id);
			if (id !== userId) return;
			if (result) userData = result;
			else error = true;
		} catch (e) {
			if (id !== userId) return;
			console.error('Failed to fetch user data:', e);
			error = true;
		} finally {
			if (id === userId) loading = false;
		}
	}

	$effect(() => {
		if (userId) void fetchUserData();
	});

	let profile = $derived(userData?.profile);
	let stats = $derived(userData?.stats);
</script>

<div class="spaced-5">
	{#if loading}
		<div class="inline-box-9">
			<Skeleton class="user-profile-preview-skeleton" />
			<div class="user-profile-preview-stack">
				<div class="user-profile-preview-inline">
					<Skeleton class="user-profile-preview-skeleton-2" />
					<Skeleton class="user-profile-preview-skeleton-3" />
				</div>
				<Skeleton class="user-profile-preview-skeleton-4" />
				<Skeleton class="user-profile-preview-skeleton-5" />
				<Skeleton class="user-profile-preview-skeleton-5" />
				<Skeleton class="user-profile-preview-skeleton-5" />
				<Skeleton class="user-profile-preview-skeleton-5" />
				<div class="user-profile-preview-stack-2">
					<div class="bar">
						<Skeleton class="user-profile-preview-skeleton-6" />
						<Skeleton class="user-profile-preview-skeleton-7" />
					</div>
					<div class="bar">
						<Skeleton class="user-profile-preview-skeleton-8" />
						<Skeleton class="user-profile-preview-skeleton-9" />
					</div>
				</div>
				<Skeleton class="user-profile-preview-skeleton-10" />
			</div>
		</div>
	{:else if error}
		<div class="center-3">
			<span class="note">{m.failed_to_load_profile()}</span>
		</div>
	{:else if profile}
		<div class="inline-box-9">
			<Avatar.Root class="user-profile-preview-avatar">
				<Avatar.Image src={getPublicUrl(profile.image)} alt={profile.name} />
				<Avatar.Fallback class="title">{profile.name?.charAt(0) || '?'}</Avatar.Fallback>
			</Avatar.Root>
			<div class="stack-4">
				<div class="inline-box-6">
					<h4 class="title-3">
						{profile.name}
					</h4>
					<ProfileBadges user={profile} showId={true} size="sm" />
				</div>
				<p class="note">@{profile.username}</p>

				{#if profile.bio && showBio}
					<p class="title">{profile.bio}</p>
				{/if}

				{#if stats}
					<div class="user-profile-preview-stack-2">
						<div class="bar">
							<span class="inline-box-10">
								<HugeiconsIcon icon={Wallet01Icon} class="icon-12" />
								{m.portfolio()}
							</span>
							<span class="copy-11">
								{formatValue(stats.totalPortfolioValue)}
							</span>
						</div>

						<div class="bar">
							<span class="inline-box-10">
								<HugeiconsIcon icon={Wallet01Icon} class="icon-12" />
								{m.cash_3()}
							</span>
							<span class="copy-12">
								{formatValue(stats.baseCurrencyBalance)}
							</span>
						</div>
					</div>
				{/if}

				<div class="inline-box-11">
					<HugeiconsIcon icon={Calendar01Icon} class="user-profile-preview-icon-16" />
					<span class="fine-print">
						{m.joined_createdat({ createdAt: new Date(profile.createdAt).toLocaleDateString(currentLocale(), { year: 'numeric', month: 'long' }) })}
					</span>
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
	.spaced-5 {
		padding: 1rem;
	}

	.inline-box-9 {
		display: flex;
		gap: 1rem;
	}

	:global(.user-profile-preview-skeleton) {
		width: 3.5rem;
		height: 3.5rem;
		flex-shrink: 0;
		border-radius: 9999px;
	}

	:global(.user-profile-preview-stack) {
		min-width: 0;
		flex: 1;
	}

	:global(:where(.user-profile-preview-stack > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	:global(.user-profile-preview-inline) {
		display: flex;
		align-items: center;
	}

	:global(:where(.user-profile-preview-inline > :not(:last-child))) {
		margin-right: 0.5rem;
	}

	:global(.user-profile-preview-skeleton-2) {
		height: 1.25rem;
		width: 150px;
	}

	:global(.user-profile-preview-skeleton-3) {
		height: 1.25rem;
		width: 80px;
	}

	:global(.user-profile-preview-skeleton-4) {
		height: 1rem;
		width: 130px;
	}

	:global(.user-profile-preview-skeleton-5) {
		height: 1rem;
		width: 200px;
	}

	:global(.user-profile-preview-stack-2) {
		padding-top: 0.5rem;
	}

	:global(:where(.user-profile-preview-stack-2 > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	:global(.user-profile-preview-skeleton-6) {
		height: 1rem;
		width: 80px;
	}

	:global(.user-profile-preview-skeleton-7) {
		height: 1rem;
		width: 100px;
	}

	:global(.user-profile-preview-skeleton-8) {
		height: 1rem;
		width: 50px;
	}

	:global(.user-profile-preview-skeleton-9) {
		height: 1rem;
		width: 90px;
	}

	:global(.user-profile-preview-skeleton-10) {
		height: 1rem;
		width: 180px;
	}

	.center-3 {
		display: flex;
		align-items: center;
		justify-content: center;
		padding-block: 2rem;
	}

	:global(.user-profile-preview-avatar) {
		height: 3.5rem;
		width: 3.5rem;
		flex-shrink: 0;
	}

	.title-3 {
		max-width: 150px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
	}

	@media (width >= 40rem) {
		.title-3 {
			max-width: 200px;
		}
	}

	.inline-box-10 {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.copy-11 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	.copy-12 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		color: var(--success);
		font-variant-numeric: tabular-nums;
	}

	.inline-box-11 {
		display: flex;
		align-items: center;
		padding-top: 0.5rem;
	}

	:global(.user-profile-preview-icon-16) {
		margin-right: 0.5rem;
		height: 1rem;
		width: 1rem;
		opacity: 70%;
	}
</style>
