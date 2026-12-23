<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { GithubIcon, DiscordIcon, Mail01Icon } from '@hugeicons/core-free-icons';
	import UserManualModal from '$lib/components/self/UserManualModal.svelte';
	import { CONTACT_EMAIL, DISCORD_INVITE } from '$lib/site';

	let showUserManual = $state(false);
	function handleManual() {
		showUserManual = !showUserManual;
	}
</script>

<UserManualModal bind:open={showUserManual} />

<svelte:head>
	<title>About - Catplay</title>
	<meta
		name="description"
		content="Learn about Catplay - a realistic cryptocurrency trading simulation focusing on DeFi risks and mechanics."
	/>
</svelte:head>

<div class="page about-stack">
	<header class="header-2">
		<h1>Catplay</h1>
		<p class="note-8">
			{m.practice_crypto_trading_without_losing_real()}
		</p>
		<Button onclick={handleManual}>{m.user_manual_2()}</Button>
	</header>

	<div class="grid-box-5">
		<Card>
			<CardHeader>
				<CardTitle>{m.about_catplay()}</CardTitle>
			</CardHeader>
			<CardContent>
				<div class="stack-3">
					<p class="note">
						{m.catplay_is_a_realistic_cryptocurrency_trading()}
					</p>
					<p class="note">
						{m.practice_trading_strategies_create_your_own()}
					</p>
					<p class="note">
						{m.join_the_community_of_degenerates_where()}
					</p>
				</div>
			</CardContent>
		</Card>

		<Card>
			<CardHeader>
				<CardTitle>{m.features()}</CardTitle>
			</CardHeader>
			<CardContent>
				<ul class="about-list">
					<li>{m.create_buy_and_sell_coins()}</li>
					<li>{m.bet_on_yes_or_no_questions()}</li>
					<li>{m.play_arcade_games()}</li>
					<li>{m.see_the_whole_market_as_a()}</li>
					<li>{m.compete_on_the_leaderboards()}</li>
				</ul>
			</CardContent>
		</Card>

		<Card>
			<CardHeader>
				<CardTitle>{m.credits()}</CardTitle>
			</CardHeader>
			<CardContent>
				<div class="card-content-2">
					<p class="note">{m.original_rugplay_created_by()} <strong>Facedev</strong></p>
					<p class="note">{m.xprismplay_maintained_by()} <strong>Xprism</strong></p>
					<p class="note">{m.catplay_maintained_by()} <strong>lordpipon</strong></p>
					<div class="inline-box-7">
						<Button
							variant="outline"
							size="sm"
							href="https://github.com/outpoot/rugplay"
							target="_blank"
							rel="noopener"
						>
							<HugeiconsIcon icon={GithubIcon} class="" />
							Rugplay
						</Button>
						<Button
							variant="outline"
							size="sm"
							href="https://github.com/xprismplay/xprismplay"
							target="_blank"
							rel="noopener"
						>
							<HugeiconsIcon icon={GithubIcon} class="" />
							XprismPlay
						</Button>
						<Button
							variant="outline"
							size="sm"
							href="https://github.com/lordpipon/catplay"
							target="_blank"
							rel="noopener"
						>
							<HugeiconsIcon icon={GithubIcon} class="" />
							Catplay
						</Button>
						<Button
							variant="outline"
							size="sm"
							href={DISCORD_INVITE}
							target="_blank"
							rel="noopener"
						>
							<HugeiconsIcon icon={DiscordIcon} class="" />
							Discord
						</Button>
					</div>
					<p class="note">
						{m.achievement_icons_by()} <a
							href="https://twitter.com/gvesster"
							target="_blank"
							rel="noopener"
							class="link">gvstr</a
						>
					</p>
					<p class="note">
						{m.chest_animations_by()} <a
							href="https://admurin.itch.io/"
							target="_blank"
							rel="noopener"
							class="link">admurin</a
						>
					</p>
				</div>
			</CardContent>
		</Card>

		<Card>
			<CardHeader>
				<CardTitle>{m.contact()}</CardTitle>
			</CardHeader>
			<CardContent>
				<p class="note">
					{m.questions_bug_reports_ban_appeals_or()}
				</p>
				<a
					href={`mailto:${CONTACT_EMAIL}`}
					class="link-2"
				>
					<HugeiconsIcon icon={Mail01Icon} class="icon-16" />
					{CONTACT_EMAIL}
				</a>
			</CardContent>
		</Card>
	</div>
</div>

<style>
	:global(:where(.about-stack > :not(:last-child))) {
		margin-bottom: 2rem;
	}

	.header-2 {
		max-width: 42rem;
	}

	.note-8 {
		margin-top: 0.5rem;
		margin-bottom: 1rem;
		font-size: 1.125rem;
		line-height: 1.5556;
		color: var(--muted-foreground);
	}

	.grid-box-5 {
		display: grid;
		gap: 1.5rem;
	}

	@media (width >= 48rem) {
		.grid-box-5 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (width >= 64rem) {
		.grid-box-5 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	:global(.about-list) {
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(:where(.about-list > :not(:last-child))) {
		margin-bottom: 0.375rem;
	}

	.link-2 {
		margin-top: 1rem;
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		border-color: var(--input);
		background-color: var(--background);
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.link-2:hover {
			background-color: var(--accent);
		}
	}
</style>
