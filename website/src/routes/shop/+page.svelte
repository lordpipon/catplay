<script lang="ts">
	import { modal } from '$lib/utils/modal';
	import { m as i18n } from '$lib/paraglide/messages';
	import { translateText } from '$lib/i18n';
	import { onMount } from 'svelte';
	import { get } from 'svelte/store';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import * as Card from '$lib/components/ui/card';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import { Button } from '$lib/components/ui/button';
	import SEO from '$lib/components/self/SEO.svelte';
	import { USER_DATA } from '$lib/stores/user-data';
	import { GEMS_BALANCE } from '$lib/stores/gems';
	import {
		NAME_COLOR_CATALOG,
		CRATE_TIERS,
		RARITY_LABEL,
		RARITY_CLASS
	} from '$lib/data/shop-catalog';
	import type { CrateTierId, CrateTier, Rarity } from '$lib/data/shop-catalog';
	import confetti from 'canvas-confetti';
	import { playSound, showConfetti, showSchoolPrideCannons } from '$lib/utils';
	import { volumeSettings } from '$lib/stores/volume-settings';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { GemIcon, InformationCircleIcon } from '@hugeicons/core-free-icons';
	import { haptic } from '$lib/stores/haptics';

	let loadingPackage = $state<string | null>(null);
	let showSuccessModal = $state(false);

	let confirmTier = $state<CrateTierId | null>(null);

	let gemsNeededDialog = $state<{ tierId: CrateTierId; needed: number } | null>(null);

	// Per-crate state
	let activeLootbox = $state<CrateTierId | null>(null);
	let openingBox = $state(false);
	let lootboxResult = $state<any | null>(null);
	let lootboxPhase = $state<'idle' | 'opening' | 'cycling' | 'reveal'>('idle');
	let spotlightColor = $state<string>('');

	// Cycling state
	interface CycleItem {
		label: string;
		classes: string;
		style?: string;
	}
	let cycleItems = $state<CycleItem[]>([]);
	let cycleIndex = $state(0);
	let cycleTimers: ReturnType<typeof setTimeout>[] = [];
	let shaking = $state(false);
	let spotlightIntensity = $state(0);
	let revealTriggered = $state(false);

	const RARITY_RAY_COLOR: Record<string, string> = {
		uncommon: '#10b981',
		rare: '#3b82f6',
		epic: '#a855f7',
		legendary: '#eab308',
		mythic: '#e5484d'
	};

	// Inventory state
	let ownedColors = $state<string[]>([]);
	let isVip = $state(false);
	let equippedColor = $state<string | null>(null);

	// Crates never drop VIP colors for other players, so the reel should not tease them
	let droppableColors = $derived(NAME_COLOR_CATALOG.filter((c) => isVip || !c.vip));

	const COLOR_GROUPS = [
		...(['uncommon', 'rare', 'epic', 'legendary', 'mythic'] as const).map((rarity) => ({
			id: rarity as string,
			label: RARITY_LABEL[rarity],
			accent: RARITY_RAY_COLOR[rarity],
			colors: NAME_COLOR_CATALOG.filter((c) => c.rarity === rarity && !c.vip)
		})),
		{
			id: 'vip',
			label: i18n.vip(),
			accent: 'var(--primary)',
			colors: NAME_COLOR_CATALOG.filter((c) => c.vip)
		}
	];

	const CRATE_LIST: CrateTier[] = [
		CRATE_TIERS.standard,
		CRATE_TIERS.premium,
		CRATE_TIERS.legendary,
		CRATE_TIERS.mythic
	];
	let cycleBackground: HTMLAudioElement | null = null;

	onMount(async () => {
		volumeSettings.load();

		const params = new URLSearchParams(window.location.search);
		if (params.get('success') === 'true') {
			showSuccessModal = true;
			window.history.replaceState({}, '', '/shop');
		}

		if ($USER_DATA) {
			await loadInventory();
		}
	});

	async function loadInventory() {
		const res = await fetch('/api/shop/inventory');
		if (res.ok) {
			const data = await res.json();
			ownedColors = data.nameColors ?? [];
			isVip = data.isVip;
			GEMS_BALANCE.set(data.gems ?? 0);
			equippedColor = $USER_DATA?.nameColor ?? null;
		}
	}

	async function handleEquipColor(key: string | null) {
		const res = await fetch('/api/shop/equip', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ itemType: 'namecolor', itemKey: key })
		});
		if (res.ok) {
			equippedColor = key;
			haptic.trigger('light');
			toast.success(translateText(key ? i18n.color_equipped() : i18n.color_unequipped()));
		} else {
			const data = await res.json();
			toast.error(translateText(data.error ?? i18n.failed_to_equip()));
		}
	}

	function requestOpenLootbox(tierId: CrateTierId) {
		if (openingBox) return;
		if (!$USER_DATA) {
			goto('/');
			return;
		}
		const tier = CRATE_TIERS[tierId];
		const balance = $GEMS_BALANCE ?? 0;
		if (balance < tier.cost) {
			const needed = tier.cost - balance;
			gemsNeededDialog = { tierId, needed };
			return;
		}
		confirmTier = tierId;
	}

	type DescriptionPart = { text: string; rarity?: Rarity };
	/** Escape does what the button on screen does: skip the animation, then close. */
	function leaveLootbox() {
		if (lootboxPhase === 'cycling') skipToReveal();
		else if (lootboxPhase === 'reveal') resetLootbox();
	}

	const focusNow = (element: HTMLElement) => element.focus();

	function parseDescription(text: string): DescriptionPart[] {
		// Rarity names come from the current language, longest first so that
		// "uncommon" is not read as another, shorter name inside it.
		const names = (Object.keys(RARITY_LABEL) as Rarity[])
			.map((rarity) => ({ rarity, name: translateText(RARITY_LABEL[rarity]).toLowerCase() }))
			.sort((a, b) => b.name.length - a.name.length);
		const pattern = new RegExp(
			names.map(({ name }) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
			'giu'
		);
		const parts: DescriptionPart[] = [];
		let lastIndex = 0;
		for (const match of text.matchAll(pattern)) {
			if (match.index > lastIndex) parts.push({ text: text.slice(lastIndex, match.index) });
			parts.push({
				text: match[0],
				rarity: names.find(({ name }) => name === match[0].toLowerCase())?.rarity
			});
			lastIndex = match.index + match[0].length;
		}
		if (lastIndex < text.length) parts.push({ text: text.slice(lastIndex) });
		return parts;
	}

	function playSoundWithPitch(sound: string, pitch: number = 1.0) {
		try {
			const settings = get(volumeSettings);
			if (settings.muted) return;
			const audio = new Audio(`/sound/${sound}.mp3`);
			audio.volume = Math.max(0, Math.min(1, settings.master));
			audio.playbackRate = pitch;
			audio.play().catch(console.error);
		} catch (e) {
			console.error(e);
		}
	}

	function startCyclingBackground() {
		stopCyclingBackground();
		try {
			const settings = get(volumeSettings);
			if (settings.muted) return;
			const audio = new Audio('/sound/background.mp3');
			audio.volume = Math.max(0, Math.min(1, settings.master)) * 0.55;
			audio.loop = true;
			audio.play().catch(console.error);
			cycleBackground = audio;
		} catch (e) {
			console.error(e);
		}
	}

	function stopCyclingBackground() {
		if (cycleBackground) {
			cycleBackground.pause();
			cycleBackground = null;
		}
	}

	function confirmAndOpen() {
		if (!confirmTier) return;
		const tierId = confirmTier;
		confirmTier = null;
		handleOpenLootbox(tierId);
	}

	function generateCyclePool(tier: CrateTier): CycleItem[] {
		const pool: CycleItem[] = [];
		for (const reward of tier.rewards) {
			if (reward.type === 'buss') {
				for (let i = 0; i < 2; i++) {
					const amt = Math.floor(Math.random() * (reward.max - reward.min) + reward.min);
					pool.push({ label: `$${amt.toLocaleString()}`, classes: 'tone-up' });
				}
			} else if (reward.rarity) {
				for (const color of droppableColors.filter((c) => c.rarity === reward.rarity)) {
					pool.push({ label: color.label, classes: color.classes, style: color.style });
				}
			}
		}
		return pool;
	}

	function rewardToCycleItem(reward: any): CycleItem {
		if (reward.type === 'buss') {
			return { label: `$${reward.bussAmount.toFixed(2)}`, classes: 'tone-up' };
		}
		const c = reward.colorKey ? NAME_COLOR_CATALOG.find((x) => x.key === reward.colorKey) : null;
		if (c) return { label: c.label, classes: c.classes, style: c.style };
		return { label: `$${(reward.bussAmount ?? 0).toFixed(2)}`, classes: 'tone-up' };
	}

	function shuffleArray<T>(arr: T[]): T[] {
		const a = [...arr];
		for (let i = a.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[a[i], a[j]] = [a[j], a[i]];
		}
		return a;
	}

	const RARITY_ORDER: Rarity[] = ['uncommon', 'rare', 'epic', 'legendary', 'mythic'];
	const CYCLE_TICK_MS = 100;
	const CYCLE_TICKS_PER_STAGE = 14; // ~1.4s per stage
	const CYCLE_PITCHES = [1.0, 1.15, 1.3, 1.5, 1.75];

	function getRarityStagePool(rarityIdx: number): CycleItem[] {
		return droppableColors.filter((c) => c.rarity === RARITY_ORDER[rarityIdx]).map((c) => ({
			label: c.label,
			classes: c.classes,
			style: c.style
		}));
	}

	function startCycling(tier: CrateTier, reward: any) {
		const resultRarity: Rarity | null = reward.colorRarity ?? null;
		const resultRarityIdx = resultRarity ? RARITY_ORDER.indexOf(resultRarity) : -1;

		// build the list of rarity stages the animation escalates through
		const stageRarities: Rarity[] = [];
		if (resultRarityIdx >= 0) {
			const startIdx = Math.min(resultRarityIdx, 1);
			for (let r = startIdx; r <= resultRarityIdx; r++) {
				stageRarities.push(RARITY_ORDER[r]);
			}
		}
		const numStages = 1 + stageRarities.length;

		const allPool = shuffleArray(generateCyclePool(tier));
		const stagePools: CycleItem[][] = [allPool];
		for (const rarity of stageRarities) {
			stagePools.push(shuffleArray(getRarityStagePool(RARITY_ORDER.indexOf(rarity))));
		}

		const flatItems: CycleItem[] = [];
		for (let s = 0; s < numStages; s++) {
			const pool = stagePools[s];
			for (let t = 0; t < CYCLE_TICKS_PER_STAGE; t++) {
				flatItems.push(pool[t % pool.length]);
			}
		}

		cycleItems = flatItems;
		cycleIndex = 0;
		lootboxPhase = 'cycling';
		spotlightColor = RARITY_RAY_COLOR['uncommon'];
		spotlightIntensity = 0;
		revealTriggered = false;

		startCyclingBackground();

		for (let i = 0; i < flatItems.length; i++) {
			const idx = i;
			cycleTimers.push(
				setTimeout(() => {
					cycleIndex = idx;
				}, idx * CYCLE_TICK_MS)
			);
		}

		for (let s = 1; s < numStages; s++) {
			const rarity = stageRarities[s - 1];
			const pitch = CYCLE_PITCHES[s] ?? 1.75;
			const t = s * CYCLE_TICKS_PER_STAGE * CYCLE_TICK_MS;
			const intensity = s;
			cycleTimers.push(
				setTimeout(() => {
					spotlightColor = RARITY_RAY_COLOR[rarity] ?? tier.accent;
					spotlightIntensity = intensity;
					playSoundWithPitch('flip', pitch);
					playSoundWithPitch('click', pitch);
					shaking = true;
					setTimeout(() => {
						shaking = false;
					}, 300);
				}, t)
			);
		}

		const totalMs = flatItems.length * CYCLE_TICK_MS;
		cycleTimers.push(
			setTimeout(() => {
				if (revealTriggered) return;
				revealTriggered = true;
				stopCyclingBackground();
				const rewardItem = rewardToCycleItem(reward);
				cycleItems = [rewardItem];
				cycleIndex = 0;
				spotlightColor = resultRarity ? (RARITY_RAY_COLOR[resultRarity] ?? tier.accent) : '#22c55e';
				spotlightIntensity = numStages;
				playSoundWithPitch('chest_end', 1.0);
				setTimeout(() => triggerReveal(), 600);
			}, totalMs)
		);
	}

	function skipToReveal() {
		if (lootboxPhase !== 'cycling' || revealTriggered) return;
		revealTriggered = true;
		for (const t of cycleTimers) clearTimeout(t);
		cycleTimers = [];
		stopCyclingBackground();
		if (lootboxResult) {
			const rarity: Rarity | null = lootboxResult.colorRarity ?? null;
			const tier = activeLootbox ? CRATE_TIERS[activeLootbox] : null;
			const rewardItem = rewardToCycleItem(lootboxResult);
			cycleItems = [rewardItem];
			cycleIndex = 0;
			spotlightColor = rarity ? (RARITY_RAY_COLOR[rarity] ?? tier?.accent ?? '#fff') : '#22c55e';
			const rarityIdx = rarity ? RARITY_ORDER.indexOf(rarity) : -1;
			const stageCount = rarityIdx >= 0 ? 1 + (rarityIdx - Math.min(rarityIdx, 1) + 1) : 1;
			spotlightIntensity = stageCount;
		}
		playSoundWithPitch('chest_end', 1.0);
		setTimeout(() => triggerReveal(), 300);
	}

	function triggerReveal() {
		lootboxPhase = 'reveal';
		const rarity = lootboxResult?.colorRarity;
		if (rarity === 'legendary') {
			haptic.trigger('heavy');
			showSchoolPrideCannons(confetti);
			showConfetti(confetti);
		} else if (rarity === 'epic') {
			haptic.trigger('medium');
			showConfetti(confetti);
		} else {
			haptic.trigger('light');
		}
	}

	async function handleOpenLootbox(tierId: CrateTierId) {
		if (openingBox) return;
		const tier = CRATE_TIERS[tierId];

		activeLootbox = tierId;
		openingBox = true;
		lootboxPhase = 'opening';
		playSound('chest');

		const fetchPromise = fetch('/api/shop/crate', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ tier: tierId })
		});

		await new Promise((r) => setTimeout(r, 1200));

		const res = await fetchPromise;
		const data = await res.json();

		if (res.ok) {
			lootboxResult = data.reward;
			GEMS_BALANCE.set(data.newGems);
			if (data.reward.type === 'color' && data.reward.colorKey) {
				ownedColors = [...ownedColors, data.reward.colorKey];
			}

			spotlightColor = tier.accent;
			startCycling(tier, data.reward);
		} else {
			toast.error(translateText(data.error ?? i18n.failed_to_open_lootbox()));
			haptic.trigger('error');
			lootboxPhase = 'idle';
		}
		openingBox = false;
	}

	function resetLootbox() {
		for (const t of cycleTimers) clearTimeout(t);
		cycleTimers = [];
		stopCyclingBackground();
		cycleItems = [];
		cycleIndex = 0;
		lootboxResult = null;
		spotlightColor = '';
		spotlightIntensity = 0;
		shaking = false;
		revealTriggered = false;
		lootboxPhase = 'idle';
		activeLootbox = null;
	}
</script>

<SEO
	title={i18n.shop_catplay()}
	description="Buy Gems to unlock name colors and cosmetics in Catplay. Open crates for random rewards."
	keywords="catplay shop, gems, name colors, cosmetics, crates"
/>

{#if showSuccessModal}
	<div
		class="overlay"
		aria-label={i18n.thanks_for_the_purchase()}
		{@attach modal(() => (showSuccessModal = false))}
	>
		<Card.Root class="shop-card">
			<Card.Header class="part-2">
				<div class="inline-box-9">
					<HugeiconsIcon icon={GemIcon} size={56} color="var(--gems)" strokeWidth={1.5} />
				</div>
				<Card.Title>{i18n.thanks_for_the_purchase()}</Card.Title>
				<Card.Description>{i18n.your_gems_will_appear_in_your()}</Card.Description>
			</Card.Header>
			<Card.Footer class="inline-box-5">
				<Button variant="outline" class="part" onclick={() => (showSuccessModal = false)}>
					{i18n.continue()}
				</Button>
			</Card.Footer>
		</Card.Root>
	</div>
{/if}

{#if gemsNeededDialog}
	{@const { needed } = gemsNeededDialog}
	<div
		class="overlay"
		aria-label={i18n.not_enough_gems()}
		{@attach modal(() => (gemsNeededDialog = null))}
	>
		<Card.Root class="shop-card-2">
			<Card.Header>
				<div class="inline-box-10">
					<HugeiconsIcon icon={GemIcon} size={40} color="var(--gems)" strokeWidth={1.5} />
				</div>
				<Card.Title>{i18n.not_enough_gems()}</Card.Title>
				<Card.Description class="card-description">
					{i18n.you_need()}
					<span class="copy-4" style="color: var(--gems)">{needed.toLocaleString()}</span>
					{i18n.more_gems_to_open_this_crate()}
				</Card.Description>
			</Card.Header>
			<Card.Footer class="inline-box-5">
				<Button variant="outline" class="part" onclick={() => (gemsNeededDialog = null)}>
					{i18n.no_thanks()}
				</Button>
			</Card.Footer>
		</Card.Root>
	</div>
{/if}

{#if confirmTier}
	{@const tier = CRATE_TIERS[confirmTier]}
	<div
		class="overlay"
		aria-label={i18n.open_label({ label: tier.label })}
		{@attach modal(() => (confirmTier = null))}
	>
		<Card.Root class="shop-card-3">
			<Card.Header>
				<div class="spaced-5">
					<div
						class="chest-sprite chest-idle spaced-5"
						style="background-image: url('{tier.sprite.idle}');"
					></div>
				</div>
				<Card.Title>{i18n.open_label({ label: tier.label })}</Card.Title>
				<Card.Description>
					<span class="center-3">
						{i18n.this_will_cost()}
						<HugeiconsIcon icon={GemIcon} size={14} color="var(--gems)" strokeWidth={2} />
						<span class="copy-11" style="color: var(--gems)">{tier.cost}</span>
						{i18n.gems_2()}
					</span>
				</Card.Description>
			</Card.Header>
			<Card.Footer class="inline-box-5">
				<Button variant="outline" class="part" onclick={() => (confirmTier = null)}>
					{i18n.cancel()}
				</Button>
				<Button class="part" onclick={confirmAndOpen}>{i18n.open()}</Button>
			</Card.Footer>
		</Card.Root>
	</div>
{/if}

{#if activeLootbox}
	{@const tier = CRATE_TIERS[activeLootbox]}
	<div class="overlay-2" aria-label={tier.label} {@attach modal(leaveLootbox)}>
		<Card.Root class="shop-card-4 {shaking ? 'crate-shake' : ''}">
			<Card.Header>
				<Card.Title>{tier.label}</Card.Title>
			</Card.Header>
			<Card.Content>
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div onclick={skipToReveal} class={lootboxPhase === 'cycling' ? 'shop-state' : ''}>
					<div class="lootbox-stage">
						{#if lootboxPhase === 'cycling' || lootboxPhase === 'reveal'}
							<div
								class="spotlight"
								style="--spotlight-color: {spotlightColor}; --spotlight-scale: {1 +
									spotlightIntensity * 0.6}; --spotlight-opacity: {Math.round(
									(0.4 + spotlightIntensity * 0.15) * 100
								)}%;"
							></div>
							<div class="lootbox-content">
								{#if lootboxPhase === 'reveal' && lootboxResult}
									{@const colorItem = lootboxResult.colorKey
										? NAME_COLOR_CATALOG.find((c) => c.key === lootboxResult.colorKey)
										: null}
									<div class="reveal-item column-3">
										{#if lootboxResult.type === 'buss'}
											<div class="spaced-6">
												<p class="figure-4">
													+${lootboxResult.bussAmount.toFixed(2)}
												</p>
											</div>
										{:else if colorItem}
											<div class="spaced-6">
												<p
													class="shop-figure {colorItem.classes}"
													style={colorItem.style ?? ''}
												>
													{lootboxResult.colorLabel ?? lootboxResult.colorKey}
												</p>
											</div>
											<p
												class="shop-copy {lootboxResult.colorRarity === 'legendary'
													? 'shop-state-2'
													: 'shop-tone-muted'}"
											>
												{i18n.colorrarity_name_color({ colorRarity: lootboxResult.colorRarity })}
											</p>
											{#if lootboxResult.bussAmount > 0}
												<p class="copy-12">
													+${lootboxResult.bussAmount.toFixed(2)}
												</p>
											{/if}
										{:else}
											<div class="spaced-6">
												<p class="figure-4">
													+${(lootboxResult.bussAmount ?? 0).toFixed(2)}
												</p>
											</div>
										{/if}
									</div>
								{:else if lootboxPhase === 'cycling' && cycleItems.length > 0}
									{#key cycleIndex}
										{@const item = cycleItems[cycleIndex]}
										<div class="cycle-item column-4">
											<div class="spaced-7">
												<p class="shop-figure {item.classes}" style={item.style ?? ''}>
													{item.label}
												</p>
											</div>
										</div>
									{/key}
								{/if}
							</div>
						{:else if lootboxPhase === 'opening'}
							<div
								class="chest-sprite chest-open lootbox-opening"
								style="background-image: url('{tier.sprite.open}');"
							></div>
						{:else}
							<div
								class="chest-sprite chest-idle"
								style="background-image: url('{tier.sprite.idle}');"
							></div>
						{/if}
					</div>
					{#if lootboxPhase === 'cycling'}
						<div class="placeholder-2">
							<Button variant="ghost" size="sm" onclick={skipToReveal} {@attach focusNow}
								>{i18n.click_to_skip()}</Button
							>
						</div>
					{/if}
				</div>
			</Card.Content>
			<Card.Footer class="shop-card-footer">
				{#if lootboxPhase === 'reveal'}
					<Button variant="outline" onclick={resetLootbox} {@attach focusNow}>{i18n.close()}</Button>
				{/if}
			</Card.Footer>
		</Card.Root>
	</div>
{/if}

<div class="page shop-stack">
	<div class="bar-7">
		<div>
			<h1 class="inline-box">
				{i18n.shop()}
			</h1>
			<p class="note-6">{i18n.unlock_cosmetics_with_gems()}</p>
		</div>
		<div class="inline-box-11">
			<HugeiconsIcon icon={GemIcon} size={20} color="var(--gems)" strokeWidth={2} />
			<span class="copy-11">
				{$GEMS_BALANCE !== null ? $GEMS_BALANCE.toLocaleString() : '—'}
			</span>
			<span class="note">{i18n.gems_2()}</span>
		</div>
	</div>

	<section>
		<div class="spaced-8">
			<h2 class="title-3">{i18n.crates()}</h2>
			<p class="note">{i18n.open_crates_to_win_name_colors()}</p>
		</div>
		{#if !$USER_DATA}
			<div class="spaced-3">
				<p class="note-8">{i18n.sign_in_to_open_crates()}</p>
				<Button onclick={() => goto('/')}>{i18n.sign_in()}</Button>
			</div>
		{:else}
			<div class="grid-box-5">
				{#each CRATE_LIST as tier}
					<div class="crate">
					<button
						class="lootbox-card group shop-button {!openingBox ? 'shop-state' : 'shop-dimmed'}"
						style="--accent: {tier.accent}; border-color: color-mix(in srgb, {tier.accent} 40%, transparent);"
						disabled={openingBox}
						onclick={() => requestOpenLootbox(tier.id)}
					>
						<div
							class="shop-overlay"
							style="background: radial-gradient(ellipse at 50% 0%, color-mix(in srgb, {tier.accent} 15%, transparent), transparent 70%);"
						></div>

						<div class="column-5">
							<div
								class="chest-sprite chest-idle-card"
								style="background-image: url('{tier.sprite.idle}');"
							></div>

							<div class="column-6">
								<h3 class="title-4" style="color: {tier.accent}">{tier.label}</h3>
								<p class="fine-print-6">
									{#each parseDescription(translateText(tier.description)) as part}{#if part.rarity}<span
												class={RARITY_CLASS[part.rarity]}>{part.text}</span
											>{:else}{part.text}{/if}{/each}
								</p>
							</div>
						</div>

						<div
							class="center-4"
						>
							<HugeiconsIcon icon={GemIcon} size={14} color="var(--gems)" strokeWidth={2} />
							<span class="figure-5" style="color: var(--gems)">{tier.cost}</span>
						</div>
					</button>
					<Tooltip.Root>
						<Tooltip.Trigger class="crate-info" aria-label={i18n.show_details()}>
							<HugeiconsIcon
								icon={InformationCircleIcon}
								class="shop-icon"
							/>
						</Tooltip.Trigger>
						<Tooltip.Content
							class="shop-tooltip-content"
							arrowClasses="shop-tooltip-content-2"
						>
							<div class="shop-stack-2">
								{#each tier.rewards as reward}
									<div class="bar-8">
										<span
											class={reward.rarity
												? RARITY_CLASS[reward.rarity]
												: 'shop-tone-muted'}>{translateText(reward.label)}</span
										>
										<span class="badge">{reward.weight}%</span>
									</div>
								{/each}
								<div class="note-9">
									{i18n.duplicate_colors_award_catplay_money_instead()}
								</div>
							</div>
						</Tooltip.Content>
					</Tooltip.Root>
					</div>
				{/each}
			</div>
		{/if}
	</section>

	<section>
		<div class="spaced-8">
			<h2 class="title-3">{i18n.inventory()}</h2>
			<p class="note">{i18n.all_unlockable_name_colors()}</p>
		</div>
		{#if $USER_DATA && equippedColor}
			<div class="bar-9">
				<span class="title"
					>{i18n.currently_equipped()} <strong
						class={NAME_COLOR_CATALOG.find((c) => c.key === equippedColor)?.classes ?? ''}
						style={NAME_COLOR_CATALOG.find((c) => c.key === equippedColor)?.style ?? ''}
						>{NAME_COLOR_CATALOG.find((c) => c.key === equippedColor)?.label ??
							equippedColor}</strong
					></span
				>
				<Button variant="outline" size="sm" onclick={() => handleEquipColor(null)}>{i18n.unequip()}</Button>
			</div>
		{/if}
		<Card.Root>
			<Card.Content>
				{#each COLOR_GROUPS as group, i (group.id)}
					{#if i > 0}
						<div class="spaced-9"></div>
					{/if}
					<h3 class="title-5" style="color: color-mix(in oklab, {group.accent} 45%, var(--foreground))">{translateText(group.label)}</h3>
					{#if group.id === 'vip'}
						<p class="note-2">
							{i18n.crates_only_drop_these_for_vips()}
							{#if !isVip}<a href="/vip" class="link-2">{i18n.get_vip()}</a>{/if}
						</p>
					{/if}
					<div class="grid-box-6">
						{#each group.colors as color (color.key)}
							{@const owned = ownedColors.includes(color.key)}
							{@const equipped = equippedColor === color.key}
							<div
								class="shop-bar {owned || color.vip ? '' : 'shop-dimmed-2'}
								{equipped ? 'shop-highlighted' : ''}"
							>
								<span class="{color.classes} copy-5" style={color.style ?? ''}
									>{color.label}</span
								>
								{#if owned && $USER_DATA}
									<Button
										variant={equipped ? 'default' : 'outline'}
										size="sm"
										onclick={() => handleEquipColor(equipped ? null : color.key)}
									>
										{equipped ? i18n.equipped() : i18n.equip()}
									</Button>
								{:else}
									<span class="fine-print">
										{color.vip ? i18n.vip_rarity_label({ RARITY_LABEL: translateText(RARITY_LABEL[color.rarity]) }) : i18n.locked()}
									</span>
								{/if}
							</div>
						{/each}
					</div>
				{/each}
			</Card.Content>
		</Card.Root>
	</section>
</div>

<style>
	.overlay {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: flex;
		align-items: center;
		justify-content: center;
		background-color: color-mix(in oklab, #000 70%, transparent);
		padding: 1rem;
	}

	:global(.shop-card) {
		width: 100%;
		max-width: 28rem;
	}

	.inline-box-9 {
		margin-bottom: 0.75rem;
		display: flex;
		justify-content: center;
	}

	:global(.shop-card-2) {
		width: 100%;
		max-width: 24rem;
		text-align: center;
	}

	.inline-box-10 {
		margin-bottom: 0.5rem;
		display: flex;
		justify-content: center;
	}

	:global(.shop-card-3) {
		width: 100%;
		max-width: 20rem;
		text-align: center;
	}

	.spaced-5 {
		margin-inline: auto;
	}

	.center-3 {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
	}

	.copy-11 {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	.overlay-2 {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: flex;
		align-items: center;
		justify-content: center;
		background-color: color-mix(in oklab, #000 80%, transparent);
		padding: 1rem;
	}

	:global(.shop-card-4) {
		width: 100%;
		max-width: 24rem;
		overflow: hidden;
		text-align: center;
	}

	.column-3 {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
	}

	.spaced-6 {
		border-radius: var(--radius);
		background-color: color-mix(in oklab, #000 40%, transparent);
		padding-inline: 1.25rem;
		padding-block: 0.75rem;
	}

	.figure-4 {
		font-size: 2.25rem;
		line-height: 1.1111;
		font-weight: 700;
		color: var(--success);
	}

	:global(.shop-figure) {
		font-size: 2.25rem;
		line-height: 1.1111;
		font-weight: 700;
	}

	:global(.shop-copy) {
		font-size: 0.875rem;
		line-height: 1.4286;
		text-transform: capitalize;
	}

	.copy-12 {
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--success);
	}

	.column-4 {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
	}

	.spaced-7 {
		border-radius: var(--radius);
		background-color: color-mix(in oklab, #000 30%, transparent);
		padding-inline: 1rem;
		padding-block: 0.5rem;
	}

	.placeholder-2 {
		margin-top: 0.5rem;
		animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	:global(.shop-card-footer) {
		display: flex;
		justify-content: center;
		gap: 0.75rem;
	}

	:global(:where(.shop-stack > :not(:last-child))) {
		margin-bottom: 2.5rem;
	}

	@media (width >= 48rem) {
		:global(:where(.shop-stack > :not(:last-child))) {
			margin-bottom: 3.5rem;
		}
	}

	.bar-7 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.inline-box-11 {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.5rem;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
	}

	@media (width >= 40rem) {
		.inline-box-11 {
			padding-inline: 1rem;
		}
	}

	.spaced-8 {
		margin-bottom: 1.25rem;
	}

	.title-3 {
		font-size: 1.25rem;
		line-height: 1.4;
		font-weight: 700;
	}

	.note-8 {
		margin-bottom: 1rem;
		color: var(--muted-foreground);
	}

	.grid-box-5 {
		display: grid;
		gap: 1rem;
	}

	@media (width >= 40rem) {
		.grid-box-5 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (width >= 64rem) {
		.grid-box-5 {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}

	:global(.shop-button) {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		border-radius: var(--radius-xl);
		border-style: solid;
		border-width: 1px;
		text-align: left;
		transition-property: all;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	:global(.shop-overlay) {
		pointer-events: none;
		position: absolute;
		inset: 0;
		border-radius: var(--radius-xl);
		opacity: 60%;
		transition-property: opacity;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		:global(.shop-overlay:is(:where(.group):hover *)) {
			opacity: 100%;
		}
	}

	.column-5 {
		position: relative;
		z-index: 10;
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		padding: 1.25rem;
		padding-bottom: 0.75rem;
	}

	.column-6 {
		margin-top: 0.5rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.375rem;
	}

	.title-4 {
		font-size: 1rem;
		line-height: 1.5;
		font-weight: 700;
	}

	.fine-print-6 {
		text-align: center;
		font-size: 0.75rem;
		line-height: 1.25;
		color: var(--muted-foreground);
	}

	.crate {
		position: relative;
		display: grid;
	}

	:global(.crate-info) {
		position: absolute;
		top: 0.5rem;
		right: 0.5rem;
		z-index: 10;
		padding: 0.25rem;
	}

	.center-4 {
		position: relative;
		z-index: 10;
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		border-bottom-right-radius: var(--radius-xl);
		border-bottom-left-radius: var(--radius-xl);
		border-top-style: solid;
		border-top-width: 1px;
		background-color: color-mix(in oklab, var(--input) 30%, transparent);
		padding-block: 0.625rem;
	}

	.figure-5 {
		font-size: 1.125rem;
		line-height: 1.5556;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	:global(.shop-icon) {
		height: 0.875rem;
		width: 0.875rem;
		cursor: help;
		color: var(--muted-foreground);
	}

	:global(.shop-tooltip-content) {
		max-width: 20rem;
		border-style: solid;
		border-width: 1px;
		background-color: var(--popover);
		color: var(--popover-foreground);
		box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
	}

	:global(.shop-tooltip-content-2) {
		background-color: var(--popover);
	}

	:global(.shop-stack-2) {
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	:global(:where(.shop-stack-2 > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	.bar-8 {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
	}

	.note-9 {
		border-top-style: solid;
		border-top-width: 1px;
		padding-top: 0.25rem;
		color: var(--muted-foreground);
	}

	.bar-9 {
		margin-bottom: 1rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding-inline: 1rem;
		padding-block: 0.75rem;
	}

	.spaced-9 {
		margin-block: 1rem;
		border-top-style: solid;
		border-top-width: 1px;
	}

	.title-5 {
		margin-bottom: 0.75rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
	}

	.link-2 {
		text-decoration-line: underline;
		text-underline-offset: 4px;
	}

	.grid-box-6 {
		display: grid;
		gap: 0.5rem;
	}

	@media (width >= 40rem) {
		.grid-box-6 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (width >= 64rem) {
		.grid-box-6 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	:global(.shop-bar) {
		display: flex;
		align-items: center;
		justify-content: space-between;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding-inline: 1rem;
		padding-block: 0.75rem;
		transition-property: opacity;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	:global(.shop-state) {
		cursor: pointer;
	}

	:global(.shop-state-2) {
		font-weight: 700;
		color: #000;
	}

	:global(.shop-state-2:is(.dark *)) {
		color: #000;
	}

	:global(.shop-tone-muted) {
		color: var(--muted-foreground);
	}

	:global(.shop-dimmed) {
		cursor: not-allowed;
		opacity: 50%;
	}

	:global(.shop-dimmed-2) {
		background-color: color-mix(in oklab, var(--muted) 50%, transparent);
	}

	:global(.shop-highlighted) {
		border-color: var(--primary);
	}

	/* Sprite frames: 5 frames, each 256×128 in a 1280×128 strip */
	.chest-sprite {
		width: 256px;
		height: 128px;
		background-size: 1280px 128px;
		background-repeat: no-repeat;
		image-rendering: pixelated;
	}

	/* Card-size sprites (50% scale) */
	.chest-idle-card {
		width: 128px;
		height: 64px;
		background-size: 640px 64px;
	}

	/* Idle: loop through 5 frames */
	.chest-idle,
	.chest-idle-card {
		animation: sprite-idle 0.8s steps(5) infinite;
	}
	@keyframes sprite-idle {
		from {
			background-position: 0 0;
		}
		to {
			background-position: -1280px 0;
		}
	}
	.chest-idle-card {
		animation-name: sprite-idle-card;
	}
	@keyframes sprite-idle-card {
		from {
			background-position: 0 0;
		}
		to {
			background-position: -640px 0;
		}
	}

	/* Open: play once then hold last frame */
	.chest-open {
		animation: sprite-open 1.2s steps(5) forwards;
	}
	@keyframes sprite-open {
		from {
			background-position: 0 0;
		}
		to {
			background-position: -1280px 0;
		}
	}

	.lootbox-stage {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 200px;
		overflow: visible;
	}

	.lootbox-content {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
	}

	@keyframes lootbox-opening-shake {
		0% {
			transform: scale(1) rotate(0deg);
			opacity: 1;
		}
		15% {
			transform: scale(1.1) rotate(-8deg);
			opacity: 1;
		}
		30% {
			transform: scale(1.15) rotate(8deg);
			opacity: 1;
		}
		45% {
			transform: scale(1.2) rotate(-10deg);
			opacity: 1;
		}
		60% {
			transform: scale(1.25) rotate(10deg);
			opacity: 1;
		}
		75% {
			transform: scale(1.2) rotate(-5deg);
			opacity: 0.8;
		}
		90% {
			transform: scale(1.1) rotate(3deg);
			opacity: 0.5;
		}
		100% {
			transform: scale(0) rotate(0deg);
			opacity: 0;
		}
	}
	.lootbox-opening {
		animation:
			sprite-open 1.2s steps(5) forwards,
			lootbox-opening-shake 1.2s ease-in-out forwards;
	}

	.spotlight {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 300px;
		height: 300px;
		margin-left: -150px;
		margin-top: -150px;
		border-radius: 50%;
		background: radial-gradient(
			circle,
			color-mix(in srgb, var(--spotlight-color, #fff) var(--spotlight-opacity, 40%), transparent) 0%,
			transparent 70%
		);
		scale: var(--spotlight-scale, 1);
		transition:
			scale 0.4s ease-out,
			background 0.4s ease-out;
		animation: spotlight-enter 0.6s ease-out forwards;
		pointer-events: none;
		z-index: 0;
	}
	@keyframes spotlight-enter {
		0% {
			scale: 0;
			opacity: 0;
		}
		100% {
			scale: var(--spotlight-scale, 1);
			opacity: 1;
		}
	}

	.cycle-item {
		animation: cycle-pop 0.1s ease-out both;
		z-index: 10;
		position: relative;
	}
	@keyframes cycle-pop {
		0% {
			transform: scale(0.7);
			opacity: 0.3;
		}
		100% {
			transform: scale(1);
			opacity: 1;
		}
	}

	@keyframes reveal-pop {
		0% {
			transform: scale(0) rotate(-12deg);
			opacity: 0;
		}
		55% {
			transform: scale(1.18) rotate(3deg);
			opacity: 1;
		}
		75% {
			transform: scale(0.94) rotate(-1deg);
		}
		100% {
			transform: scale(1) rotate(0deg);
			opacity: 1;
		}
	}
	.reveal-item {
		animation: reveal-pop 0.65s cubic-bezier(0.34, 1.56, 0.64, 1) both;
		z-index: 10;
		position: relative;
	}

	.lootbox-card,
	.gem-card {
		background: var(--card);
		overflow: hidden;
		transition:
			transform 0.15s ease,
			box-shadow 0.15s ease,
			border-color 0.15s ease;
	}
	.lootbox-card:not(:disabled):hover,
	.gem-card:not(:disabled):hover {
		transform: translateY(-3px);
		box-shadow: 0 8px 24px color-mix(in srgb, var(--accent) 25%, transparent);
		border-color: var(--accent);
	}
	.lootbox-card:not(:disabled):active,
	.gem-card:not(:disabled):active {
		transform: translateY(0);
	}

	@keyframes crate-shake-anim {
		0%,
		100% {
			transform: translateX(0) translateY(0);
		}
		10% {
			transform: translateX(-3px) translateY(1px);
		}
		20% {
			transform: translateX(3px) translateY(-1px);
		}
		30% {
			transform: translateX(-2px) translateY(2px);
		}
		40% {
			transform: translateX(2px) translateY(-2px);
		}
		50% {
			transform: translateX(-1px) translateY(1px);
		}
		60% {
			transform: translateX(1px) translateY(-1px);
		}
		70% {
			transform: translateX(-2px) translateY(0);
		}
		80% {
			transform: translateX(2px) translateY(1px);
		}
		90% {
			transform: translateX(-1px) translateY(-1px);
		}
	}
	:global(.crate-shake) {
		animation: crate-shake-anim 0.3s ease-in-out;
	}
</style>
