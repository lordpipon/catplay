import { db } from './db';
import {
	user,
	userAchievement,
	transaction,
	coin,
	userPortfolio,
	comment,
	predictionQuestion,
	predictionBet,
	userInventory,
	userFollow,
	friendship,
	seasonParticipant,
	seasonTrophy
} from './db/schema';
import { eq, and, or, sql, count, countDistinct, gte, gt, type SQL } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { ACHIEVEMENTS_MAP, ACHIEVEMENTS } from '$lib/data/achievements';
import type { AchievementDef, AchievementStat } from '$lib/data/achievements';
import type { CrateTierId } from '$lib/data/shop-catalog';
import { openCrate, type CrateReward } from './crates';
import { createNotification } from './notification';

export interface AchievementContext {
	tradeType?: 'BUY' | 'SELL';
	tradeAmount?: number; // total $ value of the trade
	coinChange24h?: number; // % change of the coin in 24h
	priceImpact?: number; // % price impact of the trade
	newBalance?: number; // balance after action
	newPrice?: number; // price after trade
	oldPrice?: number; // price before trade
	coinCreatedAt?: Date; // when the coin was created
	firstInvestmentAt?: Date; // when the user first invested in the coin

	// Arcade context
	arcadeWon?: boolean;
	arcadeWager?: number;
	slotsWinType?: string; // '3 OF A KIND' etc
	minesTilesRevealed?: number; // for mines cashout
	minesCount?: number; // number of mines in the game
	floor?: number; //tower
	difficulty?: any; //tower
	cardsValue?: number;

	// Season context
	seasonJoined?: boolean;
	seasonGrowth?: number;
	seasonFinalRank?: number;
}

const isTrade = sql`${transaction.type} IN ('BUY', 'SELL')`;
const total = sql<string>`COALESCE(SUM(CAST(${transaction.totalBaseCurrencyAmount} AS NUMERIC)), 0)`;

/** Reads each figure at most once per check, and only the figures that are asked for. */
function statReader(userId: number) {
	const cache = new Map<string, Promise<any>>();
	const once = <T>(key: string, load: () => Promise<T>): Promise<T> => {
		if (!cache.has(key)) cache.set(key, load());
		return cache.get(key) as Promise<T>;
	};

	const profile = () =>
		once('profile', async () => {
			const [row] = await db.select().from(user).where(eq(user.id, userId)).limit(1);
			return row;
		});
	const trades = () =>
		once('trades', async () => {
			const [row] = await db
				.select({ count: count(), volume: total })
				.from(transaction)
				.where(and(eq(transaction.userId, userId), isTrade));
			return row;
		});
	const sent = () =>
		once('sent', async () => {
			const [row] = await db
				.select({ people: countDistinct(transaction.recipientUserId), amount: total })
				.from(transaction)
				.where(and(eq(transaction.userId, userId), eq(transaction.type, 'TRANSFER_OUT')));
			return row;
		});
	const rows = (table: PgTable, where: SQL | undefined) => db.$count(table, where);

	const readers: Record<AchievementStat, () => Promise<unknown>> = {
		trades: async () => (await trades()).count,
		volume: async () => (await trades()).volume,
		holdings: () =>
			rows(userPortfolio, and(eq(userPortfolio.userId, userId), gt(userPortfolio.quantity, '0'))),
		dedication: async () => {
			const result = await db.execute(sql`
			WITH daily_buys AS (
				SELECT t.coin_id, DATE(t.timestamp AT TIME ZONE 'UTC') AS buy_date
				FROM "transaction" t
				WHERE t.user_id = ${userId} AND t.type = 'BUY'
				GROUP BY t.coin_id, DATE(t.timestamp AT TIME ZONE 'UTC')
				HAVING SUM(CAST(t.total_base_currency_amount AS NUMERIC)) >= 1000
			),
			coins_with_sells AS (
				SELECT DISTINCT t.coin_id
				FROM "transaction" t
				WHERE t.user_id = ${userId} AND t.type = 'SELL'
			),
			eligible_buys AS (
				SELECT db.coin_id, db.buy_date
				FROM daily_buys db
				LEFT JOIN coins_with_sells cs ON db.coin_id = cs.coin_id
				WHERE cs.coin_id IS NULL
			),
			streaks AS (
				SELECT coin_id,
					buy_date - (ROW_NUMBER() OVER (PARTITION BY coin_id ORDER BY buy_date))::int AS grp
				FROM eligible_buys
			)
			SELECT COALESCE(MAX(cnt), 0) AS best
			FROM (
				SELECT coin_id, COUNT(*) AS cnt
				FROM streaks
				GROUP BY coin_id, grp
			) sub
		`);
			return (result as any)[0]?.best;
		},
		netWorth: async () => {
			const [held] = await db
				.select({
					value: sql<string>`COALESCE(SUM(CAST(${userPortfolio.quantity} AS NUMERIC) * CAST(${coin.currentPrice} AS NUMERIC)), 0)`
				})
				.from(userPortfolio)
				.leftJoin(coin, eq(userPortfolio.coinId, coin.id))
				.where(eq(userPortfolio.userId, userId));
			return Number((await profile()).baseCurrencyBalance) + Number(held.value);
		},
		coinsCreated: () => rows(coin, eq(coin.creatorId, userId)),
		arcadeGames: async () => (await profile()).totalArcadeGamesPlayed,
		arcadeWagered: async () => (await profile()).totalArcadeWagered,
		arcadeStreak: async () => (await profile()).arcadeBestWinStreak,
		arcadeLosses: async () => (await profile()).arcadeLosses,
		arcadeWins: async () => (await profile()).arcadeWins,
		rewardsClaimed: async () => (await profile()).totalRewardsClaimed,
		loginStreak: async () => (await profile()).loginStreak,
		prestige: async () => (await profile()).prestigeLevel,
		betsPlaced: () => rows(predictionBet, eq(predictionBet.userId, userId)),
		betsWon: () =>
			rows(
				predictionBet,
				and(eq(predictionBet.userId, userId), gt(predictionBet.actualWinnings, '0'))
			),
		questionsAsked: () => rows(predictionQuestion, eq(predictionQuestion.creatorId, userId)),
		bioWritten: async () => {
			const bio = (await profile()).bio?.trim();
			return bio && bio !== user.bio.default ? 1 : 0;
		},
		friends: () =>
			rows(
				friendship,
				and(
					or(eq(friendship.requesterId, userId), eq(friendship.addresseeId, userId)),
					eq(friendship.status, 'accepted')
				)
			),
		followers: () => rows(userFollow, eq(userFollow.followingId, userId)),
		comments: () =>
			rows(comment, and(eq(comment.userId, userId), eq(comment.isDeleted, false))),
		recipients: async () => (await sent()).people,
		sent: async () => (await sent()).amount,
		senders: async () => {
			const [row] = await db
				.select({ people: countDistinct(transaction.senderUserId) })
				.from(transaction)
				.where(and(eq(transaction.userId, userId), eq(transaction.type, 'TRANSFER_IN')));
			return row.people;
		},
		cratesOpened: async () => (await profile()).cratesOpened,
		colors: () =>
			rows(
				userInventory,
				and(eq(userInventory.userId, userId), eq(userInventory.itemType, 'namecolor'))
			),
		accountDays: async () =>
			Math.floor((Date.now() - (await profile()).createdAt.getTime()) / 86_400_000),
		seasons: () => rows(seasonParticipant, eq(seasonParticipant.userId, userId)),
		seasonWins: () =>
			rows(seasonTrophy, and(eq(seasonTrophy.userId, userId), eq(seasonTrophy.rank, 1)))
	};

	return (stat: AchievementStat): Promise<number> =>
		once(`stat:${stat}`, async () => Number((await readers[stat]()) ?? 0));
}

export async function checkAndAwardAchievements(
	userId: number,
	categories: string[],
	context: AchievementContext = {}
): Promise<string[]> {
	try {
		const existing = await db
			.select({ achievementId: userAchievement.achievementId })
			.from(userAchievement)
			.where(eq(userAchievement.userId, userId));
		const owned = new Set(existing.map((e) => e.achievementId));
		const readStat = statReader(userId);
		const newlyAwarded: string[] = [];

		for (const def of ACHIEVEMENTS) {
			if (!categories.includes(def.category) || owned.has(def.id)) continue;
			const earned = def.stat
				? (await readStat(def.stat)) >= (def.targetValue ?? 1)
				: await checkEvent(userId, def.id, context);
			if (earned && (await awardAchievement(userId, def.id))) newlyAwarded.push(def.id);
		}

		return newlyAwarded;
	} catch (e) {
		console.error('Achievement check error:', e);
		return [];
	}
}

/** Achievements earned by one action rather than by reaching a total. */
async function checkEvent(
	userId: number,
	achievementId: string,
	ctx: AchievementContext
): Promise<boolean> {
	switch (achievementId) {
		case 'first_buy':
			return ctx.tradeType === 'BUY';

		case 'first_sell':
			return ctx.tradeType === 'SELL';

		case 'dip_buyer':
			return ctx.tradeType === 'BUY' && (ctx.coinChange24h ?? 0) <= -50;

		case 'whale_trade':
			return (ctx.tradeAmount ?? 0) >= 100000;

		case 'yolo':
			return (ctx.tradeAmount ?? 0) >= 50000;

		case 'diamond_hands': {
			const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
			const result = await db.execute(sql`
				WITH running AS (
					SELECT t.coin_id, t.timestamp, t.type,
						SUM(CASE WHEN t.type = 'BUY' THEN t.quantity::numeric
								 WHEN t.type = 'SELL' THEN -t.quantity::numeric
								 ELSE 0 END)
						OVER (PARTITION BY t.coin_id ORDER BY t.timestamp) AS bal
					FROM "transaction" t
					WHERE t.user_id = ${userId}
					AND t.type IN ('BUY', 'SELL')
					AND t.coin_id IN (
						SELECT coin_id FROM "user_portfolio"
						WHERE user_id = ${userId} AND quantity::numeric > 0
					)
				),
				last_zero AS (
					SELECT coin_id, MAX(timestamp) AS zero_time
					FROM running WHERE bal <= 0
					GROUP BY coin_id
				),
				hold_start AS (
					SELECT r.coin_id, MIN(r.timestamp) AS start_time
					FROM running r
					LEFT JOIN last_zero lz ON r.coin_id = lz.coin_id
					WHERE r.type = 'BUY'
					AND r.timestamp > COALESCE(lz.zero_time, '1970-01-01'::timestamptz)
					GROUP BY r.coin_id
				)
				SELECT COUNT(*) AS cnt FROM hold_start
				WHERE start_time <= ${thirtyDaysAgo}
			`);
			return Number(result[0]?.cnt ?? 0) > 0;
		}

		case 'broke': {
			const [tradeCount] = await db
				.select({ cnt: count() })
				.from(transaction)
				.where(and(eq(transaction.userId, userId), sql`${transaction.type} IN ('BUY', 'SELL')`));
			if (Number(tradeCount.cnt) === 0) return false;
			let balance = ctx.newBalance;
			if (balance === undefined) {
				const [u] = await db
					.select({ balance: user.baseCurrencyBalance })
					.from(user)
					.where(eq(user.id, userId));
				balance = u ? Number(u.balance) : Infinity;
			}
			return balance < 1;
		}

		case 'moon_100x': {
			const STARTING_PRICE = 0.000001;
			const targetPrice = STARTING_PRICE * 1000000;
			const [result] = await db
				.select({ cnt: count() })
				.from(coin)
				.where(and(eq(coin.creatorId, userId), gte(coin.currentPrice, targetPrice.toString())));
			return Number(result.cnt) > 0;
		}

		case 'rug_pull': {
			if (ctx.tradeType !== 'SELL' || !ctx.oldPrice || !ctx.newPrice) return false;
			const sellPriceDrop = (ctx.oldPrice - ctx.newPrice) / ctx.oldPrice;
			return sellPriceDrop >= 0.5;
		}

		case 'slots_jackpot':
			return ctx.slotsWinType === '3 OF A KIND';

		case 'mines_15':
			return (ctx.minesTilesRevealed ?? 0) >= 15;

		case 'mines_24':
			return ctx.arcadeWon === true && (ctx.minesCount ?? 0) >= 24;

		case 'mines_21':
			return (
				ctx.arcadeWon === true && (ctx.minesTilesRevealed ?? 0) >= 22 && (ctx.minesCount ?? 0) === 3
			);

		case 'tower_god':
			return (
				ctx.arcadeWon === true &&
				ctx.floor == 10 &&
				(ctx.difficulty as any) == 'hard' &&
				(ctx.arcadeWager ?? 0) >= 10
			);

		case 'blackjack_21':
			return ctx.arcadeWon === true && (ctx.cardsValue ?? 0) == 21;

		case 'risk_biscuit':
			return ctx.arcadeWon === true && (ctx.arcadeWager ?? 0) >= 25000;

		case 'top_rugpuller': {
			const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
			const topRugpullers = await db
				.select({
					userId: transaction.userId,
					netExtraction: sql<string>`
						SUM(CASE WHEN ${transaction.type} = 'SELL' THEN CAST(${transaction.totalBaseCurrencyAmount} AS NUMERIC) ELSE 0 END) -
						SUM(CASE WHEN ${transaction.type} = 'BUY' THEN CAST(${transaction.totalBaseCurrencyAmount} AS NUMERIC) ELSE 0 END)
					`
				})
				.from(transaction)
				.where(
					and(gte(transaction.timestamp, oneDayAgo), sql`${transaction.type} IN ('BUY', 'SELL')`)
				)
				.groupBy(transaction.userId)
				.orderBy(
					sql`SUM(CASE WHEN ${transaction.type} = 'SELL' THEN CAST(${transaction.totalBaseCurrencyAmount} AS NUMERIC) ELSE 0 END) - SUM(CASE WHEN ${transaction.type} = 'BUY' THEN CAST(${transaction.totalBaseCurrencyAmount} AS NUMERIC) ELSE 0 END) DESC`
				)
				.limit(1);

			if (topRugpullers.length === 0) return false;
			return topRugpullers[0].userId === userId && Number(topRugpullers[0].netExtraction) > 0;
		}

		case 'all_in': {
			if (ctx.tradeType !== 'BUY' || !ctx.tradeAmount || ctx.newBalance === undefined) return false;
			const preTradeBalance = ctx.newBalance + ctx.tradeAmount;
			return preTradeBalance > 0 && ctx.tradeAmount / preTradeBalance >= 0.95;
		}

		case 'season_double':
			return (ctx.seasonGrowth ?? 0) >= 2;

		case 'season_10x':
			return (ctx.seasonGrowth ?? 0) >= 10;

		case 'season_100x':
			return (ctx.seasonGrowth ?? 0) >= 100;

		case 'season_podium':
			return (ctx.seasonFinalRank ?? Infinity) <= 3;

		case 'season_champion':
			return ctx.seasonFinalRank === 1;

		case 'season_underdog':
			return (ctx.seasonFinalRank ?? Infinity) <= 10;

		default:
			return false;
	}
}

async function awardAchievement(userId: number, achievementId: string): Promise<boolean> {
	const def = ACHIEVEMENTS_MAP[achievementId];
	if (!def) return false;

	try {
		const result = await db
			.insert(userAchievement)
			.values({ userId, achievementId, claimed: false })
			.onConflictDoNothing({ target: [userAchievement.userId, userAchievement.achievementId] })
			.returning({ id: userAchievement.id });

		if (result.length === 0) return false;

		await createNotification(
			userId.toString(),
			'SYSTEM',
			`Achievement Unlocked: ${def.name}`,
			`${def.description}`,
			'/achievements',
			{ achievementIcon: def.icon }
		);

		return true;
	} catch (e) {
		console.error(`Failed to award achievement ${achievementId} to user ${userId}:`, e);
		return false;
	}
}

export interface ClaimResult {
	count: number;
	cashReward: number;
	gemReward: number;
	crates: { tier: CrateTierId; reward: CrateReward }[];
}

/** Claims one achievement, or every unlocked one when no id is given. */
export async function claimAchievements(
	userId: number,
	achievementId?: string
): Promise<ClaimResult> {
	const result = await db.transaction(async (tx) => {
		// Same lock order as the shop, so a claim and a purchase cannot deadlock
		await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for('update');

		const claimed = await tx
			.update(userAchievement)
			.set({ claimed: true })
			.where(
				and(
					eq(userAchievement.userId, userId),
					eq(userAchievement.claimed, false),
					achievementId ? eq(userAchievement.achievementId, achievementId) : undefined
				)
			)
			.returning({ id: userAchievement.achievementId });
		const defs = claimed
			.map((row) => ACHIEVEMENTS_MAP[row.id])
			.filter((def): def is AchievementDef => !!def);

		const cashReward = defs.reduce((sum, def) => sum + def.cashReward, 0);
		const gemReward = defs.reduce((sum, def) => sum + def.gemReward, 0);
		if (cashReward > 0 || gemReward > 0) {
			await tx
				.update(user)
				.set({
					baseCurrencyBalance: sql`${user.baseCurrencyBalance} + ${cashReward}`,
					gems: sql`${user.gems} + ${gemReward}`,
					updatedAt: new Date()
				})
				.where(eq(user.id, userId));
		}

		const crates: ClaimResult['crates'] = [];
		for (const def of defs) {
			if (!def.crateReward) continue;
			crates.push({ tier: def.crateReward, reward: await openCrate(tx, userId, def.crateReward) });
		}
		return { count: claimed.length, cashReward, gemReward, crates };
	});

	if (result.crates.length > 0) checkAndAwardAchievements(userId, ['shop']);
	return result;
}

export async function getAchievementProgress(userId: number): Promise<Record<string, number>> {
	const readStat = statReader(userId);
	const entries = await Promise.all(
		ACHIEVEMENTS.filter((def) => def.stat).map(async (def) => [def.id, await readStat(def.stat!)])
	);
	return Object.fromEntries(entries);
}
