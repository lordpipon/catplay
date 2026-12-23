import { m } from '$lib/paraglide/messages';
import { formatQuantity, formatValue } from '$lib/utils';

export function promoSentence(
	redeemer: string,
	creator: string | null | undefined,
	value: number,
	quantity = 0,
	symbol?: string | null
): string {
	return m.promo_feed({
		user: `@${redeemer}`,
		creator: creator ? `@${creator}` : m.unknown(),
		reward: quantity > 0 && symbol ? `${formatQuantity(quantity)} *${symbol}` : formatValue(value)
	});
}

/** What the note column shows: the redemption for promo transfers, else the sender's own note. */
export function transactionNote(tx: any): string | null {
	if (!tx.viaPromo) return tx.note;
	return promoSentence(
		tx.recipient || tx.recipientUsername || m.unknown(),
		tx.sender || tx.senderUsername,
		Number(tx.totalBaseCurrencyAmount),
		Number(tx.quantity),
		tx.coin?.symbol ?? tx.coinSymbol
	);
}
