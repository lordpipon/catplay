<script lang="ts">
	import { Separator } from '$lib/components/ui/separator';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Alert02Icon } from '@hugeicons/core-free-icons';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import * as Alert from '$lib/components/ui/alert';
	import { goto } from '$app/navigation';
	import { consentDialogOpen } from '$lib/stores/consent';
	import SEO from '$lib/components/self/SEO.svelte';
	import { CONTACT_EMAIL } from '$lib/site';

	const LAST_UPDATED = 'December 23, 2026';
</script>

<SEO
	title="Privacy Policy - Catplay"
	description="Privacy Policy for Catplay cryptocurrency simulation game. Learn about data collection, account deletion process, virtual currency privacy, and your rights."
	keywords="privacy policy, data protection, account deletion, virtual currency privacy, simulation game privacy"
/>

<div class="page page-narrow">
	<Card.Root>
		<div class="inline-box-9">
			<div>
				<h1>Privacy Policy</h1>
				<p class="tone-muted">
					Last updated: {LAST_UPDATED}
				</p>
			</div>
		</div>

		<Alert.Root class="card-2">
			<HugeiconsIcon icon={Alert02Icon} class="icon-16" />
			<Alert.Title>Important Notice About Account Deletion</Alert.Title>
			<Alert.Description>
				When you delete your account, all personal information is permanently removed, but some
				anonymized data may be retained for platform integrity. This is explained in detail below.
			</Alert.Description>
		</Alert.Root>

		<Separator class="legal-privacy-separator" />

		<div class="stack">
			<Card.Content>
				<h2 class="title-3">1. Our Privacy Commitment</h2>
				<p class="card-3">
					We are committed to protecting your privacy while providing a secure and functional crypto
					trading simulation platform. This policy explains exactly what data we collect, how we use
					it, and what happens when you delete your account.
				</p>
				<p>
					<strong>Platform Note:</strong> Catplay is a simulated trading environment using virtual currency
					("*BUSS" or "$") with no real monetary value.
				</p>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">2. Information We Collect</h2>
				<div class="card-content-2">
					<div>
						<h3 class="title-4">2.1 Account Information</h3>
						<ul class="legal-privacy-list">
							<li>Email address</li>
							<li>Username</li>
							<li>Profile information (name, bio, profile picture)</li>
							<li>Account preferences and settings</li>
							<li>Authentication tokens and session data</li>
						<li>
							IP address and browser type of each session, plus the IP address and a device identifier
							from sign-up, used to protect accounts and detect duplicate ones
						</li>
						<li>Country, gender and time zone, if you choose to add them</li>
						<li>Messages, friends, follows and groups</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">2.2 Trading and Financial Data (Simulated)</h3>
						<ul class="legal-privacy-list">
							<li>Transaction history (buy/sell orders, amounts, prices, timestamps)</li>
							<li>Portfolio holdings and balances</li>
							<li>Trading patterns and preferences</li>
							<li>Prediction market bets and outcomes</li>
							<li>Reward claims and promotional code usage</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">2.3 Payment Information (via Polar.sh)</h3>
						<p class="input">
							When you purchase Gems, payments are processed by our third-party payment provider, <a
								href="https://polar.sh"
								target="_blank"
								rel="noopener noreferrer"
								class="link">Polar.sh</a
							>. We do not directly collect or store your payment card details. Polar.sh may
							collect:
						</p>
						<ul class="legal-privacy-list">
							<li>Payment card or payment method details (handled entirely by Polar.sh)</li>
							<li>Billing name and email address</li>
							<li>Transaction amounts and purchase history</li>
						</ul>
						<p class="note-5">
							We receive only your email address, transaction confirmation, and product identifiers
							from Polar.sh to fulfill your Gem purchases. For details on how Polar.sh handles your
							payment data, please review <a
								href="https://polar.sh/legal/privacy"
								target="_blank"
								rel="noopener noreferrer"
								class="link">Polar.sh's Privacy Policy</a
							>.
						</p>
					</div>

					<div>
						<h3 class="title-4">2.4 Platform Activity</h3>
						<ul class="legal-privacy-list">
							<li>Comments and posts on coin pages</li>
							<li>Likes and interactions with content</li>
							<li>Login activity and streaks</li>
							<!-- IP addresses and browser information already covered in 2.1 -->
						</ul>
					</div>
				</div>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">3. How We Use Your Data</h2>
				<p class="card-3">We use your data for:</p>
				<ul class="legal-privacy-list">
					<li>Providing trading platform functionality</li>
					<li>Maintaining accurate portfolio and transaction records</li>
					<li>Calculating market prices and liquidity</li>
					<li>Fraud prevention and security monitoring</li>
					<li>Showing ads on the ads page, only if you allow it</li>
					<li>Resolving disputes and maintaining system integrity</li>
					<li>
						Operating and resolving prediction markets, which may involve automated decision-making
						as detailed below.
					</li>
				</ul>

				<h3 class="title-5">
					3.1 Automated Decision-Making (Prediction Markets)
				</h3>
				<p class="input">
					Our prediction markets are entirely AI-automated systems that determine outcomes of
					prediction questions without human intervention. The AI processes publicly available
					information and platform data to settle expired prediction questions automatically.
				</p>
				<p class="input">
					<strong>No Guarantee of Accuracy:</strong> AI decisions are not guaranteed to be correct or
					accurate. The automated system may make errors in interpreting data or determining outcomes.
				</p>
				<p class="input">
					<strong>Significance and Envisaged Consequences:</strong> These automated decisions directly
					determine whether your prediction bets are won or lost and the corresponding virtual payouts.
					All outcomes are final once processed.
				</p>
				<p>
					<strong>Limitation of Liability:</strong> We are not responsible for any losses, incorrect outcomes,
					or disputes arising from automated AI decisions in prediction markets. By participating, you
					acknowledge and accept the risks of AI-automated resolution systems.
				</p>
			</Card.Content>

			<Card.Content>
				<h2 class="title-6">
					4. Account Deletion and Data Retention
				</h2>

				<Alert.Root class="card-3">
					<HugeiconsIcon icon={Alert02Icon} class="icon-16" />
					<Alert.Title>14-Day Deletion Process</Alert.Title>
					<Alert.Description>
						Account deletion is scheduled 14 days after your request. During this period, your
						account is suspended but you can contact support to cancel the deletion.
					</Alert.Description>
				</Alert.Root>

				<div class="card-content-2">
					<div>
						<h3 class="title-4" style="color: oklch(var(--success))">
							4.1 What Gets Permanently Deleted
						</h3>
						<ul class="legal-privacy-list">
							<li>Your personal information (name, email, username, bio, profile picture)</li>
							<li>
								Authentication sessions (including IP address and user agent history) and login
								tokens
							</li>
							<li>OAuth account connections</li>
							<li>Account preferences and settings</li>
							<li>Portfolio holdings and balances (*BUSS ("$") and simulated coins)</li>
							<li>Records of your likes on comments</li>
							<li>Promo code redemption records linked to your account</li>
							<li>Your user account record itself</li>
						</ul>
					</div>

					<div
						class="box"
						style="border-color: oklch(0.828 0.189 84.429); background-color: oklch(0.828 0.189 84.429 / 0.1);"
					>
						<h3 class="title-4" style="color: var(--warning-text)">
							4.2 What May Remain (Fully Anonymized)
						</h3>
						<p class="spaced" style="color: var(--warning-text)">
							<strong
								>The following data may remain but is completely disconnected from your identity
								(your User ID is removed):</strong
							>
						</p>
						<ul class="legal-privacy-list" style="color: var(--warning-text)">
							<li>
								<strong>Transaction records:</strong> Trading history (buys/sells, amounts, prices, timestamps)
								with your User ID removed.
							</li>
							<li>
								<strong>Comment content:</strong> Your comments will have their User ID removed, the content
								replaced with "[deleted]", and marked as deleted. Timestamps and like counts (aggregated
								on the comment itself) are preserved.
							</li>
							<li>
								<strong>Prediction bets:</strong> Records of bets placed, with your User ID removed.
							</li>
							<li>
								<strong>Created coins:</strong> Simulated coins you created will remain, but your User
								ID as creator will be removed.
							</li>
							<li>
								<strong>Created prediction questions:</strong> Prediction questions you created will remain,
								but your User ID as creator will be removed.
							</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">4.3 Why Some Data Remains Anonymized</h3>
						<p class="spaced">Anonymized data serves these legitimate purposes:</p>
						<ul class="legal-privacy-list">
							<li>
								<strong>Market Integrity:</strong> Historical transaction data is needed to maintain accurate
								price charts and trading history
							</li>
							<li>
								<strong>Platform Function:</strong> Coins and prediction markets must remain functional
								even after creators delete their accounts
							</li>
							<li>
								<strong>Community Content:</strong> Comments remain available to preserve discussion threads,
								but with anonymous authorship
							</li>
							<li>
								<strong>System Balance:</strong> Transaction records ensure the platform's virtual economy
								remains mathematically consistent
							</li>
						</ul>
						<p class="note-8">
							<strong>Important:</strong> This anonymized data cannot be linked back to you in any way
							as all personal identifiers are permanently removed.
						</p>
					</div>

					<div>
						<h3 class="title-4">4.4 Deletion Timeline</h3>
						<ul class="legal-privacy-list">
							<li><strong>Immediate:</strong> Account suspended and login disabled</li>
							<li>
								<strong>14 days later:</strong> Complete deletion process executed automatically
							</li>
							<li>
								<strong>Cancellation:</strong> Contact support within 14 days to cancel deletion
							</li>
						</ul>
					</div>
				</div>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">5. Data Security</h2>
				<p class="card-3">We implement industry-standard security measures including:</p>
				<ul class="legal-privacy-list">
					<li>Encryption of sensitive data in transit and at rest</li>
					<li>Regular security audits and monitoring</li>
					<li>Access controls and authentication requirements</li>
					<li>Secure database configurations and backups</li>
				</ul>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">6. Your Data Protection Rights</h2>
				<p class="card-3">
					Depending on your location, you may have certain rights regarding your personal data,
					including:
				</p>
				<ul class="legal-privacy-list">
					<li><strong>Access:</strong> The right to access the personal data we hold about you.</li>
					<li>
						<strong>Rectification:</strong> The right to correct inaccurate or incomplete data.
					</li>
					<li>
						<strong>Erasure (Deletion):</strong> The right to request deletion of your personal data (subject
						to our retention policy and legal obligations, as described in Section 4).
					</li>
					<li>
						<strong>Portability:</strong> The right to export your data in a structured, commonly used,
						and machine-readable format.
					</li>
					<li>
						<strong>Restrict Processing:</strong> The right to request restriction of processing your
						personal data under certain conditions.
					</li>
					<li>
						<strong>Object to Processing:</strong> The right to object to processing of your personal
						data under certain conditions, including for direct marketing purposes (which we do not currently
						engage in).
					</li>
					<li>
						<strong>Rights related to automated decision-making:</strong> The right not to be subject
						to a decision based solely on automated processing, including profiling, which produces legal
						effects concerning you or similarly significantly affects you, except under certain conditions.
						As described in Section 3.1, we use automated decision-making for prediction market resolution,
						and we provide information and recourse options.
					</li>
				</ul>
				<p class="copy-11">
					To exercise these rights, please contact us at <a
						href="mailto:{CONTACT_EMAIL}"
						class="link">{CONTACT_EMAIL}</a
					>.
				</p>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">7. Legal Basis</h2>
				<ul class="legal-privacy-list">
					<li>
						<strong>Contract:</strong> your account, trades, messages, purchases and other features you use.
					</li>
					<li>
						<strong>Legitimate interests:</strong> keeping accounts secure and detecting fraud, bots and duplicate
						accounts. You can object by contacting us.
					</li>
					<li>
						<strong>Consent:</strong> advertising cookies, push notifications and optional profile details.
						You can withdraw consent at any time without losing your account.
					</li>
				</ul>
				<p class="copy-11">
					We keep account data until you delete your account, then for the 14 days described in Section 4.
				</p>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">8. Data Sharing</h2>
				<p class="card-3">We do not sell your personal data. We share it with:</p>
				<ul class="legal-privacy-list">
					<li><strong>Resend:</strong> your email address, to send sign-in codes and account emails.</li>
					<li><strong>Google Sign-In:</strong> only if you choose to sign in with Google.</li>
					<li>
						<strong>OpenRouter:</strong> the text of prediction questions, to check and resolve them with AI.
					</li>
					<li>
						<strong>Google AdSense:</strong> your IP address and advertising cookies, only on the ads page and
						only if you allow them.
					</li>
					<li>Authorities, when the law requires it.</li>
					<li>
						<strong>Polar.sh (Payment Processor):</strong> When you purchase Gems, we share your
						user ID and email address with Polar.sh to process the transaction. Polar.sh acts as an
						independent data controller for payment data. See
						<a
							href="https://polar.sh/legal/privacy"
							target="_blank"
							rel="noopener noreferrer"
							class="link">Polar.sh's Privacy Policy</a
						> for details.
					</li>
				</ul>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">9. International Data Transfers</h2>
				<p class="card-3">
					Your data may be processed outside the EU. We ensure adequate protection through standard
					contractual clauses and appropriate safeguards as required by GDPR.
				</p>
			</Card.Content>
			<Card.Content>
				<h2 id="cookies" class="title-7">10. Cookies and Local Storage</h2>
				<ul class="legal-privacy-list">
					<li>
						<strong>Necessary, always on:</strong> <code>better-auth</code> cookies keep you signed in, and
						<code>catplay_login_verified</code> remembers a verified login for 30 days.
					</li>
					<li>
						<strong>Your settings, always on:</strong> theme, language, sound, menu state, chart interval, recent
						searches and your cookie choice. These stay in your browser for up to a year or until you clear them.
					</li>
					<li>
						<strong>Advertising, off until you allow it:</strong> Google AdSense cookies on the ads page. See
						<a
							href="https://policies.google.com/technologies/partner-sites"
							target="_blank"
							rel="noopener noreferrer"
							class="link">how Google uses this data</a
						>.
					</li>
				</ul>
				<p class="copy-12">We ask again after six months. You can change your choice whenever you like.</p>
				<Button variant="outline" onclick={() => consentDialogOpen.set(true)}>Cookie settings</Button>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">11. Contact and Complaints</h2>
				<p class="card-3">For privacy-related questions or to exercise your rights:</p>
				<ul class="legal-privacy-list">
					<li>
						Email: <a href="mailto:{CONTACT_EMAIL}" class="link"
							>{CONTACT_EMAIL}</a
						>
					</li>
					<li>To cancel account deletion: Contact us immediately at the above email</li>
					<li>You have the right to lodge a complaint with your local data protection authority</li>
				</ul>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">12. Policy Updates</h2>
				<p>
					We will notify you of material changes to this policy via email and platform
					notifications.
				</p>
			</Card.Content>

			<div class="spaced-5" style="background-color: oklch(var(--primary) / 0.1);">
				<p class="input"><strong>Last Updated:</strong> {LAST_UPDATED}</p>
				<p class="input">
					<strong>Contact:</strong>
					<a href="mailto:{CONTACT_EMAIL}" class="link">{CONTACT_EMAIL}</a>
				</p>
				<p><strong>Platform:</strong> Catplay - virtual cryptocurrency trading simulation</p>
			</div>
		</div>

		<Separator class="legal-privacy-separator-2" />

		<div class="inline-box-10">
			<Button variant="outline" size="lg" onclick={() => goto('/legal/terms')}>
				Terms of Service →
			</Button>
			<Button variant="outline" size="lg" onclick={() => goto('/settings')}>Export My Data</Button>
		</div>
	</Card.Root>
</div>

<style>
	.inline-box-9 {
		margin-bottom: 2rem;
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	:global(.legal-privacy-separator) {
		margin-block: 1.5rem;
	}

	.title-3 {
		margin-bottom: 1rem;
		font-size: 1.5rem;
		line-height: 1.3333;
		font-weight: 700;
	}

	.title-4 {
		margin-bottom: 0.5rem;
		font-size: 1.125rem;
		line-height: 1.5556;
		font-weight: 500;
	}

	:global(.legal-privacy-list) {
		margin-left: 1.5rem;
		list-style-type: disc;
	}

	:global(:where(.legal-privacy-list > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	.title-5 {
		margin-top: 1rem;
		margin-bottom: 0.5rem;
		font-size: 1.125rem;
		line-height: 1.5556;
		font-weight: 500;
	}

	.title-6 {
		margin-bottom: 1rem;
		font-size: 1.5rem;
		line-height: 1.3333;
		font-weight: 700;
		color: var(--destructive);
	}

	.box {
		border-radius: var(--radius);
		border-style: solid;
		border-width: 2px;
		padding: 1rem;
	}

	.note-8 {
		margin-top: 0.75rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.copy-11 {
		margin-top: 0.75rem;
	}

	.title-7 {
		margin-bottom: 1rem;
		scroll-margin-top: 5rem;
		font-size: 1.5rem;
		line-height: 1.3333;
		font-weight: 700;
	}

	.copy-12 {
		margin-top: 1rem;
		margin-bottom: 1rem;
	}

	.spaced-5 {
		border-radius: var(--radius);
		padding: 1rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(.legal-privacy-separator-2) {
		margin-block: 2rem;
	}

	.inline-box-10 {
		display: flex;
		justify-content: center;
		gap: 1rem;
	}
</style>
