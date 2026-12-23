<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { translateText } from '$lib/i18n';
	import { goto } from '$app/navigation';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui/card';
	import { Alert, AlertDescription } from '$lib/components/ui/alert';
	import { Separator } from '$lib/components/ui/separator';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		InformationCircleIcon,
		Loading03Icon,
		Coins01Icon,
		ImageAdd01Icon
	} from '@hugeicons/core-free-icons';
	import { PORTFOLIO_SUMMARY, fetchPortfolioData } from '$lib/stores/portfolio-data';
	import { onMount } from 'svelte';
	import { CREATION_FEE, INITIAL_LIQUIDITY, TOTAL_COST } from '$lib/data/constants';
	import { toast } from 'svelte-sonner';
	import SEO from '$lib/components/self/SEO.svelte';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';
	import { haptic } from '$lib/stores/haptics';

	let name = $state('');
	let symbol = $state('');
	let iconFile = $state<File | null>(null);
	let iconPreview = $state<string | null>(null);
	let isSubmitting = $state(false);
	let error = $state('');

	onMount(() => {
		fetchPortfolioData();
	});

	let nameError = $derived(
		name.length > 0 && (name.length < 2 || name.length > 45)
			? m.name_must_be_between_2_and()
			: ''
	);

	let symbolError = $derived(
		symbol.length > 0 && (symbol.length < 2 || symbol.length > 16)
			? m.symbol_must_be_between_2_and()
			: ''
	);

	let iconError = $derived(
		iconFile && iconFile.size > 1 * 1024 * 1024 ? m.icon_must_be_smaller_than_1mb() : ''
	);

	let isFormValid = $derived(
		name.length >= 2 && symbol.length >= 2 && !nameError && !symbolError && !iconError
	);

	let hasEnoughFunds = $derived(
		$PORTFOLIO_SUMMARY ? $PORTFOLIO_SUMMARY.baseCurrencyBalance >= TOTAL_COST : false
	);

	let canSubmit = $derived(isFormValid && hasEnoughFunds && !isSubmitting);

	function handleIconChange(event: Event) {
		const target = event.target as HTMLInputElement;
		const file = target.files?.[0];

		if (file) {
			if (file.type.startsWith('image/')) {
				iconFile = file;
				console.log(iconFile.size);
				const reader = new FileReader();
				reader.onload = (e) => {
					iconPreview = e.target?.result as string;
				};
				reader.readAsDataURL(file);
			} else {
				error = m.please_select_a_valid_image_file();
				target.value = '';
			}
		} else {
			iconFile = null;
			iconPreview = null;
		}
	}

	async function handleSubmit(event: { preventDefault: () => void }) {
		event.preventDefault();

		if (!canSubmit) return;

		isSubmitting = true;
		error = '';

		try {
			const formData = new FormData();
			formData.append('name', name);
			formData.append('symbol', symbol.toUpperCase());

			if (iconFile) {
				formData.append('icon', iconFile);
			}

			const response = await fetch('/api/coin/create', {
				method: 'POST',
				body: formData
			});

			const result = await response.json();

			if (!response.ok) {
				throw new Error(result.message || m.failed_to_create_coin());
			}

			await fetchPortfolioData();

			haptic.trigger('success');
			goto(`/coin/${result.coin.symbol}`);
		} catch (e) {
			haptic.trigger('error');
			toast.error(m.failed_to_create_coin(), {
				description: translateText((e as Error).message || m.an_error_occurred_while_creating_the())
			});
		} finally {
			isSubmitting = false;
		}
	}

	let shouldSignIn = $state(false);
</script>

<SEO
	title={m.create_coin_catplay()}
	description="Launch your own virtual cryptocurrency in the Catplay simulation game. Create coins with custom names, symbols, and icons."
	keywords="create virtual cryptocurrency, coin creation game, launch crypto simulation, virtual token creation, cryptocurrency game creator"
/>

<SignInConfirmDialog bind:open={shouldSignIn} />

<div class="page">
	{#if !$PORTFOLIO_SUMMARY}
		<div class="center">
			<div class="part-2">
				<div class="note-4">{m.sign_in_to_create_your_own()}</div>
				<p class="note-7">{m.you_need_an_account_to_create()}</p>
				<Button onclick={() => (shouldSignIn = true)} class="coin-create-button">{m.sign_in_to_continue()}</Button>
			</div>
		</div>
	{:else}
		<div class="grid-box-4">
			<div class="part-7">
				<h1 class="card-2">{m.create_a_coin()}</h1>
				<Card>
					<CardHeader>
						<CardTitle>{m.coin_details()}</CardTitle>
					</CardHeader>
					<CardContent>
						<form onsubmit={handleSubmit} class="card-content-3">
							<div>
								<Label for="icon">{m.coin_icon_optional()}</Label>
								<div class="coin-create-stack">
									<label for="icon" class="label-2">
										<div
											class="group dot-2"
										>
											<Input
												id="icon"
												type="file"
												accept="image/*"
												onchange={handleIconChange}
												class="coin-create-input"
											/>
											{#if iconPreview}
												<img src={iconPreview} alt={m.preview()} class="image" />
											{:else}
												<div class="center-3">
													<HugeiconsIcon
														icon={ImageAdd01Icon}
														class="coin-create-icon-32"
													/>
												</div>
											{/if}
										</div>
									</label>
									<p class="{iconError ? 'coin-create-tone-down' : 'coin-create-tone-muted'} title">
										{#if iconError}
											{translateText(iconError)}
										{:else if iconFile}
											{m.name_size_kb({ name: iconFile.name, size: (iconFile.size / 1024).toFixed(2) })}
										{:else}
											{m.click_to_upload_your_coins_icon()}
										{/if}
									</p>
								</div>
							</div>

							<div class="stack">
								<Label for="name">{m.coin_name()}</Label>
								<Input
									id="name"
									type="text"
									bind:value={name}
									placeholder={m.e_g_bitcoin()}
									maxlength={46}
									required
								/>
								{#if nameError}
									<p class="copy-11">{translateText(nameError)}</p>
								{:else}
									<p class="note">
										{m.up_to_45_characters()}
									</p>
								{/if}
							</div>

							<div class="stack">
								<Label for="symbol">{m.symbol()}</Label>
								<div class="part-3">
									<span
										class="overlay"
										>*</span
									>
									<Input
										id="symbol"
										type="text"
										bind:value={symbol}
										placeholder="BTC"
										autocapitalize="characters"
										autocorrect="off"
										spellcheck="false"
										class="coin-create-input-2"
										maxlength={17}
										required
									/>
								</div>
								{#if symbolError}
									<p class="copy-11">{translateText(symbolError)}</p>
								{:else}
									<p class="note">
										{m.short_identifier_for_your_coin_e({ symbol: symbol?.toUpperCase() || m.symbol_2() })}
									</p>
								{/if}
							</div>

							<Alert>
								<HugeiconsIcon icon={InformationCircleIcon} class="icon-16" />
								<AlertDescription class="stack">
									<p class="copy-2">{m.fair_launch_settings()}</p>
									<div class="coin-create-stack-2">
										<p>{m.total_supply()} <span class="copy-2">{m.n_1_000_000_000_tokens()}</span></p>
										<p>{m.starting_price()} <span class="copy-2">{m.n_0_000001_per_token()}</span></p>
										<p>{m.you_receive()} <span class="copy-2">100%</span> {m.of_the_supply()}</p>
										<p>{m.initial_market_cap()} <span class="copy-2">$1,000</span></p>
										<p>
											{m.trading_lock()} <span class="copy-2">{m.n_1_minute_creator_only_period()}</span>
										</p>
										<p class="copy-12">
											{m.after_creation_youll_have_1_minute()}
										</p>
									</div>
								</AlertDescription>
							</Alert>

							<Button type="submit" disabled={!canSubmit} class="button" size="lg">
								{#if isSubmitting}
									<HugeiconsIcon icon={Loading03Icon} class="icon" />
									{m.creating()}
								{:else}
									<HugeiconsIcon icon={Coins01Icon} class="" />
									{m.create_coin_total_cost({ TOTAL_COST: TOTAL_COST.toFixed(2) })}
								{/if}
							</Button>
						</form>
					</CardContent>
				</Card>
			</div>

			<div class="card-content-2">
				{#if $PORTFOLIO_SUMMARY}
					<Card>
						<CardHeader>
							<div class="bar">
								<CardTitle>{m.cost_summary()}</CardTitle>
								<div class="title">
									<span class="tone-muted">{m.balance_2()} </span>
									<span class={hasEnoughFunds ? 'coin-create-tone-up' : 'coin-create-tone-down'}>
										${$PORTFOLIO_SUMMARY.baseCurrencyBalance.toLocaleString()}
									</span>
								</div>
							</div>
						</CardHeader>
						<CardContent class="stack">
							<div class="bar-3">
								<span class="tone-muted">{m.creation_fee()}</span>
								<span>${CREATION_FEE}</span>
							</div>
							<div class="bar-3">
								<span class="tone-muted">{m.initial_liquidity()}</span>
								<span>${INITIAL_LIQUIDITY}</span>
							</div>
							<Separator class="coin-create-separator" />
							<div class="bar-7">
								<span>{m.total_cost()}</span>
								<span class="tone-primary">${TOTAL_COST}</span>
							</div>
						</CardContent>
					</Card>
				{/if}

				<Card>
					<CardHeader>
						<CardTitle>{m.what_happens_after_launch()}</CardTitle>
					</CardHeader>
					<CardContent class="card-content-2">
						<div class="stack-3">
							<div class="inline-box-5">
								<div>
									<p class="copy-2">{m.fair_distribution()}</p>
									<p class="note">
										{m.everyone_starts_buying_at_the_same()}
									</p>
								</div>
							</div>
							<div class="inline-box-5">
								<div>
									<p class="copy-2">{m.price_discovery()}</p>
									<p class="note">
										{m.token_price_increases_automatically_as_more()}
									</p>
								</div>
							</div>
							<div class="inline-box-5">
								<div>
									<p class="copy-2">{m.instant_trading()}</p>
									<p class="note">
										{m.trading_begins_immediately_buy_sell_or()}
									</p>
								</div>
							</div>
						</div>
					</CardContent>
				</Card>
			</div>
		</div>
	{/if}
</div>

<style>
	:global(.coin-create-button) {
		width: fit-content;
	}

	:global(.coin-create-stack) {
		margin-top: 0.5rem;
	}

	:global(:where(.coin-create-stack > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	.label-2 {
		display: block;
		cursor: pointer;
	}

	.dot-2 {
		height: 6rem;
		width: 6rem;
		overflow: hidden;
		border-radius: 9999px;
		border-width: 2px;
		border-style: dashed;
		border-color: color-mix(in oklab, var(--muted-foreground) 25%, transparent);
		background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.dot-2:hover {
			border-color: color-mix(in oklab, var(--muted-foreground) 50%, transparent);
		}
	}

	:global(.coin-create-input) {
		display: none;
	}

	.image {
		height: 100%;
		width: 100%;
		object-fit: cover;
	}

	.center-3 {
		display: flex;
		height: 100%;
		align-items: center;
		justify-content: center;
	}

	:global(.coin-create-icon-32) {
		height: 2rem;
		width: 2rem;
		color: var(--muted-foreground);
	}

	.copy-11 {
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--destructive);
	}

	.overlay {
		position: absolute;
		top: 50%;
		left: 0.75rem;
		translate: 0 -50%;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(.coin-create-input-2) {
		padding-left: 2rem;
		text-transform: uppercase;
	}

	:global(.coin-create-stack-2) {
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(:where(.coin-create-stack-2 > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	.copy-12 {
		margin-top: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(.coin-create-separator) {
		margin-block: 0.5rem;
	}

	.bar-7 {
		display: flex;
		justify-content: space-between;
		font-weight: 500;
	}

	.tone-primary {
		color: var(--primary);
	}

	:global(.coin-create-tone-down) {
		color: var(--destructive);
	}

	:global(.coin-create-tone-muted) {
		color: var(--muted-foreground);
	}

	:global(.coin-create-tone-up) {
		color: var(--success);
	}
</style>
