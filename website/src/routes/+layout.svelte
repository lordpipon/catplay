<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import '../app.css';

	import { Toaster } from '$lib/components/ui/sonner';

	import { Button } from '$lib/components/ui/button';
	import { Search01Icon } from '@hugeicons/core-free-icons';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import Kbd from '$lib/components/self/Kbd.svelte';
	import MobileTabBar from '$lib/components/self/MobileTabBar.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import CookieBanner from '$lib/components/self/CookieBanner.svelte';
	import AppSidebar from '$lib/components/self/AppSidebar.svelte';
	import PasswordSetupPrompt from '$lib/components/self/PasswordSetupPrompt.svelte';

	import { USER_DATA } from '$lib/stores/user-data';
	import { onMount, untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { invalidateAll, onNavigate } from '$app/navigation';
	import { ModeWatcher } from 'mode-watcher';
	import { websocketController } from '$lib/stores/websocket';
	import { startVipUserPolling } from '$lib/stores/vip-users';
	import { SITE_NAME } from '$lib/site';
	import KeyboardMode from '$lib/components/self/KeyboardMode.svelte';
	import QuickJump from '$lib/components/self/QuickJump.svelte';
	import { isApplePlatform } from '$lib/utils';
	import { savePushTexts } from '$lib/i18n';

	let quickJumpOpen = $state(false);
	let shortcutLabel = $state('Ctrl K');

	function handleGlobalKeydown(event: KeyboardEvent) {
		if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
			event.preventDefault();
			quickJumpOpen = !quickJumpOpen;
		}
	}

	let { data, children } = $props<{
		data: { userSession?: any };
		children: any;
	}>();

	untrack(() => USER_DATA.set(data?.userSession ?? null));
	$effect(() => {
		USER_DATA.set(data?.userSession ?? null);
	});

	onMount(() => {
		// iOS Safari only applies :active (pressed) styles when some touch listener exists
		const noop = () => {};
		document.addEventListener('touchstart', noop, { passive: true });
		if (isApplePlatform()) shortcutLabel = '⌘K';
		websocketController.connect();
		startVipUserPolling();

		// Register service worker (for web push) silently; no permission prompt here.
		if ('serviceWorker' in navigator && 'PushManager' in window) {
			navigator.serviceWorker.register('/sw.js').catch((err) => {
				console.error('Failed to register service worker:', err);
			});
			savePushTexts().catch((err) => {
				console.error('Failed to save push notification texts:', err);
			});
		}

		console.log(
			`%c                                       .--                    
                                      .=--:                   
                                   :=*#*:                     
                               .=******+#*.                   
                            .+*****+*#*+**#*                  
                          :**++**####*###*++#-                
                        =***+*####******###*+#*               
                      =***++#####***+++***%#*+*%:             
                    =*++*###+=++++====****##%#**#=            
                 .+**+=*##=*###+####*#+++*###%#**#=           
               :#*=**####=*#+-*##=-*##+**#####%##*%=          
     .      :+**++*###***++=*#++=*###**######%%%####:.--:     
    .---=******+*###****=***=-**+##*#+*###%%%***##%%#=--:     
     :-:  =#++**##***+++=******#*=##**#%%%##*#%*:             
           .**++*##***++**+**#*####+*%%#**#%+.                
             +***+##*=**=++******##%%*####:                   
              -#+++###***+*######%####%+                      
               .#*++*##**#####%%#**##=                        
                 *#*+*######%%#*###=                          
                  +#**#%%%%##**##-                            
                   =#***#*###%+.                              
                    -%#####*:                                 
                    .=%#*:                                    
                 .=--=.                                       
                   ::`,
			'color: #e8893a; font-family: monospace; font-size: 12px; font-weight: bold; text-shadow: 2px 2px rgba(0,0,0,0.2);'
		);
		console.log(
			`%c Welcome to ${SITE_NAME}! DO NOT FUCKING PASTE ANYTHING IN THE CONSOLE UNLESS YOU KNOW WHAT YOU ARE DOING.`,
			'color: #e8893a; font-family: monospace; font-size: 12px; font-weight: bold; text-shadow: 2px 2px rgba(0,0,0,0.2);'
		);
		console.log(
			'%c A product by Outpoot.com',
			'color: #e8893a; font-family: monospace; font-size: 12px; font-weight: bold; text-shadow: 2px 2px rgba(0,0,0,0.2);'
		);

		const url = new URL(window.location.href);
		if (url.searchParams.has('signIn')) {
			url.searchParams.delete('signIn');
			window.history.replaceState({}, '', url);
			invalidateAll();
		}

		return () => {
			websocketController.disconnect();
		};
	});

	const hasTabBar = new MediaQuery('max-width: 767px', false);
	let toastOffset = $derived(
		hasTabBar.current
			? { top: 'calc(3.5rem + env(safe-area-inset-top))', left: '16px', right: '16px' }
			: undefined
	);

	onNavigate((navigation) => {
		if (
			!document.startViewTransition ||
			navigation.from?.url.pathname === navigation.to?.url.pathname ||
			!window.matchMedia('(max-width: 767px)').matches ||
			window.matchMedia('(prefers-reduced-motion: reduce)').matches
		) {
			return;
		}
		return new Promise((resolve) => {
			const transition = document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
			// A skipped transition still navigates; don't surface it as an error
			transition.ready.catch(() => {});
		});
	});
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<a href="#content" class="skip-link">{m.skip_to_content()}</a>

<CookieBanner />

<KeyboardMode />

<QuickJump bind:open={quickJumpOpen} />

<ModeWatcher />
<Toaster
	richColors={true}
	position={hasTabBar.current ? 'top-center' : undefined}
	offset={toastOffset}
	mobileOffset={toastOffset}
/>

<Sidebar.Provider>
	<AppSidebar />
	<PasswordSetupPrompt />

	<Sidebar.Inset>
		<header
			style="view-transition-name: mobile-header;"
			class="header-2"
		>
			<Sidebar.Trigger class="layout-sidebar-trigger" />
			<a href="/" class="link-2">
				<img src="/catplay.png" class="image" alt="" />
				<span class="figure">{SITE_NAME}</span>
			</a>
			<Button
				variant="outline"
				size="sm"
				class="layout-button"
				title={m.search_coins_players_and_pages()}
				onclick={() => (quickJumpOpen = true)}
			>
				<HugeiconsIcon icon={Search01Icon} class="layout-icon-16" />
				<span class="copy-11">{m.search()}</span>
				<Kbd class="layout-kbd">{shortcutLabel}</Kbd>
			</Button>
		</header>
		<main
			id="content"
			tabindex="-1"
			class="main"
		>
			{@render children()}
		</main>
	</Sidebar.Inset>

	<MobileTabBar />
</Sidebar.Provider>

<style>
	.skip-link {
		position: fixed;
		top: 0.5rem;
		left: 0.5rem;
		z-index: 100;
		padding: 0.6rem 1rem;
		border-radius: 0.5rem;
		background: var(--primary);
		color: var(--primary-foreground);
		font-weight: 700;
	}

	.skip-link:not(:focus) {
		clip-path: inset(50%);
		pointer-events: none;
	}

	.main:focus {
		outline: none;
	}

	.header-2 {
		position: sticky;
		top: 0;
		z-index: 30;
		display: flex;
		height: 3.5rem;
		flex-shrink: 0;
		align-items: center;
		gap: 0.75rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		background-color: var(--background);
		padding-inline: 1rem;
	}

	@media (width >= 64rem) {
		.header-2 {
			padding-inline: 1.5rem;
		}
	}

	:global(.layout-sidebar-trigger) {
		margin-left: -0.25rem;
	}

	@media (width < 48rem) {
		:global(.layout-sidebar-trigger) {
			display: none;
		}
	}

	.link-2 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	@media (width >= 48rem) {
		.link-2 {
			display: none;
		}
	}

	.image {
		width: 1.75rem;
		height: 1.75rem;
	}

	:global(.layout-button) {
		margin-left: auto;
		height: 2.25rem;
		gap: 0.5rem;
		padding-inline: 0.75rem;
		font-weight: 400;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		:global(.layout-button) {
			width: 16rem;
			justify-content: flex-start;
		}
	}

	:global(.layout-icon-16) {
		width: 1rem;
		height: 1rem;
	}

	.copy-11 {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	@media (width >= 40rem) {
		.copy-11 {
			position: static;
			width: auto;
			height: auto;
			clip-path: none;
		}
	}

	:global(.layout-kbd) {
		margin-left: auto;
		display: none;
	}

	@media (width >= 40rem) {
		:global(.layout-kbd) {
			display: inline-flex;
		}
	}

	.main {
		container-type: inline-size;
		container-name: main;
		flex: 1;
		padding-inline: 1rem;
		padding-top: 1.5rem;
		padding-bottom: 2.5rem;
	}

	@media (width < 48rem) {
		.main {
			padding-bottom: calc(5rem + env(safe-area-inset-bottom));
		}
	}

	@media (width >= 64rem) {
		.main {
			padding-inline: 1.5rem;
			padding-top: 2rem;
		}
	}
</style>
