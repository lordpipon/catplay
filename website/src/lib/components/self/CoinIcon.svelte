<script lang="ts">
	import { getPublicUrl } from '$lib/utils';

	let {
		icon,
		symbol,
		name = symbol,
		size = 6,
		class: className = ''
	} = $props<{
		icon?: string | null;
		symbol: string;
		name?: string;
		size?: number;
		class?: string;
	}>();

</script>

{#if icon}
	<img
		src={getPublicUrl(icon)}
		alt={name}
		class="coin-icon {className}"
		style="--size: {size * 0.25}rem"
		loading="lazy"
		decoding="async"
	/>
{:else}
	<span class="coin-icon initials {className}" style="--size: {size * 0.25}rem">
		{symbol.slice(0, 2)}
	</span>
{/if}

<style>
	@layer components {
		:global(.coin-icon) {
			width: var(--size);
			height: var(--size);
			flex-shrink: 0;
			overflow: hidden;
			border-radius: 999px;
			object-fit: cover;
		}
	}

	.initials {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--primary);
		color: var(--primary-foreground);
		font-size: clamp(0.4375rem, calc(var(--size) * 0.4), 1rem);
		font-weight: 700;
		line-height: 1;
	}
</style>
