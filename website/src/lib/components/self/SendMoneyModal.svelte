<script lang="ts">
	import { translateText } from '$lib/i18n';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Select from '$lib/components/ui/select';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Badge } from '$lib/components/ui/badge';
	import { Textarea } from '$lib/components/ui/textarea';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		DollarCircleIcon,
		Coins01Icon,
		Loading03Icon,
		SentIcon
	} from '@hugeicons/core-free-icons';
	import { PORTFOLIO_DATA } from '$lib/stores/portfolio-data';
	import { toast } from 'svelte-sonner';
	import { haptic } from '$lib/stores/haptics';
	import { m } from '$lib/paraglide/messages';
	let {
		open = $bindable(false),
		onSuccess,
		prefilledUsername = ''
	} = $props<{
		open?: boolean;
		onSuccess?: () => void;
		prefilledUsername?: string;
	}>();

	let recipientUsername = $state('');
	let transferType = $state('CASH');
	let amount = $state('');
	let selectedCoinSymbol = $state('');
	let note = $state('');
	let loading = $state(false);

	let numericAmount = $derived(parseFloat(amount) || 0);
	let hasValidAmount = $derived(numericAmount > 0);
	let hasValidRecipient = $derived(recipientUsername.trim().length > 0);
	let userBalance = $derived($PORTFOLIO_DATA ? $PORTFOLIO_DATA.baseCurrencyBalance : 0);
	let coinHoldings = $derived($PORTFOLIO_DATA ? $PORTFOLIO_DATA.coinHoldings : []);

	let selectedCoinHolding = $derived(
		coinHoldings.find((holding) => holding.symbol === selectedCoinSymbol)
	);

	let estimatedValue = $derived(
		transferType === 'COIN' && selectedCoinHolding && numericAmount > 0
			? numericAmount * selectedCoinHolding.currentPrice
			: 0
	);

	let maxAmount = $derived(
		transferType === 'CASH' ? userBalance : selectedCoinHolding ? selectedCoinHolding.quantity : 0
	);

	let hasEnoughFunds = $derived(
		transferType === 'CASH'
			? numericAmount <= userBalance
			: selectedCoinHolding
				? numericAmount <= selectedCoinHolding.quantity
				: false
	);

	let isWithinCashLimit = $derived(transferType === 'CASH' ? numericAmount >= 10 : true);

	let isWithinCoinValueLimit = $derived(transferType === 'COIN' ? estimatedValue >= 10 : true);

	let noteCharCount = $derived([...note].length);
	let isNoteValid = $derived(noteCharCount <= 500);

	let canSend = $derived(
		hasValidAmount &&
			hasValidRecipient &&
			hasEnoughFunds &&
			isWithinCashLimit &&
			isWithinCoinValueLimit &&
			isNoteValid &&
			!loading &&
			(transferType === 'CASH' || selectedCoinSymbol.length > 0)
	);

	function handleClose() {
		open = false;
		recipientUsername = '';
		transferType = 'CASH';
		amount = '';
		selectedCoinSymbol = '';
		note = '';
		loading = false;
	}

	function setMaxAmount() {
		if (transferType === 'CASH') {
			amount = Math.max(maxAmount, 10).toString();
		} else {
			amount = maxAmount.toString();
		}
	}

	function handleTypeChange(value: string) {
		transferType = value;
		if (value === 'CASH') {
			selectedCoinSymbol = '';
		} else if (coinHoldings.length > 0) {
			selectedCoinSymbol = coinHoldings[0].symbol;
		}
		amount = '';
	}

	$effect(() => {
		if (open && prefilledUsername) {
			recipientUsername = prefilledUsername;
		}
	});

	async function handleSend() {
		if (!canSend) return;

		loading = true;
		try {
			const response = await fetch('/api/transfer', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					recipientUsername: recipientUsername.trim(),
					type: transferType,
					amount: numericAmount,
					coinSymbol: transferType === 'COIN' ? selectedCoinSymbol : undefined,
					note: note.trim() || undefined
				})
			});

			const result = await response.json();

			if (!response.ok) {
				if (result.message) {
					throw new Error(result.message);
				}

				throw new Error(result.error || m.transfer_failed());
			}

			if (result.type === 'CASH') {
				haptic.trigger('success');
				toast.success(m.cash_sent_successfully(), {
					description: m.sent_amount_to_recipient({ amount: result.amount.toFixed(2), recipient: result.recipient })
				});
			} else {
				const estimatedValueForToast = estimatedValue;
				haptic.trigger('success');
				toast.success(m.coins_sent_successfully(), {
					description: m.sent_amount_symbol_estimated_to_recipent({ amount: result.amount.toFixed(6), symbol: result.coinSymbol, estimated: estimatedValueForToast.toFixed(2), recipent: result.recipent })
				});
			}

			onSuccess?.();
			handleClose();
		} catch (e) {
			haptic.trigger('error');
			toast.error(m.transfer_failed(), {
				description: translateText((e as Error).message)
			});
		} finally {
			loading = false;
		}
	}

	let transferTypeOptions = [
		{ value: 'CASH', label: m.cash() },
		{ value: 'COIN', label: m.coins() }
	];

	let currentTransferTypeLabel = $derived(
		transferTypeOptions.find((option) => option.value === transferType)?.label ||
			m.cash()
	);

	let currentCoinLabel = $derived(
		!selectedCoinSymbol
			? m.select_coin_to_send()
			: (() => {
					const holding = coinHoldings.find((h) => h.symbol === selectedCoinSymbol);
					return holding
						? `*${holding.symbol} (${holding.quantity.toFixed(6)} available)`
						: selectedCoinSymbol;
				})()
	);

	function handleCoinChange(value: string) {
		selectedCoinSymbol = value;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="dialog-content">
		<Dialog.Header>
			<Dialog.Title class="inline-box">
				<HugeiconsIcon icon={SentIcon} class="icon-20" />
				{m.send()}
			</Dialog.Title>
			<Dialog.Description>{m.send_cash_or_coins_to_another()}</Dialog.Description>
		</Dialog.Header>

		<div class="card-content-2">
			<div class="stack">
				<Label for="recipient">{m.recipient()}</Label>
				<Input
					id="recipient"
					type="text"
					bind:value={recipientUsername}
					placeholder={m.enter_username_without()}
					autocapitalize="none"
					autocorrect="off"
					spellcheck="false"
					class="part"
				/>
			</div>

			<div class="stack">
				<Label>{m.type()}</Label>
				<Select.Root type="single" bind:value={transferType} onValueChange={handleTypeChange}>
					<Select.Trigger class="button">
						{currentTransferTypeLabel}
					</Select.Trigger>
					<Select.Content>
						<Select.Group>
							<Select.Item value="CASH" label={m.cash()}>
								<div class="inline-box">
									<HugeiconsIcon icon={DollarCircleIcon} class="icon-16" />
									{m.cash()}
								</div>
							</Select.Item>
							<Select.Item value="COIN" label={m.coins()} disabled={coinHoldings.length === 0}>
								<div class="inline-box">
									<HugeiconsIcon icon={Coins01Icon} class="icon-16" />
									{m.coins()}
								</div>
							</Select.Item>
						</Select.Group>
					</Select.Content>
				</Select.Root>
			</div>

			{#if transferType === 'COIN'}
				<div class="stack">
					<Label>{m.select_coin()}</Label>
					<Select.Root
						type="single"
						bind:value={selectedCoinSymbol}
						onValueChange={handleCoinChange}
					>
						<Select.Trigger class="button">
							{currentCoinLabel}
						</Select.Trigger>
						<Select.Content>
							<Select.Group>
								{#each coinHoldings as holding}
									<Select.Item value={holding.symbol} label="*{holding.symbol}">
										{m.symbol_quantity_available({ symbol: holding.symbol, quantity: holding.quantity.toFixed(6) })}
									</Select.Item>
								{/each}
							</Select.Group>
						</Select.Content>
					</Select.Root>
				</div>
			{/if}

			<div class="stack">
				<Label for="amount">
					{transferType === 'CASH'
						? m.amount_3()
						: m.amount_coinsymbol({ coinSymbol: selectedCoinSymbol })}
				</Label>
				<div class="inline-box-3">
					<Input
						id="amount"
						type="number"
						inputmode="decimal"
						step={transferType === 'CASH' ? '0.01' : '0.000001'}
						min="0"
						bind:value={amount}
						placeholder="0.00"
						class="part"
					/>
					<Button variant="outline" size="icon" class="send-money-modal-button" onclick={setMaxAmount}
						>{m.max()}</Button
					>
				</div>
				<div class="bar-7">
					<p class="tone-muted">
						{transferType === 'CASH'
							? m.available_balance({ balance: userBalance.toFixed(2) })
							: m.available_shares({ shares: selectedCoinHolding ? `${selectedCoinHolding.quantity.toFixed(6)} ${selectedCoinSymbol}` : '0' })}
					</p>
					{#if transferType === 'COIN' && estimatedValue > 0}
						<p class="tone-muted">
							≈ ${estimatedValue.toFixed(2)}
						</p>
					{/if}
				</div>
				{#if transferType === 'CASH'}
					<p class="fine-print">{m.minimum_10_00_per_transfer()}</p>
				{:else if transferType === 'COIN'}
					<p class="fine-print">{m.minimum_estimated_value_10_00_per()}</p>
				{/if}
			</div>

			<div class="stack">
				<Label for="note"
					>{m.note()}
					<span class="note-8">{m.optional()}</span
					></Label
				>
				<Textarea
					id="note"
					bind:value={note}
					placeholder={m.add_a_reference_note_to_this()}
					class="send-money-modal-textarea"
					rows={3}
				/>
				<p
					class="copy-11 {noteCharCount > 500
						? 'state'
						: 'tone-muted-2'}"
				>
					{noteCharCount}/500
				</p>
			</div>

			{#if !hasEnoughFunds && hasValidAmount}
				<Badge variant="destructive" class="copy-3">
					{transferType === 'CASH' ? m.insufficient_funds() : m.insufficient_coins()}
				</Badge>
			{:else if !isWithinCashLimit && hasValidAmount}
				<Badge variant="destructive" class="copy-3">
					{m.cash_transfers_require_a_minimum_of()}
				</Badge>
			{:else if !isWithinCoinValueLimit && hasValidAmount}
				<Badge variant="destructive" class="copy-3">
					{m.minimum_estimated_value_10_00_per()}
				</Badge>
			{/if}

			{#if hasValidAmount && hasEnoughFunds && hasValidRecipient && isWithinCashLimit && isWithinCoinValueLimit}
				<div class="spaced-5">
					<div class="bar">
						<span class="user-name">{m.youre_sending()}</span>
						<div class="part-4">
							<span class="copy-12">
								{transferType === 'CASH'
									? `$${numericAmount.toFixed(2)}`
									: `${numericAmount.toFixed(6)} ${selectedCoinSymbol}`}
							</span>
							{#if transferType === 'COIN' && estimatedValue > 0}
								<span class="fine-print">
									{m.amount_usd({ amount: estimatedValue.toFixed(2) })}
								</span>
							{/if}
						</div>
					</div>
					<div class="bar">
						<span class="user-name">{m.to()}</span>
						<span class="copy-4">@{recipientUsername}</span>
					</div>
				</div>
			{/if}
		</div>

		<Dialog.Footer class="inline-box-3">
			<Button variant="outline" onclick={handleClose} disabled={loading}>{m.cancel()}</Button>
			<Button onclick={handleSend} disabled={!canSend}>
				{#if loading}
					<HugeiconsIcon icon={Loading03Icon} class="icon" />
					{m.sending()}
				{:else}
					<HugeiconsIcon icon={SentIcon} class="" />
					{m.send()}
				{/if}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<style>
	:global(.send-money-modal-button) {
		width: 3.5rem;
	}

	.bar-7 {
		display: flex;
		justify-content: space-between;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.note-8 {
		font-weight: 400;
		color: var(--muted-foreground);
	}

	:global(.send-money-modal-textarea) {
		resize: none;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.copy-11 {
		text-align: end;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.spaced-5 {
		border-radius: var(--radius);
		background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		padding: 0.75rem;
	}

	.copy-12 {
		display: block;
		font-weight: 700;
	}

	.state {
		font-weight: 500;
		color: var(--destructive);
	}

	.tone-muted-2 {
		color: var(--muted-foreground);
	}
</style>
