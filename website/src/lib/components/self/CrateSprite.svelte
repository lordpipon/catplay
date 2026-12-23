<script lang="ts">
	import { CRATE_TIERS, type CrateTierId } from '$lib/data/shop-catalog';

	let { tier, open = false, size = 64 }: { tier: CrateTierId; open?: boolean; size?: number } =
		$props();

	let sprite = $derived(CRATE_TIERS[tier].sprite);
</script>

<span
	class="crate"
	class:open
	aria-hidden="true"
	style="--size: {size}px; background-image: url('{open ? sprite.open : sprite.idle}');"
></span>

<style>
	/* Strip of five frames, each twice as wide as it is tall */
	.crate {
		display: inline-block;
		flex-shrink: 0;
		width: calc(var(--size) * 2);
		height: var(--size);
		background-size: calc(var(--size) * 10) var(--size);
		image-rendering: pixelated;
	}

	.open {
		animation: open 1s steps(4) forwards;
	}

	@keyframes open {
		to {
			background-position: calc(var(--size) * -8) 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.open {
			animation-duration: 1ms;
		}
	}
</style>
