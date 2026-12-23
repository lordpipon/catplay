<script lang="ts">
	let {
		points,
		positive = true,
		class: className = ''
	}: { points: number[]; positive?: boolean; class?: string } = $props();

	const WIDTH = 100;
	const HEIGHT = 32;
	const PAD = 2;

	let path = $derived.by(() => {
		if (points.length < 2) return null;
		const min = Math.min(...points);
		const max = Math.max(...points);
		const range = max - min || 1;
		const step = WIDTH / (points.length - 1);
		const coords = points.map((value, i) => {
			const x = i * step;
			const y =
				max === min ? HEIGHT / 2 : PAD + (1 - (value - min) / range) * (HEIGHT - PAD * 2);
			return `${x.toFixed(2)},${y.toFixed(2)}`;
		});
		return `M${coords.join(' L')}`;
	});
</script>

{#if path}
	<svg
		viewBox="0 0 {WIDTH} {HEIGHT}"
		preserveAspectRatio="none"
		class="{positive ? 'sparkline-tone-up' : 'sparkline-tone-down'} {className}"
		aria-hidden="true"
	>
		<path
			d={path}
			fill="none"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
			stroke-linejoin="round"
			vector-effect="non-scaling-stroke"
		/>
	</svg>
{/if}

<style>
	@layer components {
		:global(.sparkline-tone-up) {
			color: var(--success);
		}

		:global(.sparkline-tone-down) {
			color: var(--destructive);
		}
	}
</style>
