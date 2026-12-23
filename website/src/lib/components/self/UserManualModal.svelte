<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		ArrowLeft01Icon,
		ArrowRight01Icon,
		BookOpen01Icon,
		Coins01Icon,
		TradeUpIcon,
		TradeDownIcon,
		DiceFaces01Icon,
		Target01Icon,
		BarChartIcon,
		Award01Icon
	} from '@hugeicons/core-free-icons';

	let { open = $bindable(false) } = $props<{
		open?: boolean;
	}>();

	interface Tip {
		id: number;
		title: string;
		description: string;
		image?: string;
		icon: any;
	}

	const tips: Tip[] = [
		{
			id: 1,
			title: m.welcome_to_catplay(),
			description:
				m.catplay_is_a_cryptocurrency_trading_simulator(),
			icon: BookOpen01Icon,
			image: '/tips/cover.avif'
		},
		{
			id: 2,
			title: m.creating_your_first_coin(),
			description:
				m.click_create_coin_in_the_sidebar(),
			icon: Coins01Icon,
			image: '/tips/coin.avif'
		},
		{
			id: 3,
			title: m.understanding_liquidity_pools(),
			description:
				m.each_coin_has_a_liquidity_pool(),
			icon: BarChartIcon,
			image: '/tips/liquidity-pools.avif'
		},
		{
			id: 4,
			title: m.amm_automated_market_maker(),
			description:
				m.catplay_uses_an_amm_system_where(),
			icon: BarChartIcon,
			image: '/tips/amm.avif'
		},
		{
			id: 5,
			title: m.buying_coins(),
			description:
				m.navigate_to_any_coin_page_and(),
			icon: TradeUpIcon,
			image: '/tips/buying.avif'
		},
		{
			id: 6,
			title: m.selling_coins(),
			description:
				m.on_a_coin_page_click_sell(),
			icon: TradeDownIcon,
			image: '/tips/selling.avif'
		},
		{
			id: 7,
			title: m.what_is_a_rug_pull(),
			description:
				m.a_rug_pull_happens_when_large(),
			icon: Target01Icon,
			image: '/tips/rugpull.avif'
		},
		{
			id: 8,
			title: m.portfolio_management(),
			description:
				m.check_your_portfolio_page_to_see(),
			icon: BarChartIcon,
			image: '/tips/portfolio.avif'
		},
		{
			id: 9,
			title: m.market_overview(),
			description:
				m.the_market_page_shows_all_available(),
			icon: Award01Icon,
			image: '/tips/market.avif'
		},
		{
			id: 10,
			title: m.hopium_prediction_markets(),
			description:
				m.hopium_lets_you_predict_on_yes(),
			icon: Target01Icon,
			image: '/tips/hopium.avif'
		},
		{
			id: 11,
			title: m.arcade_games(),
			description:
				m.visit_the_arcade_section_for_high(),
			icon: DiceFaces01Icon,
			image: '/tips/arcade.avif'
		},
		{
			id: 12,
			title: m.live_trades_feed(),
			description:
				m.watch_the_live_trades_page_to(),
			icon: BarChartIcon,
			image: '/tips/live.avif'
		},
		{
			id: 13,
			title: m.treemap_visualization(),
			description:
				m.the_treemap_page_shows_a_visual(),
			icon: BarChartIcon,
			image: '/tips/treemap.avif'
		},
		{
			id: 14,
			title: m.leaderboards(),
			description:
				m.compete_with_other_users_on_the(),
			icon: Award01Icon,
			image: '/tips/leaderboard.avif'
		},
		{
			id: 15,
			title: m.daily_rewards(),
			description:
				m.log_in_daily_to_claim_free(),
			icon: Coins01Icon,
			image: '/tips/daily.avif'
		},
		{
			id: 16,
			title: m.concluding(),
			description:
				m.start_small_diversify_your_holdings_and(),
			icon: TradeUpIcon,
			image: '/tips/ender.avif'
		}
	];

	let currentPage = $state(0);
	let currentTip = $derived(tips[currentPage]);

	function nextTip() {
		if (currentPage < tips.length - 1) {
			currentPage++;
		}
	}

	function previousTip() {
		if (currentPage > 0) {
			currentPage--;
		}
	}

	function goToPage(page: number) {
		currentPage = page;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="user-manual-modal-dialog-content">
		<div class="user-manual-modal-stack">
			<div class="card-content-2">
				<div class="inline-box-2">
					<div class="spaced-5">
						<HugeiconsIcon icon={currentTip.icon} class="user-manual-modal-icon-32" />
					</div>
					<h3 class="title-3">{currentTip.title}</h3>
				</div>

				<p class="note-8">
					{currentTip.description}
				</p>

				{#if currentTip.image}
					<div class="part-9">
						<img src={currentTip.image} alt={currentTip.title} class="image" />
					</div>
				{/if}
			</div>

			<div class="center-3">
				{#each tips as tip, index}
					<button
						aria-label={m.go_to_page_index({ index: index + 1 })}
						onclick={() => goToPage(index)}
						class="button-3 {index === currentPage
							? 'fill-primary-box'
							: 'highlighted'}"
						aria-current={index === currentPage ? 'page' : undefined}
					></button>
				{/each}
			</div>
		</div>

		<div class="bar-7">
			<Button
				variant="outline"
				onclick={previousTip}
				disabled={currentPage === 0}
				class="inline-box"
			>
				<HugeiconsIcon icon={ArrowLeft01Icon} class="" />
				{m.previous()}
			</Button>

			<div class="inline-box">
				<span class="note">
					{m.tip_currentpage_of_count({ currentPage: currentPage + 1, count: tips.length })}
				</span>
			</div>

			<Button
				variant="outline"
				onclick={nextTip}
				disabled={currentPage === tips.length - 1}
				class="inline-box"
			>
				{m.next()}
				<HugeiconsIcon icon={ArrowRight01Icon} class="" />
			</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>

<style>
	:global(.user-manual-modal-dialog-content) {
		display: flex;
		max-height: 90vh;
		width: 100%;
		max-width: calc(100% - 2rem);
		flex-direction: column;
	}

	@media (width >= 40rem) {
		:global(.user-manual-modal-dialog-content) {
			max-width: 42rem;
		}
	}

	:global(.user-manual-modal-stack) {
		min-height: 0;
		flex: 1;
		overflow-y: auto;
	}

	:global(:where(.user-manual-modal-stack > :not(:last-child))) {
		margin-bottom: 1.5rem;
	}

	.spaced-5 {
		border-radius: var(--radius);
		background-color: var(--muted);
		padding: 0.75rem;
	}

	:global(.user-manual-modal-icon-32) {
		height: 2rem;
		width: 2rem;
	}

	.title-3 {
		font-size: 1.25rem;
		line-height: 1.4;
		font-weight: 700;
	}

	.note-8 {
		line-height: 1.625;
		color: var(--muted-foreground);
	}

	.part-9 {
		overflow: hidden;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
	}

	.image {
		height: auto;
		width: 100%;
	}

	.center-3 {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
	}

	.button-3 {
		height: 0.5rem;
		width: 0.5rem;
		border-radius: 9999px;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	.bar-7 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		border-top-style: solid;
		border-top-width: 1px;
		padding-top: 1rem;
	}

	.fill-primary-box {
		background-color: var(--primary);
	}

	.highlighted {
		background-color: color-mix(in oklab, var(--muted-foreground) 30%, transparent);
	}

	@media (hover: hover) {
		.highlighted:hover {
			background-color: color-mix(in oklab, var(--muted-foreground) 50%, transparent);
		}
	}
</style>
