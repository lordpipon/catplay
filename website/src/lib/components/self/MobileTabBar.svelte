<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { page } from '$app/state';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Home03Icon,
		Store01Icon,
		Briefcase01Icon,
		Joystick04Icon,
		Menu01Icon
	} from '@hugeicons/core-free-icons';
	import { useSidebar } from '$lib/components/ui/sidebar/context.svelte.js';
	import { UNREAD_COUNT } from '$lib/stores/notifications';
	import { USER_DATA } from '$lib/stores/user-data';
	import { haptic } from '$lib/stores/haptics';

	const sidebar = useSidebar();

	const tabs = [
		{ label: m.home(), href: '/', icon: Home03Icon },
		{ label: m.market(), href: '/market', icon: Store01Icon },
		{ label: m.portfolio(), href: '/portfolio', icon: Briefcase01Icon },
		{ label: m.arcade(), href: '/arcade', icon: Joystick04Icon }
	];

	function isActive(href: string, pathname: string) {
		if (href === '/') return pathname === '/';
		return pathname === href || pathname.startsWith(`${href}/`);
	}

	const savedScroll = new Map<string, number>();
	let restoreTo: string | null = null;

	beforeNavigate(({ from }) => {
		const path = from?.url.pathname;
		if (path && tabs.some((tab) => tab.href === path)) savedScroll.set(path, window.scrollY);
	});

	afterNavigate(({ to, type }) => {
		const path = to?.url.pathname;
		if (type !== 'link' || !path || path !== restoreTo) return;
		restoreTo = null;
		const target = savedScroll.get(path);
		if (!target) return;
		const started = performance.now();
		let userTookOver = false;
		const stop = () => (userTookOver = true);
		window.addEventListener('touchstart', stop, { once: true, passive: true });
		const attempt = () => {
			if (userTookOver) return;
			const reachable = document.documentElement.scrollHeight - window.innerHeight >= target;
			if (reachable || performance.now() - started > 1500) {
				window.removeEventListener('touchstart', stop);
				window.scrollTo(0, target);
				return;
			}
			requestAnimationFrame(attempt);
		};
		requestAnimationFrame(attempt);
	});

	function handleTabTap(href: string) {
		haptic.trigger('selection');
		if (isActive(href, page.url.pathname)) {
			savedScroll.delete(href);
			window.scrollTo({ top: 0, behavior: 'smooth' });
		} else {
			restoreTo = href;
		}
	}

	function openMenu() {
		haptic.trigger('selection');
		sidebar.setOpenMobile(true);
	}

	let showMenuDot = $derived(!!$USER_DATA && $UNREAD_COUNT > 0);

	let typing = $state(false);
	const TEXT_ENTRY =
		'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]';

	$effect(() => {
		const update = () => {
			typing = !!document.activeElement?.matches(TEXT_ENTRY);
			document.documentElement.toggleAttribute('data-typing', typing);
		};
		const deferredUpdate = () => setTimeout(update, 0);
		document.addEventListener('focusin', update);
		document.addEventListener('focusout', deferredUpdate);
		return () => {
			document.removeEventListener('focusin', update);
			document.removeEventListener('focusout', deferredUpdate);
		};
	});
</script>

<nav
	aria-label={m.primary()}
	style="view-transition-name: mobile-tab-bar;"
	class="mobile-tab-bar-nav {typing
		? 'mobile-tab-bar-state'
		: ''}"
	aria-hidden={typing || undefined}
>
	<div class="grid-box-5">
		{#each tabs as tab (tab.href)}
			{@const active = isActive(tab.href, page.url.pathname)}
			<a
				href={tab.href}
				aria-current={active ? 'page' : undefined}
				onclick={() => handleTabTap(tab.href)}
				class="mobile-tab-bar-link {active
					? 'mobile-tab-bar-tone-primary'
					: 'mobile-tab-bar-tone-muted'}"
			>
				<span class="mobile-tab-bar-center {active ? 'mobile-tab-bar-highlighted' : ''}">
					<HugeiconsIcon icon={tab.icon} class="mobile-tab-bar-icon" strokeWidth={active ? 2 : 1.5} />
					{#if active}
						<span class="paw-icon overlay" aria-hidden="true"></span>
					{/if}
				</span>
				{tab.label}
			</a>
		{/each}
		<button
			type="button"
			onclick={openMenu}
			aria-label={showMenuDot ? m.more_unread_count_unread_notifications({ UNREAD_COUNT: $UNREAD_COUNT }) : m.more()}
			class="button-3"
		>
			<span class="part-3">
				<HugeiconsIcon icon={Menu01Icon} class="mobile-tab-bar-icon" strokeWidth={1.5} />
				{#if showMenuDot}
					<span
						class="overlay-2"
					>
						{$UNREAD_COUNT > 99 ? '99+' : $UNREAD_COUNT}
					</span>
				{/if}
			</span>
			{m.more()}
		</button>
	</div>
</nav>

<style>
	:global(.mobile-tab-bar-nav) {
		position: fixed;
		inset-inline: 0;
		bottom: 0;
		z-index: 40;
		border-top-style: solid;
		border-top-width: 1px;
		background-color: color-mix(in oklab, var(--background) 95%, transparent);
		padding-bottom: env(safe-area-inset-bottom);
		-webkit-backdrop-filter: blur(16px);
		backdrop-filter: blur(16px);
		transition-property: transform, translate, scale, rotate;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 200ms;
	}

	@supports (backdrop-filter: blur(0)) {
		:global(.mobile-tab-bar-nav) {
			background-color: color-mix(in oklab, var(--background) 85%, transparent);
		}
	}

	@media (width >= 48rem) {
		:global(.mobile-tab-bar-nav) {
			display: none;
		}
	}

	.grid-box-5 {
		margin-inline: auto;
		display: grid;
		height: 3.5rem;
		max-width: 32rem;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		padding-inline: 0.25rem;
		font-weight: 700;
	}

	:global(.mobile-tab-bar-link) {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.125rem;
		font-size: 10px;
		font-weight: 500;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
		-webkit-user-select: none;
		user-select: none;
	}

	:global(.mobile-tab-bar-link:active) {
		opacity: 60%;
	}

	:global(.mobile-tab-bar-center) {
		position: relative;
		display: flex;
		height: 1.75rem;
		width: 3rem;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	:global(.mobile-tab-bar-icon) {
		height: 22px;
		width: 22px;
	}

	.overlay {
		position: absolute;
		top: -0.25rem;
		right: -0.25rem;
		width: 0.625rem;
		height: 0.625rem;
		rotate: 12deg;
	}

	.button-3 {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.125rem;
		font-size: 10px;
		font-weight: 500;
		color: var(--muted-foreground);
		-webkit-user-select: none;
		user-select: none;
	}

	.button-3:active {
		opacity: 60%;
	}

	.overlay-2 {
		position: absolute;
		top: -0.25rem;
		right: -0.5rem;
		display: flex;
		height: 1rem;
		min-width: 1rem;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background-color: var(--primary);
		padding-inline: 0.25rem;
		font-size: 9px;
		line-height: 1;
		font-weight: 700;
		color: var(--primary-foreground);
	}

	:global(.mobile-tab-bar-state) {
		translate: 0 100%;
	}

	:global(.mobile-tab-bar-tone-primary) {
		color: var(--primary);
	}

	:global(.mobile-tab-bar-tone-muted) {
		color: var(--muted-foreground);
	}

	:global(.mobile-tab-bar-highlighted) {
		background-color: color-mix(in oklab, var(--primary) 15%, transparent);
	}
</style>
