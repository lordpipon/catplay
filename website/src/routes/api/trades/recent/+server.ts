import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { transaction, user, coin } from '$lib/server/db/schema';
import { and, desc, eq, gte, not, sql } from 'drizzle-orm';
import { validateSearchParams } from '$lib/utils/validation';

export async function GET({ url }) {
	const params = validateSearchParams(url.searchParams);
	const requestedLimit = params.getPositiveInt('limit', 100);
	const limit = Math.min(requestedLimit, 1000);
	const minValue = params.getNonNegativeFloat('minValue', 0);

	try {
		const trades = await db
			.select({
				type: transaction.type,
				username: user.username,
				userImage: user.image,
				amount: transaction.quantity,
				coinSymbol: coin.symbol,
				coinName: coin.name,
				coinIcon: coin.icon,
				totalValue: transaction.totalBaseCurrencyAmount,
				price: transaction.pricePerCoin,
				timestamp: transaction.timestamp,
				userId: transaction.userId,
				currencyType: transaction.currencyType,
				viaPromo: transaction.viaPromo,
				promoCreator: sql<string | null>`CASE WHEN ${transaction.viaPromo} THEN (SELECT username FROM ${user} WHERE id = ${transaction.senderUserId}) END`
			})
			.from(transaction)
			.innerJoin(user, eq(user.id, transaction.userId))
			.innerJoin(coin, eq(coin.id, transaction.coinId))
			.where(
				and(
					minValue > 0 ? gte(transaction.totalBaseCurrencyAmount, minValue.toString()) : undefined,
					// One redemption is one line in the feed: the redeemer's side.
					not(and(eq(transaction.viaPromo, true), eq(transaction.type, 'TRANSFER_OUT'))!)
				)
			)
			.orderBy(desc(transaction.timestamp))
			.limit(limit);

		const formattedTrades = trades.map((trade) => ({
			type: trade.type as 'BUY' | 'SELL' | 'TRANSFER_IN' | 'TRANSFER_OUT',
			username: trade.username,
			userImage: trade.userImage,
			amount: Number(trade.amount),
			coinSymbol: trade.currencyType === 'gems' ? 'gems' : trade.coinSymbol,
			coinName: trade.coinName,
			coinIcon: trade.coinIcon,
			totalValue: Number(trade.totalValue),
			price: Number(trade.price),
			timestamp: trade.timestamp.getTime(),
			userId: trade.userId?.toString() ?? '',
			viaPromo: trade.viaPromo,
			promoCreator: trade.promoCreator
			}));

		return json({ trades: formattedTrades });
	} catch (error) {
		console.error('Error fetching recent trades:', error);
		return json({ trades: [] });
	}
}
