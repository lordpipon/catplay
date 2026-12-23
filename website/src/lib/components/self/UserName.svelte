<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { getColorByKey } from '$lib/data/shop-catalog';
	import { VIP_USERS } from '$lib/stores/vip-users';
	import { CrownIcon } from '@hugeicons/core-free-icons';
	import SilentBadge from './SilentBadge.svelte';

	interface Props {
		name: string;
		nameColor?: string | null;
		username?: string | null;
		founderBadge?: boolean;
		class?: string;
		truncate?: boolean;
	}

	let {
		name,
		nameColor = null,
		username = null,
		founderBadge = false,
		class: className = '',
		truncate = true
	}: Props = $props();

	let clipClass = $derived(truncate ? 'user-name-cell' : 'user-name-cell-2');

	let colorItem = $derived(nameColor ? getColorByKey(nameColor) : null);
	let isVip = $derived(username ? $VIP_USERS.has(username.toLowerCase()) : false);
</script>

<span class="inline-box-9">
	{#if colorItem}
		<span
			class="{clipClass} {colorItem.classes} {className}"
			style={colorItem.style ?? ''}
		>
			{name}
		</span>
	{:else}
		<span class="{clipClass} {className}">{name}</span>
	{/if}
	{#if isVip}
		<SilentBadge icon={CrownIcon} text={m.vip()} class="user-name-silent-badge" />
	{:else if founderBadge}
		<span title={m.founder()} class="copy-11">💎</span>
	{/if}
</span>

<style>
	.inline-box-9 {
		display: inline-flex;
		max-width: 100%;
		align-items: center;
		gap: 0.25rem;
	}

	:global(.user-name-silent-badge) {
		margin: -0.125rem;
		color: oklch(85.2% 0.199 91.936);
	}

	:global(.user-name-silent-badge svg) {
		height: 0.875rem;
		width: 0.875rem;
	}

	.copy-11 {
		flex-shrink: 0;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: oklch(78.9% 0.154 211.53);
	}

	:global(.user-name-cell) {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	:global(.user-name-cell-2) {
		min-width: 0;
		overflow-wrap: break-word;
	}
</style>
