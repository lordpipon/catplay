<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import * as Dialog from '$lib/components/ui/dialog';
	import TradeTicket from './TradeTicket.svelte';

	let {
		open = $bindable(false),
		type = $bindable(),
		coin,
		userHolding = 0,
		switchable = false,
		onSuccess
	}: {
		open?: boolean;
		type: 'BUY' | 'SELL' | 'BURN';
		coin: any;
		userHolding?: number;
		switchable?: boolean;
		onSuccess?: () => void;
	} = $props();

	const VERBS = { BUY: 'Buy', SELL: 'Sell', BURN: 'Burn' };

	function preventKeyboardOnTouch(event: Event) {
		if (window.matchMedia('(pointer: coarse)').matches) event.preventDefault();
	}

	function handleSuccess() {
		open = false;
		onSuccess?.();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="dialog-content" onOpenAutoFocus={preventKeyboardOnTouch}>
		<Dialog.Header>
			<Dialog.Title>{VERBS[type]} {coin.symbol}</Dialog.Title>
			<Dialog.Description>
				{m.currentprice_per_symbol({ currentPrice: coin.currentPrice.toFixed(6), symbol: coin.symbol })}
			</Dialog.Description>
		</Dialog.Header>
		<TradeTicket bind:type {coin} {userHolding} {switchable} onSuccess={handleSuccess} />
	</Dialog.Content>
</Dialog.Root>
