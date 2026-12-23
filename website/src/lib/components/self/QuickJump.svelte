<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Badge } from '$lib/components/ui/badge';
	import CoinIcon from './CoinIcon.svelte';
	import Kbd from './Kbd.svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Search01Icon,
		Home03Icon,
		Store01Icon,
		ArrowUpDownIcon,
		Joystick04Icon,
		ChampionIcon,
		ShoppingBasket01Icon,
		Award05Icon,
		File01Icon,
		Briefcase01Icon,
		Analytics01Icon,
		Coins02Icon,
		Notification01Icon,
		Activity01Icon,
		ReceiptDollarIcon,
		Settings01Icon,
		UserIcon,
		CrownIcon,
		Key01Icon,
		InformationCircleIcon,
		Shield01Icon,
		Moon01Icon,
		Sun01Icon,
		MessageQuestionIcon,
		StarIcon,
		Clock01Icon,
		Money01Icon,
		UserGroupIcon,
		Message01Icon,
		News01Icon,
		LegalHammerIcon,
		BookOpen01Icon,
		Layout01Icon,
		ShieldUserIcon
	} from '@hugeicons/core-free-icons';
	import { afterNavigate, goto } from '$app/navigation';
	import { mode, setMode } from 'mode-watcher';
	import { formatPrice, getPublicUrl } from '$lib/utils';
	import { USER_DATA } from '$lib/stores/user-data';

	let { open = $bindable(false) }: { open?: boolean } = $props();

	type PageEntry = {
		title: string;
		url: string;
		icon: any;
		auth?: boolean;
		admin?: boolean;
		keywords?: string;
	};

	const PAGES: PageEntry[] = [
		{ title: m.home(), url: '/', icon: Home03Icon },
		{ title: m.market(), url: '/market', icon: Store01Icon, keywords: 'coins browse' },
		{ title: m.portfolio(), url: '/portfolio', icon: Briefcase01Icon, auth: true, keywords: 'holdings' },
		{ title: m.transactions(), url: '/transactions', icon: ReceiptDollarIcon, auth: true, keywords: 'history' },
		{ title: m.hopium(), url: '/hopium', icon: ArrowUpDownIcon, keywords: 'predictions bets' },
		{ title: m.arcade(), url: '/arcade', icon: Joystick04Icon, keywords: 'games gamble' },
		{ title: m.arcade_coinflip(), url: '/arcade?game=coinflip', icon: Joystick04Icon, keywords: 'game' },
		{ title: m.arcade_slots(), url: '/arcade?game=slots', icon: Joystick04Icon, keywords: 'game' },
		{ title: m.arcade_mines(), url: '/arcade?game=mines', icon: Joystick04Icon, keywords: 'game' },
		{ title: m.arcade_dice(), url: '/arcade?game=dice', icon: Joystick04Icon, keywords: 'game' },
		{ title: m.arcade_tower(), url: '/arcade?game=tower', icon: Joystick04Icon, keywords: 'game' },
		{ title: m.lottery(), url: '/lottery', icon: Money01Icon, keywords: 'tickets draw' },
		{ title: m.leaderboard(), url: '/leaderboard', icon: ChampionIcon, keywords: 'top rich' },
		{ title: m.season(), url: '/season', icon: ChampionIcon, keywords: 'ranked' },
		{ title: m.live_trades(), url: '/live', icon: Activity01Icon, keywords: 'stream feed' },
		{ title: m.treemap(), url: '/treemap', icon: Analytics01Icon },
		{ title: m.shop(), url: '/shop', icon: ShoppingBasket01Icon, keywords: 'gems crates cosmetics' },
		{ title: m.achievements(), url: '/achievements', icon: Award05Icon },
		{ title: m.groups(), url: '/groups', icon: UserGroupIcon, keywords: 'clans teams community' },
		{ title: m.create_coin_2(), url: '/coin/create', icon: Coins02Icon, keywords: 'new launch' },
		{ title: m.notifications(), url: '/notifications', icon: Notification01Icon, auth: true },
		{ title: m.messages(), url: '/chat', icon: Message01Icon, auth: true, keywords: 'chat dm inbox' },
		{ title: m.friends(), url: '/friends', icon: UserGroupIcon, auth: true, keywords: 'followers following' },
		{ title: m.vip(), url: '/vip', icon: CrownIcon, keywords: 'membership crown' },
		{ title: m.battlepass(), url: '/battlepass', icon: Award05Icon, keywords: 'battle pass rewards season pass' },
		{ title: m.quests(), url: '/quests', icon: File01Icon, keywords: 'daily weekly monthly tasks missions' },
		{ title: m.updates(), url: '/updates', icon: News01Icon, keywords: 'news changelog announcements' },
		{ title: m.prestige(), url: '/prestige', icon: CrownIcon, auth: true },
		{ title: m.settings(), url: '/settings', icon: Settings01Icon, auth: true, keywords: 'account profile' },
		{ title: m.api(), url: '/api', icon: Key01Icon, auth: true, keywords: 'keys developer' },
		{ title: m.terms_of_service(), url: '/legal/terms', icon: LegalHammerIcon, keywords: 'legal tos' },
		{ title: m.privacy_policy(), url: '/legal/privacy', icon: BookOpen01Icon, keywords: 'legal privacy' },
		{ title: m.about(), url: '/about', icon: InformationCircleIcon },
		{ title: m.admin_dashboard(), url: '/admin', icon: Layout01Icon, admin: true },
		{ title: m.admin_head(), url: '/admin/head', icon: ShieldUserIcon, admin: true },
		{ title: m.admin_users(), url: '/admin/users', icon: Shield01Icon, admin: true },
		{ title: m.admin_promo_codes(), url: '/admin/promo', icon: Shield01Icon, admin: true },
		{ title: m.admin_seasons(), url: '/admin/seasons', icon: Shield01Icon, admin: true },
		{ title: m.admin_transactions(), url: '/admin/transactions', icon: ReceiptDollarIcon, admin: true },
		{ title: m.admin_logs_2(), url: '/admin/logs', icon: Shield01Icon, admin: true }
	];

	const FILTERS = [
		{ id: 'all', label: m.all() },
		{ id: 'coin', label: m.coins() },
		{ id: 'user', label: m.players_2() },
		{ id: 'question', label: m.hopium() },
		{ id: 'page', label: m.pages() }
	] as const;
	type FilterId = (typeof FILTERS)[number]['id'];

	type Item = {
		kind: 'coin' | 'user' | 'question' | 'page' | 'action';
		group: string;
		key: string;
		url?: string;
		run?: () => void;
		coin?: any;
		user?: any;
		question?: any;
		page?: PageEntry;
		title?: string;
		icon?: any;
	};

	const RECENTS_KEY = 'rugplay:quick-jump-recents';
	const MAX_RECENTS = 5;
	type Recent = { kind: 'coin' | 'user'; id: string };

	let query = $state('');
	let filter = $state<FilterId>('all');
	let coins = $state<any[]>([]);
	let users = $state<any[]>([]);
	let questions = $state<any[] | null>(null);
	let watchlist = $state<any[]>([]);
	let following = $state<any[]>([]);
	let recents = $state<Recent[]>([]);
	let searching = $state(false);
	let selected = $state(0);
	let listElement = $state<HTMLDivElement>();

	let trimmed = $derived(query.trim());
	let needle = $derived(trimmed.toLowerCase());
	const shows = (kind: FilterId) => filter === 'all' || filter === kind;

	let pageItems = $derived<Item[]>(
		!shows('page')
			? []
			: [
					...($USER_DATA && (!needle || 'my profile account'.includes(needle))
						? [
								{
									kind: 'page' as const,
									group: 'Pages',
									key: 'page:profile',
									url: `/user/${$USER_DATA.username}`,
									page: { title: m.my_profile(), url: '', icon: UserIcon }
								}
							]
						: []),
					...PAGES.filter(
						(entry) =>
							(!entry.auth || $USER_DATA) &&
							(!entry.admin || $USER_DATA?.isAdmin) &&
							(needle
								? `${entry.title} ${entry.url} ${entry.keywords ?? ''}`.toLowerCase().includes(needle)
								: !entry.admin && !entry.url.startsWith('/arcade?'))
					).map((entry) => ({
						kind: 'page' as const,
						group: 'Pages',
						key: `page:${entry.url}`,
						url: entry.url,
						page: entry
					}))
				]
	);

	let actionItems = $derived<Item[]>(
		filter !== 'all' ||
			(needle &&
				(needle.length < 3 ||
					!['toggle', 'switch', 'dark', 'light', 'mode', 'theme'].some((word) =>
						word.startsWith(needle)
					)))
			? []
			: [
					{
						kind: 'action' as const,
						group: 'Actions',
						key: 'action:theme',
						title: mode.current === 'light' ? m.switch_to_dark_mode() : m.switch_to_light_mode(),
						icon: mode.current === 'light' ? Moon01Icon : Sun01Icon,
						run: () => setMode(mode.current === 'light' ? 'dark' : 'light')
					}
				]
	);

	let questionItems = $derived<Item[]>(
		!shows('question') || !questions || (!needle && filter !== 'question')
			? []
			: questions
					.filter((entry) => !needle || entry.question.toLowerCase().includes(needle))
					.slice(0, filter === 'question' ? 12 : 4)
					.map((entry) => ({
						kind: 'question' as const,
						group: 'Hopium',
						key: `question:${entry.id}`,
						url: `/hopium/${entry.id}`,
						question: entry
					}))
	);

	const coinItem = (coin: any, group: string): Item => ({
		kind: 'coin',
		group,
		key: `${group}:${coin.symbol}`,
		url: `/coin/${coin.symbol}`,
		coin
	});

	let idleItems = $derived<Item[]>(
		needle
			? []
			: [
					...(shows('coin') ? watchlist.slice(0, 5).map((coin) => coinItem(coin, m.your_watchlist())) : []),
					...(shows('user')
						? following.slice(0, filter === 'user' ? 12 : 4).map((user) => ({
								kind: 'user' as const,
								group: 'Following',
								key: `following:${user.username}`,
								url: `/user/${user.username}`,
								user
							}))
						: []),
					...recents
						.filter((recent) => shows(recent.kind))
						.map((recent) =>
							recent.kind === 'coin'
								? coinItem({ symbol: recent.id, name: `*${recent.id}` }, m.recently_viewed())
								: {
										kind: 'user' as const,
										group: m.recently_viewed(),
										key: `recent-user:${recent.id}`,
										url: `/user/${recent.id}`,
										user: { username: recent.id, name: recent.id }
									}
						)
				]
	);

	let items = $derived<Item[]>([
		...idleItems,
		...(shows('coin') ? coins.map((coin) => coinItem(coin, 'Coins')) : []),
		...(shows('user')
			? users.map((user) => ({
					kind: 'user' as const,
					group: 'Players',
					key: `user:${user.username}`,
					url: `/user/${user.username}`,
					user
				}))
			: []),
		...questionItems,
		...pageItems,
		...actionItems
	]);

	function loadRecents(): Recent[] {
		try {
			const stored = JSON.parse(localStorage.getItem(RECENTS_KEY) ?? '[]');
			return Array.isArray(stored) ? stored.slice(0, MAX_RECENTS) : [];
		} catch {
			return [];
		}
	}

	afterNavigate(({ to }) => {
		const routeId = to?.route.id;
		const recent: Recent | null =
			routeId === '/coin/[coinSymbol]' && to?.params?.coinSymbol
				? { kind: 'coin', id: to.params.coinSymbol.toUpperCase() }
				: routeId === '/user/[username]' && to?.params?.username
					? { kind: 'user', id: to.params.username }
					: null;
		if (!recent) return;

		try {
			const next = [
				recent,
				...loadRecents().filter((entry) => entry.kind !== recent.kind || entry.id !== recent.id)
			].slice(0, MAX_RECENTS);
			localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
		} catch {
		}
	});

	$effect(() => {
		if (!open) return;

		query = '';
		filter = 'all';
		coins = [];
		users = [];
		selected = 0;
		recents = loadRecents();

		const controller = new AbortController();
		const load = (url: string) =>
			fetch(url, { signal: controller.signal })
				.then((response) => (response.ok ? response.json() : null))
				.catch(() => null);

		if ($USER_DATA) {
			load('/api/watchlist').then((result) => {
				if (result && !controller.signal.aborted) watchlist = result.coins;
			});
			load('/api/following').then((result) => {
				if (result && !controller.signal.aborted) following = result.players;
			});
		} else {
			watchlist = [];
			following = [];
		}
		load('/api/hopium/questions?status=ACTIVE&limit=50').then((result) => {
			if (result && !controller.signal.aborted) questions = result.questions ?? [];
		});

		return () => controller.abort();
	});

	$effect(() => {
		const term = trimmed;
		const wantCoins = shows('coin');
		const wantUsers = shows('user') && term.length >= 2;
		if (!open || term.length === 0 || (!wantCoins && !wantUsers)) {
			coins = [];
			users = [];
			searching = false;
			return;
		}

		const controller = new AbortController();
		searching = true;
		const load = (url: string) =>
			fetch(url, { signal: controller.signal }).then((response) =>
				response.ok ? response.json() : null
			);
		const timer = setTimeout(async () => {
			try {
				const [coinResult, userResult] = await Promise.all([
					wantCoins
						? load(
								`/api/market?search=${encodeURIComponent(term)}&limit=${filter === 'coin' ? 12 : 6}&sortBy=marketCap&sortOrder=desc`
							)
						: null,
					wantUsers
						? load(
								`/api/users/search?q=${encodeURIComponent(term)}&limit=${filter === 'user' ? 10 : 4}`
							)
						: null
				]);
				if (controller.signal.aborted) return;
				coins = coinResult?.coins ?? [];
				users = userResult?.results ?? [];
				selected = 0;
			} catch {
			} finally {
				if (!controller.signal.aborted) searching = false;
			}
		}, 180);

		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	});

	$effect(() => {
		if (selected >= items.length) selected = Math.max(0, items.length - 1);
	});

	function go(item: Item | undefined) {
		if (!item) return;
		open = false;
		if (item.run) item.run();
		else if (item.url) goto(item.url);
	}

	function setFilter(next: FilterId) {
		filter = next;
		selected = 0;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			if (items.length === 0) return;
			const delta = event.key === 'ArrowDown' ? 1 : -1;
			selected = (selected + delta + items.length) % items.length;
			listElement
				?.querySelector(`[data-index="${selected}"]`)
				?.scrollIntoView({ block: 'nearest' });
		} else if (event.key === 'Tab') {
			event.preventDefault();
			const index = FILTERS.findIndex((entry) => entry.id === filter);
			const delta = event.shiftKey ? -1 : 1;
			setFilter(FILTERS[(index + delta + FILTERS.length) % FILTERS.length].id);
		} else if (event.key === 'Enter') {
			event.preventDefault();
			go(items[selected]);
		}
	}

	let emptyMessage = $derived(
		searching
			? 'Searching...'
			: trimmed
				? m.nothing_found_for_trimmed({ trimmed })
				: filter === 'user'
					? m.type_at_least_two_letters_of()
					: filter === 'coin'
						? m.type_a_coin_name_or_symbol()
						: m.nothing_here_yet()
	);
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		sheet={false}
		class="quick-jump-dialog-content"
	>
		<Dialog.Title class="sr-only">{m.quick_jump()}</Dialog.Title>
		<Dialog.Description class="sr-only">
			{m.search_coins_players_predictions_and_pages()}
		</Dialog.Description>

		<div class="inline-box-9">
			<HugeiconsIcon
				icon={Search01Icon}
				class="quick-jump-icon-16"
			/>
			<!-- svelte-ignore a11y_autofocus -->
			<input
				bind:value={query}
				onkeydown={handleKeydown}
				autofocus
				autocomplete="off"
				spellcheck="false"
				placeholder={m.search_coins_players_predictions_pages()}
				enterkeyhint="search"
				autocapitalize="off"
				autocorrect="off"
				class="field"
			/>
			<Kbd class="quick-jump-kbd">{m.esc()}</Kbd>
		</div>

		<div class="inline-box-10" role="tablist" aria-label={m.result_type()}>
			{#each FILTERS as entry (entry.id)}
				<button
					type="button"
					role="tab"
					aria-selected={filter === entry.id}
					tabindex="-1"
					class="button-3 {filter ===
					entry.id
						? 'highlighted'
						: 'state'}"
					onclick={() => setFilter(entry.id)}
				>
					{entry.label}
				</button>
			{/each}
			<span class="note-8">
				<Kbd>{m.tab()}</Kbd> {m.to_switch()}
			</span>
		</div>

		<div class="spaced-5" bind:this={listElement}>
			{#if items.length === 0}
				<p class="note-9">{emptyMessage}</p>
			{/if}

			{#each items as item, index (item.key)}
				{@const previous = items[index - 1]}
				{#if !previous || previous.group !== item.group}
					<div class="inline-box-11">
						{#if item.group === 'Your watchlist'}
							<HugeiconsIcon icon={StarIcon} class="quick-jump-icon" />
						{:else if item.group === 'Recently viewed'}
							<HugeiconsIcon icon={Clock01Icon} class="icon-12" />
						{/if}
						{item.group}
					</div>
				{/if}
				<button
					type="button"
					data-index={index}
					tabindex="-1"
					class="button-4 {index ===
					selected
						? 'highlighted-2'
						: ''}"
					onmousemove={() => (selected = index)}
					onclick={() => go(item)}
				>
					{#if item.kind === 'coin'}
						<CoinIcon icon={item.coin.icon} symbol={item.coin.symbol} name={item.coin.name} size={6} />
						<span class="ellipsis-5">
							<span class="copy-2">{item.coin.name}</span>
							{#if item.coin.name !== `*${item.coin.symbol}`}
								<span class="fine-print-6">*{item.coin.symbol}</span>
							{/if}
						</span>
						{@const price = item.coin.currentPrice ?? item.coin.price}
						{#if price !== undefined}
							<span class="fine-print-5">${formatPrice(price)}</span>
							<Badge
								variant={item.coin.change24h >= 0 ? 'success' : 'destructive'}
								class="quick-jump-badge"
							>
								{item.coin.change24h >= 0 ? '+' : ''}{item.coin.change24h.toFixed(2)}%
							</Badge>
						{/if}
					{:else if item.kind === 'user'}
						<Avatar.Root class="avatar-2">
							<Avatar.Image src={getPublicUrl(item.user.image)} alt={item.user.name} />
							<Avatar.Fallback class="copy-3">
								{item.user.name?.charAt(0)?.toUpperCase() ?? '?'}
							</Avatar.Fallback>
						</Avatar.Root>
						<span class="ellipsis-5">
							{#if item.user.name !== item.user.username}
								<span class="copy-2">{item.user.name}</span>
							{/if}
							<span class="fine-print-7">@{item.user.username}</span>
						</span>
					{:else if item.kind === 'question'}
						<HugeiconsIcon icon={MessageQuestionIcon} class="quick-jump-icon-16" />
						<span class="ellipsis-5">{item.question.question}</span>
						<Badge variant="outline" class="quick-jump-badge">
							{m.yespercentage_yes({ yesPercentage: item.question.yesPercentage.toFixed(0) })}
						</Badge>
					{:else if item.kind === 'page' && item.page}
						<HugeiconsIcon icon={item.page.icon} class="icon-16-2" />
						<span class="part">{item.page.title}</span>
					{:else}
						<HugeiconsIcon icon={item.icon} class="icon-16-2" />
						<span class="part">{item.title}</span>
					{/if}
				</button>
			{/each}
		</div>
	</Dialog.Content>
</Dialog.Root>

<style>
	:global(.quick-jump-dialog-content) {
		top: 12%;
		translate: -50% 0;
		gap: 0;
		overflow: hidden;
		padding: 0;
	}

	@media (width >= 40rem) {
		:global(.quick-jump-dialog-content) {
			max-width: 36rem;
		}
	}

	:global(.quick-jump-dialog-content>button:last-child) {
		display: none;
	}

	.inline-box-9 {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding-inline: 1rem;
	}

	:global(.quick-jump-icon-16) {
		height: 1rem;
		width: 1rem;
		flex-shrink: 0;
		color: var(--muted-foreground);
	}

	.field {
		height: 3rem;
		width: 100%;
		background-color: transparent;
		font-size: 0.875rem;
		line-height: 1.4286;
		outline-style: none;
	}

	.field::placeholder {
		color: var(--muted-foreground);
	}

	:global(.quick-jump-kbd) {
		display: none;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		:global(.quick-jump-kbd) {
			display: inline-flex;
		}
	}

	.inline-box-10 {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		border-bottom-style: solid;
		border-bottom-width: 1px;
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
	}

	.button-3 {
		cursor: pointer;
		border-radius: var(--radius-md);
		padding-inline: 0.625rem;
		padding-block: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 500;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	.note-8 {
		margin-left: auto;
		display: none;
		align-items: center;
		gap: 0.25rem;
		font-size: 10px;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		.note-8 {
			display: flex;
		}
	}

	.spaced-5 {
		max-height: min(60vh, 440px);
		overflow-y: auto;
		padding: 0.5rem;
	}

	.note-9 {
		padding-block: 2rem;
		text-align: center;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.inline-box-11 {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		padding-inline: 0.5rem;
		padding-top: 0.5rem;
		padding-bottom: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 500;
		color: var(--muted-foreground);
	}

	:global(.quick-jump-icon) {
		height: 0.75rem;
		width: 0.75rem;
		fill: var(--warning);
		color: var(--warning);
	}

	.button-4 {
		display: flex;
		width: 100%;
		cursor: pointer;
		align-items: center;
		gap: 0.75rem;
		border-radius: var(--radius-md);
		padding-inline: 0.5rem;
		padding-block: 0.5rem;
		text-align: left;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.ellipsis-5 {
		min-width: 0;
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.fine-print-6 {
		margin-left: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
		font-variant-numeric: tabular-nums;
	}

	:global(.quick-jump-badge) {
		flex-shrink: 0;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.fine-print-7 {
		margin-left: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.highlighted {
		background-color: var(--primary);
		color: var(--primary-foreground);
	}

	.state {
		color: var(--muted-foreground);
	}

	@media (hover: hover) {
		.state:hover {
			background-color: var(--accent);
			color: var(--accent-foreground);
		}
	}

	.highlighted-2 {
		background-color: var(--accent);
		color: var(--accent-foreground);
	}
</style>
