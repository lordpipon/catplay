<script lang="ts">
	import { currentLocale } from '$lib/i18n';
	import { m } from '$lib/paraglide/messages';
	import { page } from '$app/stores';
	import * as Card from '$lib/components/ui/card';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Alert02Icon, Mail01Icon } from '@hugeicons/core-free-icons';
	import { CONTACT_EMAIL, DISCORD_INVITE } from '$lib/site';

	let reason = $derived($page.url.searchParams.get('reason') || 'none');
	let expiresAt = $derived($page.url.searchParams.get('until'));
	let expiresLabel = $derived.by(() => {
		if (!expiresAt) return null;
		const date = new Date(expiresAt);
		return Number.isNaN(date.getTime()) ? null : date.toLocaleString(currentLocale());
	});
</script>

<div class="page page-narrow">
	<Card.Root class="banned-card">
		<Card.Header class="part-2">
			<div
				class="center-3"
			>
				<HugeiconsIcon icon={Alert02Icon} class="banned-icon-32" />
			</div>
			<Card.Title>{m.account_suspended()}</Card.Title>
		</Card.Header>
		<Card.Content class="banned-card-content">
			<p class="tone-muted">
				{m.reason_provided_by_admins_reason({ reason })}
			</p>
			{#if expiresLabel}
				<p class="note">
					{m.this_suspension_is_temporary_and_ends()} <strong>{expiresLabel}</strong>{m.your_account_will_be_available_again()}
				</p>
			{/if}
			<p class="note">
				{m.if_you_believe_this_is_an()} <a
					href={DISCORD_INVITE}
					class="link">{m.please_contact_support()}</a
				>{m.you_can_also_email_us_at()}
				<a href={`mailto:${CONTACT_EMAIL}`} class="link">{CONTACT_EMAIL}</a>
				{m.if_you_cannot_access_discord()}
			</p>
			<a
				href={`mailto:${CONTACT_EMAIL}?subject=Account%20suspension%20appeal`}
				class="link-2"
			>
				<HugeiconsIcon icon={Mail01Icon} class="icon-16" />
				{m.email_support()}
			</a>
		</Card.Content>
	</Card.Root>
</div>

<style>
	:global(.banned-card) {
		border-color: var(--primary);
	}

	.center-3 {
		margin-inline: auto;
		margin-bottom: 1rem;
		display: flex;
		height: 4rem;
		width: 4rem;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background-color: color-mix(in oklab, var(--primary) 10%, transparent);
	}

	:global(.banned-icon-32) {
		height: 2rem;
		width: 2rem;
		color: var(--primary);
	}

	:global(.banned-card-content) {
		text-align: center;
	}

	:global(:where(.banned-card-content > :not(:last-child))) {
		margin-bottom: 1rem;
	}

	.link-2 {
		margin-inline: auto;
		display: flex;
		width: fit-content;
		align-items: center;
		gap: 0.5rem;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		border-color: var(--input);
		background-color: var(--background);
		padding-inline: 1rem;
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
