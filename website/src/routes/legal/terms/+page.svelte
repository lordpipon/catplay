<script lang="ts">
	import { Separator } from '$lib/components/ui/separator';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Alert02Icon, TradeDownIcon } from '@hugeicons/core-free-icons';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import * as Alert from '$lib/components/ui/alert';
	import { goto } from '$app/navigation';
	import SEO from '$lib/components/self/SEO.svelte';
	import { CONTACT_EMAIL } from '$lib/site';

	const LAST_UPDATED = 'February 21, 2026';
	const MINIMUM_AGE = 13;
</script>

<SEO
	title="Terms of Service - Catplay"
	description="Terms of Service for Catplay - cryptocurrency trading simulation game. Learn about virtual currency, rug pull mechanics, arcade features, and platform rules."
	keywords="terms of service, legal terms, simulation game rules, virtual currency terms, rug pull simulation"
/>

<div class="page page-narrow">
	<Card.Root>
		<div class="inline-box-9">
			<div>
				<h1>Terms of Service</h1>
				<p class="tone-muted">
					Last updated: {LAST_UPDATED}
				</p>
			</div>
		</div>

		<Alert.Root class="card-2">
			<HugeiconsIcon icon={TradeDownIcon} class="icon-16" />
			<Alert.Title>Virtual Currency Simulation Only</Alert.Title>
			<Alert.Description>
				Catplay uses only virtual currency (*BUSS or "$") with no real monetary value. All trading,
				including rug pulls, is simulated for educational purposes only.
			</Alert.Description>
		</Alert.Root>

		<Separator class="legal-terms-separator" />

		<div class="stack">
			<Card.Content>
				<h2 class="title-3">1. Acceptance of Terms</h2>
				<p class="card-3">
					By accessing and using Catplay ("the Platform", "we", "us", "our"), you accept and agree
					to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, you
					may not use the Platform.
				</p>
				<p>
					These Terms constitute a legally binding agreement between you and Catplay regarding your
					use of our cryptocurrency trading simulation platform.
				</p>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">2. Platform Description</h2>
				<div class="card-content-2">
					<p>
						Catplay is a <strong>simulated cryptocurrency trading platform</strong> designed for educational
						and entertainment purposes. The Platform allows users to:
					</p>
					<ul class="legal-terms-list">
						<li>Create and trade virtual cryptocurrencies</li>
						<li>Participate in simulated liquidity pools</li>
						<li>Experience realistic trading mechanics including slippage</li>
						<li>Learn about "rug pull" risks in a controlled environment</li>
						<li>Participate in prediction markets</li>
						<li>Track portfolio performance with virtual currency</li>
					</ul>

					<Alert.Root class="legal-terms-alert">
						<HugeiconsIcon icon={Alert02Icon} class="icon-16" />
						<Alert.Title>No Real Financial Value</Alert.Title>
						<Alert.Description>
							All currency on Catplay (*BUSS, "$", and created coins) is virtual and has no
							real-world monetary value. No real cryptocurrency or money is involved in any
							transactions.
						</Alert.Description>
					</Alert.Root>
				</div>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">3. Eligibility and Account Requirements</h2>
				<div class="card-content-2">
					<div>
						<h3 class="title-4">3.1 Age Requirements</h3>
						<p class="spaced">
							You must be at least {MINIMUM_AGE} years old to use Catplay.
						</p>
						<p class="note">
							Our platform uses virtual currency with no real-world value. All features are designed
							for educational and entertainment purposes.
						</p>
					</div>

					<div>
						<h3 class="title-4">3.2 Account Accuracy</h3>
						<p class="spaced">You agree to:</p>
						<ul class="legal-terms-list">
							<li>Provide accurate and truthful information during registration</li>
							<li>Maintain the security of your account credentials</li>
							<li>Notify us immediately of any unauthorized account access</li>
							<li>Use only one account per person</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">3.3 Prohibited Users</h3>
						<p>You may not use Catplay if you are:</p>
						<ul class="legal-terms-list">
							<li>Located in a jurisdiction where use is prohibited</li>
							<li>Previously banned from the Platform</li>
							<li>Acting on behalf of a competitor for data gathering purposes</li>
						</ul>
					</div>
				</div>
			</Card.Content>

			<Card.Content>
				<h2 class="title-5">
					4. Virtual Currency and Rug Pull Mechanics
				</h2>

				<Alert.Root class="card-3">
					<HugeiconsIcon icon={TradeDownIcon} class="icon-16" />
					<Alert.Title>Rug Pull Risk Simulation</Alert.Title>
					<Alert.Description>
						Catplay deliberately simulates rug pull scenarios where coin creators or large holders
						can crash prices by selling significant holdings. This is a core educational feature.
					</Alert.Description>
				</Alert.Root>

				<div class="card-content-2">
					<div>
						<h3 class="title-4">4.1 Virtual Currency Nature</h3>
						<ul class="legal-terms-list">
							<li>All currency (*BUSS, "$", and created coins) is virtual simulation data</li>
							<li>
								Virtual currency has no real-world value and cannot be exchanged for real money
							</li>
							<li>Virtual currency cannot be transferred outside the Platform</li>
							<li>
								We reserve the right to adjust virtual balances for technical or security reasons
							</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">4.2 Trading Mechanics</h3>
						<p class="spaced">Trading on Catplay includes realistic mechanics such as:</p>
						<ul class="legal-terms-list">
							<li>
								<strong>Slippage:</strong> Large trades affect prices based on liquidity pool ratios
							</li>
							<li>
								<strong>Market Impact:</strong> Your trades influence coin prices for all users
							</li>
							<li>
								<strong>Liquidity Constraints:</strong> Limited liquidity may prevent large trades
							</li>
							<li>
								<strong>Price Volatility:</strong> Prices fluctuate based on supply and demand
							</li>
						</ul>
					</div>

					<div
						class="box"
						style="border-color: var(--warning-text); background-color: oklch(0.828 0.189 84.429 / 0.1);"
					>
						<h3 class="title-4" style="color: var(--warning-text)">
							4.3 Rug Pull Simulation
						</h3>
						<p class="spaced" style="color: var(--warning-text)">
							<strong>You acknowledge and understand that:</strong>
						</p>
						<ul class="legal-terms-list" style="color: var(--warning-text)">
							<li>
								Coin creators and large holders can sell significant portions of their holdings
							</li>
							<li>
								Large sales can drastically reduce coin prices, simulating real rug pull scenarios
							</li>
							<li>This may result in significant virtual losses to your portfolio</li>
							<li>Rug pulls are an intentional educational feature, not a bug or malfunction</li>
							<li>No compensation will be provided for losses due to rug pull events</li>
						</ul>
					</div>
				</div>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">5. User Conduct and Responsibilities</h2>
				<div class="card-content-2">
					<div>
						<h3 class="title-4">5.1 Acceptable Use</h3>
						<p class="spaced">
							You agree to use Catplay only for lawful purposes and in accordance with these Terms.
							You will not:
						</p>
						<ul class="legal-terms-list">
							<li>Attempt to gain unauthorized access to other accounts or platform systems</li>
							<li>
								Use automated scripts, bots, or tools to manipulate trading or gain unfair
								advantages.
							</li>
							<li>Create multiple accounts to circumvent platform limitations</li>
							<li>Engage in harassment, abuse, or inappropriate behavior toward other users</li>
							<li>Post spam, offensive content, or content that violates others' rights</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">5.2 Content Responsibility</h3>
						<p class="spaced">For user-generated content (comments, coin names, descriptions):</p>
						<ul class="legal-terms-list">
							<li>You retain ownership but grant us license to display and moderate content</li>
							<li>Content must comply with applicable laws and platform guidelines</li>
							<li>We reserve the right to remove content that violates these Terms</li>
							<li>You are responsible for any legal consequences of your content</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">5.3 Trading Conduct</h3>
						<p>While trading, you agree to:</p>
						<ul class="legal-terms-list">
							<li>Accept that rug pulls and price manipulation are legitimate platform features</li>
							<li>Not exploit technical bugs or glitches for unfair advantage</li>
							<li>Report security vulnerabilities responsibly</li>
							<li>Understand that all losses are virtual and part of the simulation</li>
						</ul>
					</div>

					<div
						class="box"
						style="border-color: var(--warning-text); background-color: oklch(0.828 0.189 84.429 / 0.1);"
					>
						<h3 class="title-4" style="color: var(--warning-text)">
							5.4 Consequences of Violations
						</h3>
						<p class="spaced" style="color: var(--warning-text)">
							<strong>Important: Investment Risk in Prohibited Content</strong>
						</p>
						<p class="spaced" style="color: var(--warning-text)">
							If you invest virtual currency in coins or prediction markets that violate these
							Terms, your investments may be forfeited. This includes:
						</p>
						<ul class="legal-terms-list" style="color: var(--warning-text)">
							<li>Holdings in coins with inappropriate names, symbols, or descriptions</li>
							<li>Bets placed on prediction markets with offensive or prohibited content</li>
							<li>Investments in content that violates intellectual property rights</li>
							<li>Any virtual currency associated with content we remove for Terms violations</li>
						</ul>
						<p class="copy-11" style="color: var(--warning-text)">
							<strong>No Compensation:</strong> We will not provide alternative compensation or restore
							virtual balances lost due to investments in prohibited content. You invest at your own risk.
						</p>
					</div>
				</div>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">6. Prediction Markets</h2>
				<div class="card-content-2">
					<div>
						<h3 class="title-4">6.1 Automated Resolution</h3>
						<p class="spaced">
							Prediction markets are resolved automatically by AI systems. By participating, you
							acknowledge:
						</p>
						<ul class="legal-terms-list">
							<li>AI decisions are final and may not always be accurate</li>
							<li>We are not responsible for incorrect AI determinations</li>
							<li>All outcomes affect only virtual currency with no real value</li>
							<li>No manual reviews or appeals are provided for AI decisions</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">6.2 Market Creation</h3>
						<p>Users creating prediction markets must:</p>
						<ul class="legal-terms-list">
							<li>Ensure questions are clear and objectively resolvable</li>
							<li>Not attempt to manipulate or exploit AI resolution systems</li>
							<li>Not create markets designed to manipulate or deceive</li>
							<li>Understand that market resolution is beyond their control once created</li>
						</ul>
					</div>
				</div>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">7. Arcade Games</h2>

				<Alert.Root class="card-3">
					<HugeiconsIcon icon={TradeDownIcon} class="icon-16" />
					<Alert.Title>Virtual Arcade Entertainment</Alert.Title>
					<Alert.Description>
						All arcade features use virtual currency (*BUSS) with no real-world value. These are
						entertainment simulations, not real-money games.
					</Alert.Description>
				</Alert.Root>

				<div class="card-content-2">
					<div>
						<h3 class="title-4">7.1 Virtual Arcade Games</h3>
						<p class="spaced">Catplay includes virtual arcade entertainment features:</p>
						<ul class="legal-terms-list">
							<li><strong>Coinflip:</strong> Binary outcome game with virtual currency</li>
							<li>
								<strong>Slots:</strong> Multi-reel themed game with various visual themes
							</li>
							<li><strong>Mines:</strong> Tile-based risk game with progressive multipliers</li>
							<li><strong>Dice:</strong> Number prediction game with virtual stakes</li>
							<li>Other arcade-style games that may be added in the future</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">7.2 Themed Content and Past Projects</h3>
						<p class="spaced">
							Our arcade features may include themes and references to past projects, including:
						</p>
						<ul class="legal-terms-list">
							<li>Visual themes, characters, or concepts from previous games or projects</li>
							<li>Branded themes featuring past project assets</li>
							<li>Easter eggs and references to creator's portfolio</li>
							<li>Nostalgic elements for entertainment purposes</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">7.3 Arcade Disclaimers</h3>
						<p class="spaced">By using arcade features, you acknowledge:</p>
						<ul class="legal-terms-list">
							<li>
								All outcomes are determined by cryptographically secure pseudorandom number
								generation or predetermined algorithms
							</li>
							<li>No real money or real cryptocurrency is involved</li>
							<li>Virtual losses have no real-world financial impact</li>
							<li>Features are for entertainment and educational purposes only</li>
							<li>Source code for random number generation is available for review</li>
							<li>These features are not regulated services of any kind</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">7.4 Responsible Play</h3>
						<p class="spaced">While using virtual currency, we encourage responsible usage:</p>
						<ul class="legal-terms-list">
							<li>Set personal limits on time spent using arcade features</li>
							<li>Remember that consistent winning is not guaranteed</li>
							<li>Take breaks if arcade features become less enjoyable</li>
							<li>Focus on the educational aspects of risk and probability</li>
						</ul>
					</div>
				</div>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">8. Gem Purchases and Payments</h2>
				<div class="card-content-2">
					<div>
						<h3 class="title-4">8.1 Gem Currency</h3>
						<p class="spaced">
							Gems are an in-platform currency that can be purchased with real money and used
							exclusively to acquire cosmetic items (such as name colors) through the Shop. Gems:
						</p>
						<ul class="legal-terms-list">
							<li>Have no real-world monetary value outside the Platform</li>
							<li>Cannot be exchanged, transferred, or cashed out for real money</li>
							<li>Are non-refundable once purchased</li>
							<li>May only be used for cosmetic items within the Platform</li>
							<li>
								Do not affect gameplay, virtual trading balances, or provide competitive advantages
							</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">8.2 Payment Processing via Polar.sh</h3>
						<p class="spaced">
							All Gem purchases are processed by our third-party payment provider, <a
								href="https://polar.sh"
								target="_blank"
								rel="noopener noreferrer"
								class="link">Polar.sh</a
							>. By making a purchase, you agree to:
						</p>
						<ul class="legal-terms-list">
							<li>
								Polar.sh's <a
									href="https://polar.sh/legal/terms"
									target="_blank"
									rel="noopener noreferrer"
									class="link">Terms of Service</a
								>
								and
								<a
									href="https://polar.sh/legal/privacy"
									target="_blank"
									rel="noopener noreferrer"
									class="link">Privacy Policy</a
								>
							</li>
							<li>Providing accurate billing and payment information to Polar.sh</li>
							<li>Being charged the displayed amount at the time of purchase</li>
						</ul>
						<p class="note-5">
							We do not store your payment card details. All payment information is handled directly
							by Polar.sh.
						</p>
					</div>

					<div>
						<h3 class="title-4">8.3 Refund Policy</h3>
						<p class="spaced">
							All Gem purchases are final and non-refundable. Since Gems are digital goods delivered
							immediately upon purchase:
						</p>
						<ul class="legal-terms-list">
							<li>No refunds will be issued for purchased Gems</li>
							<li>No refunds will be issued for cosmetic items obtained using Gems</li>
							<li>
								If your account is terminated for Terms violations, purchased Gems are forfeited
							</li>
							<li>
								For billing issues or unauthorized charges, contact us at <a
									href="mailto:{CONTACT_EMAIL}"
									class="link">{CONTACT_EMAIL}</a
								>
							</li>
						</ul>
					</div>
				</div>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">9. Platform Availability and Modifications</h2>
				<div class="card-content-2">
					<div>
						<h3 class="title-4">9.1 Service Availability</h3>
						<p>We strive to maintain platform availability but do not guarantee:</p>
						<ul class="legal-terms-list">
							<li>Uninterrupted access or error-free operation</li>
							<li>Compatibility with all devices or browsers</li>
							<li>Preservation of data during technical issues</li>
							<li>Advance notice of maintenance or updates</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">9.2 Platform Modifications</h3>
						<p>We reserve the right to:</p>
						<ul class="legal-terms-list">
							<li>Modify features, functionality, or user interface</li>
							<li>Adjust virtual currency balances for technical reasons</li>
							<li>Add, remove, or modify trading pairs and coins</li>
							<li>Change platform rules and mechanics with reasonable notice</li>
						</ul>
					</div>
				</div>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">10. Disclaimers and Limitation of Liability</h2>

				<Alert.Root class="card-3">
					<HugeiconsIcon icon={Alert02Icon} class="icon-16" />
					<Alert.Title>Important Legal Disclaimers</Alert.Title>
					<Alert.Description>
						Catplay is provided "as is" without warranties. We are not liable for virtual losses,
						rug pulls, or any platform-related damages.
					</Alert.Description>
				</Alert.Root>

				<div class="card-content-2">
					<div>
						<h3 class="title-4">10.1 No Warranties</h3>
						<p class="spaced">
							THE PLATFORM IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND,
							INCLUDING:
						</p>
						<ul class="legal-terms-list">
							<li>Accuracy, completeness, or reliability of information</li>
							<li>Uninterrupted or error-free operation</li>
							<li>Security from unauthorized access or data breaches</li>
							<li>Compatibility with your devices or expectations</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">10.2 Limitation of Liability</h3>
						<p class="spaced">TO THE MAXIMUM EXTENT PERMITTED BY LAW, WE ARE NOT LIABLE FOR:</p>
						<ul class="legal-terms-list">
							<li>
								Virtual currency losses due to rug pulls, market crashes, or trading decisions
							</li>
							<li>Technical failures, data loss, or platform downtime</li>
							<li>Incorrect AI decisions in prediction markets</li>
							<li>Actions of other users or third parties</li>
							<li>Any indirect, incidental, special, consequential, or punitive damages</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">10.3 Educational Purpose</h3>
						<p>Catplay is designed for educational and entertainment purposes. It is not:</p>
						<ul class="legal-terms-list">
							<li>Financial advice or investment guidance</li>
							<li>A substitute for professional financial education</li>
							<li>Representative of real cryptocurrency market conditions</li>
							<li>A guaranteed learning outcome or skill development tool</li>
						</ul>
					</div>
				</div>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">11. Account Termination</h2>
				<div class="card-content-2">
					<div>
						<h3 class="title-4">11.1 Voluntary Termination</h3>
						<p>
							You may delete your account at any time through platform settings. Account deletion:
						</p>
						<ul class="legal-terms-list">
							<li>Is scheduled 14 days after your request</li>
							<li>Can be cancelled during the 14-day period by contacting support</li>
							<li>Results in permanent loss of all virtual currency and account data</li>
							<li>May leave some anonymized data as described in our Privacy Policy</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">11.2 Platform Termination</h3>
						<p>We may suspend or terminate accounts for:</p>
						<ul class="legal-terms-list">
							<li>Violation of these Terms</li>
							<li>Suspected fraudulent or abusive behavior</li>
							<li>Technical or security reasons</li>
							<li>Legal or regulatory requirements</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">11.3 Effect of Termination</h3>
						<p>Upon termination:</p>
						<ul class="legal-terms-list">
							<li>Your access to the Platform is immediately revoked</li>
							<li>All virtual currency, portfolio holdings, and purchased Gems are forfeited</li>
							<li>These Terms remain in effect for applicable provisions</li>
							<li>No compensation is provided for lost virtual assets</li>
						</ul>
					</div>
				</div>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">12. Intellectual Property</h2>
				<div class="card-content-2">
					<div>
						<h3 class="title-4">12.1 Platform Ownership</h3>
						<p>Catplay and all related intellectual property are owned by us, including:</p>
						<ul class="legal-terms-list">
							<li>Software, code, algorithms, and technical systems</li>
							<li>Trademarks, logos, and branding</li>
							<li>Platform design, user interface, and user experience</li>
							<li>Trading mechanics and simulation algorithms</li>
							<li>Arcade game mechanics, themes, and visual assets</li>
						</ul>
					</div>

					<div>
						<h3 class="title-4">12.2 Past Project Assets and Themes</h3>
						<p class="spaced">
							Catplay incorporates intellectual property from creator's past projects, including:
						</p>
						<ul class="legal-terms-list">
							<li>Characters, artwork, and visual themes from previous projects</li>
							<li>Conceptual elements and design philosophies carried forward</li>
							<li>Any derivative works or adaptations of existing intellectual property</li>
						</ul>
						<p class="note-8">
							All past project assets used in Catplay are owned by the platform creators or used
							with proper authorization.
						</p>
					</div>

					<div>
						<h3 class="title-4">12.3 User Content</h3>
						<p>For content you create (comments, coin descriptions), you:</p>
						<ul class="legal-terms-list">
							<li>Retain ownership of your original content</li>
							<li>Grant us a license to display, store, and moderate content</li>
							<li>Ensure you have rights to any content you post</li>
							<li>Cannot use content that infringes others' rights</li>
						</ul>
					</div>
				</div>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">13. Privacy and Data</h2>
				<p class="card-3">
					Your privacy is important to us. Our data collection and processing practices are detailed
					in our Privacy Policy, which is incorporated into these Terms by reference.
				</p>
				<p>
					By using Catplay, you consent to our data practices as described in the Privacy Policy,
					including the retention of anonymized data after account deletion.
				</p>
			</Card.Content>

			<Card.Content>
				<h2 class="title-3">14. Miscellaneous</h2>
				<div class="card-content-2">
					<div>
						<h3 class="title-4">14.1 Entire Agreement</h3>
						<p>
							These Terms, along with our Privacy Policy, constitute the entire agreement between
							you and Catplay regarding use of the Platform.
						</p>
					</div>

					<div>
						<h3 class="title-4">14.2 Severability</h3>
						<p>
							If any provision of these Terms is found unenforceable, the remaining provisions will
							continue in full force and effect.
						</p>
					</div>

					<div>
						<h3 class="title-4">14.3 Updates to Terms</h3>
						<p>
							We may update these Terms periodically. Material changes will be communicated via
							email and platform notifications. Continued use after changes constitutes acceptance.
						</p>
					</div>

					<div>
						<h3 class="title-4">14.4 Contact Information</h3>
						<p>
							For questions about these Terms, contact us at:
							<a href="mailto:{CONTACT_EMAIL}" class="link">{CONTACT_EMAIL}</a>
						</p>
					</div>
				</div>
			</Card.Content>

			<div class="spaced-5" style="background-color: oklch(var(--primary) / 0.1);">
				<p class="input"><strong>Last Updated:</strong> {LAST_UPDATED}</p>
				<p class="input">
					<strong>Contact:</strong>
					<a href="mailto:{CONTACT_EMAIL}" class="link">{CONTACT_EMAIL}</a>
				</p>
				<p class="input"><strong>Platform:</strong> Catplay</p>
			</div>
		</div>

		<Separator class="legal-terms-separator-2" />

		<div class="inline-box-10">
			<Button variant="outline" size="lg" onclick={() => goto('/legal/privacy')}>
				Privacy Policy →
			</Button>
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

	:global(.legal-terms-separator) {
		margin-block: 1.5rem;
	}

	.title-3 {
		margin-bottom: 1rem;
		font-size: 1.5rem;
		line-height: 1.3333;
		font-weight: 700;
	}

	:global(.legal-terms-list) {
		margin-left: 1.5rem;
		list-style-type: disc;
	}

	:global(:where(.legal-terms-list > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	:global(.legal-terms-alert) {
		margin-top: 1rem;
	}

	.title-4 {
		margin-bottom: 0.5rem;
		font-size: 1.125rem;
		line-height: 1.5556;
		font-weight: 500;
	}

	.title-5 {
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

	.copy-11 {
		margin-top: 0.75rem;
	}

	.note-8 {
		margin-top: 0.75rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.spaced-5 {
		border-radius: var(--radius);
		padding: 1rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(.legal-terms-separator-2) {
		margin-block: 2rem;
	}

	.inline-box-10 {
		display: flex;
		justify-content: center;
		gap: 1rem;
	}
</style>
