<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { currentLocale, translateText } from '$lib/i18n';
	import { NAME_COLOR_CATALOG } from '$lib/data/shop-catalog';
	import { onMount } from 'svelte';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import SEO from '$lib/components/self/SEO.svelte';
	import { toast } from 'svelte-sonner';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { CrownIcon, PaintBrush01Icon, GemIcon, CheckmarkCircle01Icon, Ticket01Icon, Coins01Icon, DiscordIcon } from '@hugeicons/core-free-icons';
	import { USER_DATA } from '$lib/stores/user-data';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';

	interface VipStatus { isVip: boolean; gems: number; cost: number; expiresAt: string | null; }
	let status = $state<VipStatus | null>(null);
	let loading = $state(true);
	let buying = $state(false);
	let shouldSignIn = $state(false);

	const PERKS = [
		{ icon: Ticket01Icon, title: m.premium_battlepass(), desc: m.unlock_all_premium_tier_rewards_each() },
		{ icon: CrownIcon, title: m.vip_crown_badge(), desc: m.exclusive_crown_badge_shown_next_to() },
		{ icon: Coins01Icon, title: m.arcade_bonus(), desc: '2% extra on all arcade winnings' },
		{ icon: PaintBrush01Icon, title: m.vip_name_colors(), desc: m.count_colors_that_crates_only_drop({ count: NAME_COLOR_CATALOG.filter((c) => c.vip).length }) },
		{ icon: DiscordIcon, title: m.discord_vip_role(), desc: m.exclusive_vip_role_in_the_catplay() },
	];

	function formatExpiry(isoDate: string): string {
		const d = new Date(isoDate);
		return d.toLocaleDateString(currentLocale(), { month: 'long', day: 'numeric', year: 'numeric' });
	}

	function daysLeft(isoDate: string): number {
		return Math.max(0, Math.ceil((new Date(isoDate).getTime() - Date.now()) / 86400000));
	}

	onMount(async () => {
		try {
			const res = await fetch('/api/vip');
			if (res.ok) status = await res.json();
		} finally { loading = false; }
	});

	async function purchaseVip() {
		if (!status || buying) return;
		if (!$USER_DATA) { shouldSignIn = true; return; }
		buying = true;
		try {
			const res = await fetch('/api/vip', { method: 'POST' });
			const data = await res.json();
			if (!res.ok) { toast.error(translateText(data.error || m.failed_to_purchase_vip())); return; }
			status = { ...status, isVip: true, gems: data.newGems, expiresAt: data.expiresAt };
			toast.success(translateText(status.expiresAt ? m.vip_active_until_expiresat({ expiresAt: formatExpiry(status.expiresAt) }) : m.vip_activated()));
		} finally { buying = false; }
	}
</script>

<SEO title={m.vip()} description="Unlock premium features with VIP status." />

<SignInConfirmDialog bind:open={shouldSignIn} />

<div class="vip-stack">
	<div class="inline-box-2">
		<div>
			<h1>{m.vip_status()}</h1>
			<p class="note">{m.n_1_month_of_premium_perks_for()}</p>
		</div>
	</div>

	{#if loading}
		<Card.Root><Card.Content class="vip-card-content"><div class="placeholder-2"></div></Card.Content></Card.Root>
	{:else}
		{#if status?.isVip && status.expiresAt}
			<Card.Root>
				<Card.Content>
					<div class="inline-box-8">
					<HugeiconsIcon icon={CrownIcon} class="vip-icon-36" />
						<div class="part">
							<p class="figure">{m.vip_active_2()}</p>
							<p class="note">{m.expires_expiresat_expiresat2_days_left({ expiresAt: formatExpiry(status.expiresAt), expiresAt2: daysLeft(status.expiresAt) })}</p>
						</div>
					</div>
					<div class="spaced-5">
						<p class="note-2">{m.extend_your_vip_for_another_30()}</p>
						<Button
							class="vip-button"
							onclick={purchaseVip}
							disabled={buying || (status?.gems ?? 0) < (status?.cost ?? 2000)}
						>
							<HugeiconsIcon icon={GemIcon} class="icon-2" />
							{buying ? m.processing() : (status?.gems ?? 0) < 2000 ? m.need_gems_more_gems({ gems: (2000 - (status?.gems ?? 0)).toLocaleString() }) : m.extend_for_2_000_gems_have({ gems: status.gems.toLocaleString() })}
						</Button>
					</div>
				</Card.Content>
			</Card.Root>
		{:else}
			<Card.Root>
				<Card.Content class="card-content-2">
					<div class="bar">
						<div>
							<h2 class="figure-3">{m.become_vip()}</h2>
							<p class="note">{m.n_30_day_subscription_renewable_anytime()}</p>
						</div>
						<div class="part-4">
							<div class="inline-box-9">
								<HugeiconsIcon icon={GemIcon} class="avatar-2" />
								2,000
							</div>
							<p class="fine-print">{m.per_month()}</p>
						</div>
					</div>
					<div class="bar-7">
						<span>{m.your_gems()}</span>
						<span class="copy-2">{status?.gems.toLocaleString() ?? 0}</span>
					</div>
					<Button
						class="vip-button-2"
						onclick={purchaseVip}
						disabled={!$USER_DATA ? false : buying || (status?.gems ?? 0) < 1000}
					>
						{buying ? m.processing() : !$USER_DATA ? m.sign_in_to_buy_vip() : (status?.gems ?? 0) < 2000 ? m.need_gems_more_gems({ gems: (2000 - (status?.gems ?? 0)).toLocaleString() }) : m.activate_vip_for_2_000_gems()}
					</Button>
					{#if $USER_DATA && (status?.gems ?? 0) < 1000}
						<p class="fine-print-4">
							{m.get_gems_in_the()} <a href="/shop" class="link-2">{m.shop()}</a> {m.or_through_events_promo_codes()}
						</p>
					{/if}
				</Card.Content>
			</Card.Root>
		{/if}

		<div>
			<h3 class="title-3 ">{m.vip_perks()}</h3>
			<div class="grid-box-5">
				{#each PERKS as perk}
					<Card.Root>
						<Card.Content class="vip-card-content-2">
							<HugeiconsIcon icon={perk.icon} class="vip-icon-20" />
							<div class="part">
								<p class="user-name">{perk.title}</p>
								<p class="fine-print-6">{perk.desc}</p>
							</div>
							{#if status?.isVip}
								<HugeiconsIcon icon={CheckmarkCircle01Icon} class="vip-icon" />
							{/if}
						</Card.Content>
					</Card.Root>
				{/each}
			</div>
		</div>
	{/if}
</div>

<style>
	:global(.vip-stack) {
		margin-inline: auto;
		max-width: 36rem;
		padding: 1rem;
	}

	:global(:where(.vip-stack > :not(:last-child))) {
		margin-bottom: 1.5rem;
	}

	:global(.vip-card-content) {
		padding: 2rem;
	}

	.placeholder-2 {
		margin-inline: auto;
		height: 2rem;
		width: 50%;
		animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		border-radius: 0.25rem;
		background-color: var(--muted);
	}

	:global(.vip-icon-36) {
		height: 2.25rem;
		width: 2.25rem;
		color: var(--warning);
	}

	.spaced-5 {
		margin-top: 1rem;
		border-top-style: solid;
		border-top-width: 1px;
		border-color: var(--border);
		padding-top: 1rem;
	}

	:global(.vip-button) {
		height: auto;
		min-height: 2.25rem;
		width: 100%;
		padding-block: 0.375rem;
		white-space: normal;
		font-weight: 700;
	}

	.inline-box-9 {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 1.5rem;
		line-height: 1.3333;
		font-weight: 700;
	}

	.bar-7 {
		display: flex;
		justify-content: space-between;
		border-block-style: solid;
		border-block-width: 1px;
		padding-block: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(.vip-button-2) {
		height: auto;
		min-height: 3rem;
		padding-block: 0.5rem;
		white-space: normal;
		width: 100%;
		font-size: 1rem;
		line-height: 1.5;
		font-weight: 700;
	}

	.link-2 {
		text-decoration-line: underline;
		text-underline-offset: 4px;
	}

	.title-3 {
		margin-bottom: 0.75rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 700;
		color: var(--muted-foreground);
	}

	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 0.75rem;
	}

	@media (width >= 40rem) {
		.grid-box-5 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	:global(.vip-card-content-2) {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
	}

	:global(.vip-icon-20) {
		margin-top: 0.125rem;
		width: 1.25rem;
		height: 1.25rem;
		flex-shrink: 0;
	}

	.fine-print-6 {
		margin-top: 0.125rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	:global(.vip-icon) {
		margin-top: 0.125rem;
		height: 1rem;
		width: 1rem;
		flex-shrink: 0;
		color: var(--success);
	}
</style>
