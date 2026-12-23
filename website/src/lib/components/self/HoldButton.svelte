<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import type { Snippet } from 'svelte';
	import { haptic } from '$lib/stores/haptics';

	let {
		seconds = 5,
		disabled = false,
		onComplete,
		children
	}: {
		seconds?: number;
		disabled?: boolean;
		onComplete: () => void;
		children: Snippet;
	} = $props();

	let elapsed = $state(0);
	let holding = $state(false);
	let frame = 0;

	let left = $derived(Math.ceil(seconds - elapsed));

	function start() {
		if (disabled || holding) return;
		holding = true;
		haptic.trigger('light');
		const startedAt = performance.now();
		const tick = () => {
			elapsed = (performance.now() - startedAt) / 1000;
			if (elapsed >= seconds) {
				stop();
				onComplete();
				return;
			}
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
	}

	function stop() {
		cancelAnimationFrame(frame);
		holding = false;
		elapsed = 0;
	}

	function handlePointerDown(event: PointerEvent) {
		if (event.button !== 0) return;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		start();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key !== ' ' && event.key !== 'Enter') return;
		event.preventDefault();
		if (!event.repeat) start();
	}

	$effect(() => {
		if (disabled) stop();
		return stop;
	});
</script>

<svelte:window onblur={stop} />

<button
	type="button"
	data-key-hold
	{disabled}
	class:holding
	onpointerdown={handlePointerDown}
	onpointerup={stop}
	onpointercancel={stop}
	onlostpointercapture={stop}
	onkeydown={handleKeydown}
	onkeyup={stop}
	onblur={stop}
	oncontextmenu={(e) => e.preventDefault()}
>
	<span class="fill" style="transform: scaleX({elapsed / seconds})"></span>
	<span class="text">
		{#if holding}{m.keep_holding_left_s({ left })}{:else}{@render children()}{/if}
	</span>
</button>

<style>
	button {
		position: relative;
		overflow: hidden;
		width: 100%;
		height: 2.75rem;
		border-radius: 999px;
		background: color-mix(in oklab, var(--destructive) 18%, var(--card));
		color: var(--destructive);
		font-weight: 700;
		cursor: pointer;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
		touch-action: none;
	}

	button:focus-visible {
		outline: 3px solid var(--ring);
		outline-offset: 2px;
	}

	button:disabled {
		opacity: 0.5;
		cursor: default;
	}

	.fill {
		position: absolute;
		inset: 0;
		background: var(--destructive);
		opacity: 0.4;
		transform-origin: left;
	}

	.text {
		position: relative;
		font-variant-numeric: tabular-nums;
	}

	.holding .text {
		color: var(--foreground);
	}
</style>
