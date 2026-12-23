<script lang="ts">
	import { translateText } from '$lib/i18n';
	import { m } from '$lib/paraglide/messages';
	import type { UserProfile } from '$lib/types/user-profile';
	import SilentBadge from './SilentBadge.svelte';
	import {
		HashtagIcon,
		KnightShieldIcon,
		Fire02Icon,
		StarIcon,
		Rocket01Icon,
		ChampionIcon,
		BinaryCodeIcon,
		Key01Icon,
		UserGroupIcon
	} from '@hugeicons/core-free-icons';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { getPrestigeName, getPrestigeColor } from '$lib/utils';
	import { hasFlag } from '$lib/data/flags';
	import * as Tooltip from '$lib/components/ui/tooltip';

	let {
		user,
		showId = true,
		size = 'default'
	}: {
		user: UserProfile;
		showId?: boolean;
		size?: 'sm' | 'default';
	} = $props();

	let badgeClass = $derived(size === 'sm' ? 'copy-3' : '');
	let prestigeName = $derived(user.prestigeLevel ? getPrestigeName(user.prestigeLevel) : null);
	let prestigeColor = $derived(
		user.prestigeLevel ? getPrestigeColor(user.prestigeLevel) : 'profile-badges-cell'
	);

	let best = $derived(user.bestTrophy ?? null);
	let seasonTrophies = $derived(
		[...(user.seasonTrophies ?? [])]
			.map((trophy) => ({ seasonNumber: trophy.seasonNumber, rank: trophy.rank }))
			.sort((a, b) => b.seasonNumber - a.seasonNumber)
	);
</script>

<div class="inline-box-4">
	{#if showId}
		<SilentBadge
			icon={HashtagIcon}
			class="tone-muted {badgeClass}"
			text={m.id_to_join({ id: user.id })}
		/>
	{/if}
	{#if prestigeName}
		<SilentBadge icon={StarIcon} text={translateText(prestigeName)} class="{prestigeColor} {badgeClass}" />
	{/if}
	{#if user.loginStreak && user.loginStreak > 1}
		<SilentBadge
			icon={Fire02Icon}
			text={m.loginstreak_day_streak({ loginStreak: user.loginStreak })}
			class="profile-badges-silent-badge {badgeClass}"
		/>
	{/if}
	{#if hasFlag(user.flags, 'FOUNDER_BADGE')}
		<SilentBadge icon={Rocket01Icon} text={m.supporter()} class="profile-badges-silent-badge-2 {badgeClass}" />
	{/if}
	{#if hasFlag(user.flags, 'CONTRIBUTOR_BADGE')}
		<SilentBadge icon={UserGroupIcon} text={m.contributor()} class="profile-badges-silent-badge-3 {badgeClass}" />
	{/if}
	{#if user.halloweenBadge2026}
		<SilentBadge icon="/pumpkin.png" text={m.halloween_2026()} class="profile-badges-tone-primary {badgeClass}" />
	{/if}
	{#if hasFlag(user.flags, 'CHRISTMAS_BADGE_2026')}
		<SilentBadge icon="/christmas-tree.svg?v=2" text={m.christmas_2026()} class={badgeClass} />
	{/if}
	{#if hasFlag(user.flags, 'EASTER_BADGE_2027')}
		<SilentBadge icon="/easter-egg.svg?v=2" text={m.easter_2027()} class={badgeClass} />
	{/if}
	{#if best}
		<Tooltip.Root>
			<Tooltip.Trigger aria-label={m.seasons()}>
				<div class="profile-badges-spaced {badgeClass}">
					<HugeiconsIcon icon={ChampionIcon} class="profile-badges-icon-16" />
				</div>
			</Tooltip.Trigger>
			<Tooltip.Content
				class="profile-badges-tooltip-content"
				arrowClasses="profile-badges-tooltip-content-2"
			>
				<div>
					<p class="copy-2">{m.seasons()}</p>
					<div class="profile-badges-stack">
						{#if seasonTrophies.length}
							{#each seasonTrophies as trophy (trophy.seasonNumber)}
								<p>{m.season_seasonnumber_rank({ seasonNumber: trophy.seasonNumber, rank: trophy.rank })}</p>
							{/each}
						{:else}
							<p>{m.season_seasonnumber_rank({ seasonNumber: best.seasonNumber, rank: best.rank })}</p>
						{/if}
					</div>
				</div>
			</Tooltip.Content>
		</Tooltip.Root>
	{/if}
	{#if hasFlag(user.flags, 'IS_HEAD_ADMIN')}
		<SilentBadge icon={KnightShieldIcon} text={m.head_admin()} class="profile-badges-silent-badge {badgeClass}" />
	{:else if hasFlag(user.flags, 'IS_ADMIN')}
		<SilentBadge icon={KnightShieldIcon} text={m.admin()} class="profile-badges-silent-badge-4 {badgeClass}" />
	{/if}
	{#if hasFlag(user.flags, 'DEVELOPER_BADGE')}
		<SilentBadge icon={BinaryCodeIcon} text={m.developer()} class="profile-badges-silent-badge-5 {badgeClass}" />
	{/if}
	{#if hasFlag(user.flags, 'OWNER_BADGE')}
		<SilentBadge icon={Key01Icon} text={m.owner()} class="profile-badges-silent-badge-6 {badgeClass}" />
	{/if}
</div>

<style>
	:global(.profile-badges-silent-badge) {
		color: oklch(70.5% 0.213 47.604);
	}

	:global(.profile-badges-silent-badge-2) {
		color: oklch(78.9% 0.154 211.53);
	}

	:global(.profile-badges-silent-badge-3) {
		color: oklch(76.5% 0.177 163.223);
	}

	:global(.profile-badges-tone-primary) {
		color: var(--primary);
	}

	:global(.profile-badges-spaced) {
		cursor: pointer;
		border-radius: 9999px;
		padding: 0.25rem;
		opacity: 80%;
	}

	@media (hover: hover) {
		:global(.profile-badges-spaced:hover) {
			opacity: 100%;
		}
	}

	:global(.profile-badges-icon-16) {
		height: 1rem;
		width: 1rem;
		color: var(--foreground);
	}

	:global(.profile-badges-tooltip-content) {
		background-color: var(--secondary);
		color: var(--secondary-foreground);
		box-shadow: 0 0 0 1px var(--border);
	}

	:global(.profile-badges-tooltip-content-2) {
		background-color: var(--secondary);
	}

	:global(.profile-badges-stack) {
		margin-top: 0.5rem;
	}

	:global(:where(.profile-badges-stack > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	:global(.profile-badges-silent-badge-4) {
		color: oklch(63.7% 0.237 25.331);
	}

	:global(.profile-badges-silent-badge-5) {
		color: oklch(70.2% 0.183 293.541);
	}

	:global(.profile-badges-silent-badge-6) {
		color: oklch(82.8% 0.189 84.429);
	}

	:global(.profile-badges-cell) {
		color: oklch(55.1% 0.027 264.364);
	}
</style>
