<script lang="ts">
	let {
		backgroundImage,
		fade = '62%',
		hold = '22%',
		height = '100%'
	}: {
		backgroundImage: string | null | undefined;
		fade?: string;
		hold?: string;
		height?: string;
	} = $props();

	let src = $derived(backgroundImage ?? null);
	let mask = $derived(`linear-gradient(to bottom, black 0%, black ${hold}, transparent ${fade})`);
</script>

{#if src}
	<div class="overlay" style="height: {height}" aria-hidden="true">
		<img
			{src}
			alt=""
			loading="lazy"
			decoding="async"
			class="season-background-image"
			style="mask-image: {mask}; -webkit-mask-image: {mask};"
		/>
	</div>
{/if}

<style>
	.overlay {
		pointer-events: none;
		position: absolute;
		inset-inline: 0;
		top: 0;
		z-index: -10;
	}

	:global(.season-background-image) {
		height: 100%;
		width: 100%;
		object-fit: cover;
		object-position: center;
		opacity: 20%;
		mix-blend-mode: luminosity;
	}

	:global(.season-background-image:is(.dark *)) {
		opacity: 45%;
		mix-blend-mode: normal;
	}
</style>
