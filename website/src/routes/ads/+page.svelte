<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { tick } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import { consent, consentDialogOpen } from '$lib/stores/consent';

	const CLIENT = 'ca-pub-8656856296349420';
	const SLOTS = ['5137134038', '5137134038', '5137134038'];

	$effect(() => {
		if ($consent?.ads) loadAds();
	});

	async function loadAds() {
		await tick();
		if (!document.querySelector('script[src*="googlesyndication"]')) {
			const script = document.createElement('script');
			script.async = true;
			script.crossOrigin = 'anonymous';
			script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`;
			document.head.append(script);
		}
		const queue = ((window as any).adsbygoogle ??= []);
		document.querySelectorAll('.adsbygoogle:not([data-adsbygoogle-status])').forEach(() => {
			try {
				queue.push({});
			} catch (e) {
				console.error('AdSense error:', e);
			}
		});
	}
</script>

<svelte:head>
	<title>Support Us - Catplay</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="page">
	<h1>{m.support_catplay()}</h1>
	<p class="intro">{m.all_our_ads_live_on_this()}</p>

	{#if $consent?.ads}
		<div class="slots">
			{#each SLOTS as slot}
				<div class="slot">
					<ins
						class="adsbygoogle"
						data-ad-client={CLIENT}
						data-ad-slot={slot}
						data-ad-format="auto"
						data-full-width-responsive="true"
					></ins>
				</div>
			{/each}
		</div>
	{:else}
		<p class="off">{m.ads_are_off_because_you_have()}</p>
		<Button onclick={() => consentDialogOpen.set(true)}>{m.cookie_settings()}</Button>
	{/if}
</div>

<style>
	.intro {
		margin: 0.5rem 0 2rem;
		color: var(--muted-foreground);
	}

	.off {
		margin-bottom: 1rem;
	}

	.slots {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
		gap: 1.5rem;
	}

	.slot {
		min-height: 18.75rem;
		overflow: hidden;
		background: var(--card);
		border: 1px solid var(--border);
		border-radius: 1.375rem;
	}

	.adsbygoogle {
		display: block;
		width: 100%;
		min-width: 15.625rem;
		min-height: 15.625rem;
	}
</style>
