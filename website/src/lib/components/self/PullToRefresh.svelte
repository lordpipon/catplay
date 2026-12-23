<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Refresh01Icon } from '@hugeicons/core-free-icons';
	import { haptic } from '$lib/stores/haptics';

	let { onRefresh }: { onRefresh: () => Promise<unknown> | unknown } = $props();

	const THRESHOLD = 72;
	const MAX_PULL = 120;
	const HOLD_AT = 56;

	let pull = $state(0);
	let refreshing = $state(false);
	let releasing = $state(false);
	let armed = $state(false);

	$effect(() => {
		const coarse = window.matchMedia('(pointer: coarse) and (max-width: 767px)');
		if (!coarse.matches) return;

		let startY = 0;
		let startX = 0;
		let tracking = false;
		let pulling = false;

		const sheetOpen = () => !!document.querySelector('[role="dialog"][data-state="open"]');

		function onStart(event: TouchEvent) {
			if (refreshing || event.touches.length !== 1 || window.scrollY > 0 || sheetOpen()) return;
			startY = event.touches[0].clientY;
			startX = event.touches[0].clientX;
			tracking = true;
			pulling = false;
		}

		function onMove(event: TouchEvent) {
			if (!tracking) return;
			const dy = event.touches[0].clientY - startY;
			const dx = event.touches[0].clientX - startX;
			if (!pulling) {
				if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
				if (dy <= 0 || Math.abs(dx) > Math.abs(dy) || window.scrollY > 0) {
					tracking = false;
					return;
				}
				pulling = true;
				releasing = false;
			}
			event.preventDefault();
			pull = Math.min(MAX_PULL, dy * 0.5);
			const nowArmed = pull >= THRESHOLD;
			if (nowArmed && !armed) haptic.trigger('light');
			armed = nowArmed;
		}

		async function onEnd() {
			if (!tracking) return;
			tracking = false;
			if (!pulling) return;
			pulling = false;
			releasing = true;
			if (!armed) {
				pull = 0;
				return;
			}
			armed = false;
			refreshing = true;
			pull = HOLD_AT;
			const minimum = new Promise((resolve) => setTimeout(resolve, 600));
			try {
				await Promise.all([onRefresh(), minimum]);
				haptic.trigger('success');
			} finally {
				refreshing = false;
				pull = 0;
			}
		}

		// Disable the browser's own pull-to-refresh, which reloads the whole page
		const html = document.documentElement;
		const previous = html.style.overscrollBehaviorY;
		html.style.overscrollBehaviorY = 'contain';

		document.addEventListener('touchstart', onStart, { passive: true });
		document.addEventListener('touchmove', onMove, { passive: false });
		document.addEventListener('touchend', onEnd);
		document.addEventListener('touchcancel', onEnd);
		return () => {
			html.style.overscrollBehaviorY = previous;
			document.removeEventListener('touchstart', onStart);
			document.removeEventListener('touchmove', onMove);
			document.removeEventListener('touchend', onEnd);
			document.removeEventListener('touchcancel', onEnd);
		};
	});
</script>

<div
	class="overlay"
	aria-hidden={!refreshing}
>
	<div
		role="status"
		aria-live="polite"
		class="pull-to-refresh-center {releasing
			? 'pull-to-refresh-state'
			: ''}"
		style="transform: translateY({pull - 48}px); opacity: {pull > 4 || refreshing ? 1 : 0};"
	>
		<span class="sr-only">{refreshing ? m.refreshing() : ''}</span>
		<span
			class="pull-to-refresh-inline {refreshing ? 'pull-to-refresh-state-2' : ''}"
			style={refreshing ? undefined : `transform: rotate(${pull * 3}deg)`}
		>
			<HugeiconsIcon
				icon={Refresh01Icon}
				class="icon-20 {armed || refreshing ? 'pull-to-refresh-tone-primary' : 'pull-to-refresh-tone-muted'}"
			/>
		</span>
	</div>
</div>

<style>
	.overlay {
		pointer-events: none;
		position: fixed;
		inset-inline: 0;
		top: calc(3rem + env(safe-area-inset-top));
		z-index: 20;
		display: flex;
		justify-content: center;
	}

	@media (width >= 48rem) {
		.overlay {
			display: none;
		}
	}

	:global(.pull-to-refresh-center) {
		display: flex;
		height: 2.5rem;
		width: 2.5rem;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		border-style: solid;
		border-width: 1px;
		background-color: var(--background);
		box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
	}

	:global(.pull-to-refresh-inline) {
		display: inline-flex;
	}

	:global(.pull-to-refresh-state) {
		transition-property: transform,opacity;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 300ms;
	}

	:global(.pull-to-refresh-state-2) {
		animation: spin 1s linear infinite;
	}

	:global(.pull-to-refresh-tone-primary) {
		color: var(--primary);
	}

	:global(.pull-to-refresh-tone-muted) {
		color: var(--muted-foreground);
	}
</style>
