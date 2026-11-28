<script lang="ts">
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

	let badgeClass = $derived(size === 'sm' ? 'text-xs' : '');
	let prestigeName = $derived(user.prestigeLevel ? getPrestigeName(user.prestigeLevel) : null);
	let prestigeColor = $derived(
		user.prestigeLevel ? getPrestigeColor(user.prestigeLevel) : 'text-gray-500'
	);

	let best = $derived(user.bestTrophy ?? null);
	let seasonTrophies = $derived(
		[...(user.seasonTrophies ?? [])]
			.map((trophy) => ({ seasonNumber: trophy.seasonNumber, rank: trophy.rank }))
			.sort((a, b) => b.seasonNumber - a.seasonNumber)
	);
</script>

<div class="flex items-center gap-1">
	{#if showId}
		<SilentBadge
			icon={HashtagIcon}
			class="text-muted-foreground {badgeClass}"
			text="#{user.id} to join"
		/>
	{/if}
	{#if prestigeName}
		<SilentBadge icon={StarIcon} text={prestigeName} class="{prestigeColor} {badgeClass}" />
	{/if}
	{#if user.loginStreak && user.loginStreak > 1}
		<SilentBadge
			icon={Fire02Icon}
			text="{user.loginStreak} day streak"
			class="text-orange-500 {badgeClass}"
		/>
	{/if}
	{#if hasFlag(user.flags, 'FOUNDER_BADGE')}
		<SilentBadge icon={Rocket01Icon} text="Supporter" class="text-cyan-400 {badgeClass}" />
	{/if}
	{#if hasFlag(user.flags, 'CONTRIBUTOR_BADGE')}
		<SilentBadge icon={UserGroupIcon} text="Contributor" class="text-emerald-400 {badgeClass}" />
	{/if}
	{#if user.halloweenBadge2026}
		<SilentBadge icon="/pumpkin.png" text="Halloween 2026" class="text-primary {badgeClass}" />
	{/if}
	{#if best}
		<Tooltip.Root>
			<Tooltip.Trigger>
				<div class="flex cursor-pointer items-center gap-1 rounded-full px-1.5 py-1 opacity-80 hover:opacity-100 {badgeClass}">
					<HugeiconsIcon icon={ChampionIcon} class="h-4 w-4 text-white" />
					<span>Seasons</span>
				</div>
			</Tooltip.Trigger>
			<Tooltip.Content
				class="bg-secondary text-secondary-foreground ring-border ring-1"
				arrowClasses="bg-secondary"
			>
				<div class="space-y-1">
					<p class="font-medium">Seasons</p>
					{#if seasonTrophies.length}
						{#each seasonTrophies as trophy (trophy.seasonNumber)}
							<p>{trophy.seasonNumber} #{trophy.rank}</p>
						{/each}
					{:else}
						<p>{best.seasonNumber} #{best.rank}</p>
					{/if}
				</div>
			</Tooltip.Content>
		</Tooltip.Root>
	{/if}
	{#if hasFlag(user.flags, 'IS_HEAD_ADMIN')}
		<SilentBadge icon={KnightShieldIcon} text="Head Admin" class="text-orange-500 {badgeClass}" />
	{:else if hasFlag(user.flags, 'IS_ADMIN')}
		<SilentBadge icon={KnightShieldIcon} text="Admin" class="text-primary {badgeClass}" />
	{/if}
	{#if hasFlag(user.flags, 'DEVELOPER_BADGE')}
		<SilentBadge icon={BinaryCodeIcon} text="Developer" class="text-violet-400 {badgeClass}" />
	{/if}
	{#if hasFlag(user.flags, 'OWNER_BADGE')}
		<SilentBadge icon={Key01Icon} text="Owner" class="text-amber-400 {badgeClass}" />
	{/if}
</div>
