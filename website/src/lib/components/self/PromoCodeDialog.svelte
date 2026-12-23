<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import * as Dialog from '$lib/components/ui/dialog';
	import { translateText } from '$lib/i18n';
	import * as Tabs from '$lib/components/ui/tabs';
	import PlayerPromoCodes from './PlayerPromoCodes.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Alert, AlertDescription } from '$lib/components/ui/alert';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		GiftIcon,
		CancelCircleIcon,
		Loading03Icon,
		Tick01Icon
	} from '@hugeicons/core-free-icons';
	import { fetchGemsBalance } from '$lib/stores/gems';
	import { haptic } from '$lib/stores/haptics';
	import { fetchPortfolioData } from '$lib/stores/portfolio-data';

	let { open = $bindable() } = $props();

	let tab = $state('redeem');
	let promoCode = $state('');
	let isVerifying = $state(false);
	let isSuccess = $state(false);
	let message = $state('');
	let hasResult = $state(false);

	async function verifyPromoCode() {
		if (!promoCode.trim()) return;

		isVerifying = true;
		hasResult = false;

		try {
			const response = await fetch('/api/promo/verify', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({ code: promoCode.trim() })
			});

			const result = await response.json();

			isSuccess = response.ok;
			message = translateText(response.ok ? result.message : result.error);
			hasResult = true;
			if (response.ok) {
				fetchPortfolioData();
				fetchGemsBalance();
			}
			haptic.trigger(response.ok ? 'success' : 'error');
		} catch (error) {
			isSuccess = false;
			message = m.failed_to_verify_promo_code_please();
			hasResult = true;
			haptic.trigger('error');
		} finally {
			isVerifying = false;
		}
	}

	function handleSubmit(event: Event) {
		event.preventDefault();
		verifyPromoCode();
	}

	function resetDialog() {
		tab = 'redeem';
		promoCode = '';
		isSuccess = false;
		message = '';
		hasResult = false;
		isVerifying = false;
	}

	$effect(() => {
		if (!open) {
			resetDialog();
		}
	});
</script>

<Dialog.Root
	bind:open
	onOpenChange={(isOpen) => {
		if (!isOpen) resetDialog();
	}}
>
	<Dialog.Content class="dialog-content">
		<Dialog.Header>
			<Dialog.Title class="inline-box">
				<HugeiconsIcon icon={GiftIcon} class="icon-20" />
				{m.promo_code_2()}
			</Dialog.Title>
			<Dialog.Description>
				{tab === 'redeem' ? m.enter_your_promo_code_below_to() : m.promo_create_intro()}
			</Dialog.Description>
		</Dialog.Header>

		<Tabs.Root bind:value={tab}>
			<Tabs.List class="promo-code-dialog-tabs">
				<Tabs.Trigger value="redeem">{m.promo_tab_redeem()}</Tabs.Trigger>
				<Tabs.Trigger value="create">{m.promo_tab_create()}</Tabs.Trigger>
				<Tabs.Trigger value="mine">{m.promo_mine()}</Tabs.Trigger>
			</Tabs.List>
			<Tabs.Content value="redeem">
				<form onsubmit={handleSubmit} class="card-content-2">
					<div class="stack">
						<Label for="promo-code">{m.promo_code_2()}</Label>
						<Input
							id="promo-code"
							bind:value={promoCode}
							placeholder={m.code()}
							disabled={isVerifying}
							class="promo-code-dialog-input"
							style="text-transform: uppercase;"
						/>
					</div>

					{#if hasResult}
						<Alert
							variant={isSuccess ? 'default' : 'destructive'}
							class={isSuccess ? 'promo-code-dialog-tone-up' : ''}
						>
							{#if isSuccess}
								<HugeiconsIcon icon={Tick01Icon} class="icon-16" />
							{:else}
								<HugeiconsIcon icon={CancelCircleIcon} class="icon-16" />
							{/if}
							<AlertDescription>
								{message}
							</AlertDescription>
						</Alert>
					{/if}

					<div class="inline-box-9">
						<Button
							type="button"
							variant="outline"
							onclick={() => (open = false)}
							disabled={isVerifying}
						>
							{m.cancel()}
						</Button>
						<Button type="submit" disabled={!promoCode.trim() || isVerifying}>
							{#if isVerifying}
								<HugeiconsIcon icon={Loading03Icon} class="icon" />
								{m.verifying()}
							{:else}
								{m.redeem_code()}
							{/if}
						</Button>
					</div>
				</form>
			</Tabs.Content>
			<Tabs.Content value="create">
				{#if tab === 'create'}<PlayerPromoCodes view="create" />{/if}
			</Tabs.Content>
			<Tabs.Content value="mine">
				{#if tab === 'mine'}<PlayerPromoCodes view="list" />{/if}
			</Tabs.Content>
		</Tabs.Root>
	</Dialog.Content>
</Dialog.Root>

<style>
	:global(.promo-code-dialog-tabs) {
		width: 100%;
		margin-bottom: 0.75rem;
	}

	:global(.promo-code-dialog-input) {
		text-transform: uppercase;
	}

	.inline-box-9 {
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
	}

	:global(.promo-code-dialog-tone-up) {
		color: var(--success);
	}
</style>
