<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Label } from '$lib/components/ui/label';
	import { Switch } from '$lib/components/ui/switch';
	import { consent, consentDialogOpen, saveConsent } from '$lib/stores/consent';

	const PARTNER_COUNT = 340;

	let ads = $state(false);

	$effect(() => {
		if ($consentDialogOpen) ads = $consent?.ads ?? false;
	});
</script>

{#if !$consent && !page.url.pathname.startsWith('/legal')}
	<section class="cookie-banner" aria-label={m.cookie_consent()}>
		<div class="copy">
			<h2>{m.we_value_your_privacy()}</h2>
			<p>
				{m.we_and_our_partner_count_partners({ PARTNER_COUNT })} <a href="/legal/privacy#cookies">{m.privacy_policy_2()}</a>
			</p>
		</div>
		<div class="actions">
			<Button variant="outline" onclick={() => saveConsent(false)}>{m.reject_all()}</Button>
			<Button variant="outline" onclick={() => saveConsent(true)}>{m.accept_all()}</Button>
			<Button variant="ghost" onclick={() => consentDialogOpen.set(true)}>{m.choose()}</Button>
		</div>
	</section>
{/if}

<Dialog.Root bind:open={$consentDialogOpen}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>{m.cookie_settings()}</Dialog.Title>
			<Dialog.Description>{m.nothing_optional_loads_until_you_turn()}</Dialog.Description>
		</Dialog.Header>
		<div class="options">
			<div class="option">
				<div>
					<p class="name">{m.necessary()}</p>
					<p class="detail">
						{m.sign_in_login_verification_and_choices()}
					</p>
				</div>
				<span class="detail">{m.always_on()}</span>
			</div>
			<div class="option">
				<div>
					<Label for="consent-ads" class="name">{m.advertising()}</Label>
					<p class="detail">
						{m.google_adsense_only_on_the_ads()}
						<a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">
							{m.how_google_uses_this_data()}
						</a>
					</p>
				</div>
				<Switch id="consent-ads" bind:checked={ads} />
			</div>
		</div>
		<div class="actions">
			<Button variant="outline" onclick={() => saveConsent(false)}>{m.reject_all()}</Button>
			<Button variant="outline" onclick={() => saveConsent(true)}>{m.accept_all()}</Button>
			<Button onclick={() => saveConsent(ads)}>{m.save_choices()}</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>

<style>
	.cookie-banner {
		position: fixed;
		z-index: 40;
		right: 1rem;
		bottom: 1rem;
		width: min(27rem, calc(100vw - 2rem));
		padding: 1.25rem;
		background: var(--card);
		color: var(--card-foreground);
		border: 1px solid var(--border);
		border-radius: 1.375rem;
		box-shadow: 0 12px 32px rgb(60 30 10 / 0.16);
	}

	h2 {
		font-size: 1.125rem;
		margin-bottom: 0.25rem;
	}

	.copy p,
	.detail {
		font-size: 0.875rem;
		line-height: 1.45;
		color: var(--muted-foreground);
	}

	a {
		color: var(--primary);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 1rem;
	}

	.actions :global([data-slot='button']) {
		flex: 1;
	}

	.option {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1.5rem;
		padding-block: 0.875rem;
		border-top: 1px solid var(--border);
	}

	.option :global(.name) {
		font-size: 1rem;
		font-weight: 700;
	}

	.option > .detail {
		white-space: nowrap;
	}

	@media (max-width: 767px) {
		.cookie-banner {
			bottom: calc(4.25rem + env(safe-area-inset-bottom));
		}
	}
</style>
