import { db } from '$lib/server/db';
import {
	transaction,
	userPortfolio,
	coin,
	lotteryTicket,
	predictionBet
} from '$lib/server/db/schema';
import { and, count, eq, sql } from 'drizzle-orm';

/**
 * Lifetime activity counters shared by Battlepass and Quests.
 * Repeatable quests store a snapshot of these counters at the start of each
 * period and measure progress as current - snapshot.
 */
export async function getActivityCounts(userId: number, userData: any) {
	const [tradeRes] = await db
		.select({
			trades: count(),
			uniqueCoins: sql<string>`COUNT(DISTINCT ${transaction.coinId})`,
			volume: sql<string>`COALESCE(SUM(CASE WHEN ${transaction.type} IN ('BUY','SELL') THEN CAST(${transaction.totalBaseCurrencyAmount} AS NUMERIC) ELSE 0 END), 0)`
		})
		.from(transaction)
		.where(and(eq(transaction.userId, userId), eq(transaction.viaPromo, false)));

	const [holdingsRes] = await db
		.select({ cnt: count() })
		.from(userPortfolio)
		.where(and(eq(userPortfolio.userId, userId), sql`CAST(${userPortfolio.quantity} AS NUMERIC) > 0`));

	const [holdingsValue] = await db
		.select({
			value: sql<string>`COALESCE(SUM(CAST(${userPortfolio.quantity} AS NUMERIC) * CAST(${coin.currentPrice} AS NUMERIC)), 0)`
		})
		.from(userPortfolio)
		.leftJoin(coin, eq(userPortfolio.coinId, coin.id))
		.where(eq(userPortfolio.userId, userId));

	const [lotteryRes] = await db
		.select({ tickets: sql<string>`COALESCE(SUM(${lotteryTicket.quantity}), 0)` })
		.from(lotteryTicket)
		.where(eq(lotteryTicket.userId, userId));

	const [predRes] = await db
		.select({ cnt: count() })
		.from(predictionBet)
		.where(eq(predictionBet.userId, userId));

	return {
		trades: Number(tradeRes?.trades ?? 0),
		arcade_games: Number(userData?.totalArcadeGamesPlayed ?? 0),
		login_streak: Number(userData?.loginStreak ?? 0),
		unique_coins: Number(tradeRes?.uniqueCoins ?? 0),
		volume_traded: Math.floor(Number(tradeRes?.volume ?? 0)),
		holdings: Number(holdingsRes?.cnt ?? 0),
		portfolio_value: Math.floor(Number(userData?.baseCurrencyBalance ?? 0)) + Math.floor(Number(holdingsValue?.value ?? 0)),
		lottery_tickets: Number(lotteryRes?.tickets ?? 0),
		predictions: Number(predRes?.cnt ?? 0)
	};
}
