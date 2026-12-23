import { json } from '@sveltejs/kit';
import { and, asc, eq, gte, inArray, sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { coin, promoCodeRedemption, transaction, user, userPortfolio } from '$lib/server/db/schema';
import { createNotification } from '$lib/server/notification';
import { redis } from '$lib/server/redis';
import { hasFlag } from '$lib/data/flags';
import { formatValue } from '$lib/utils';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export interface PlayerCode {
	id: number;
	code: string;
	rewardAmount: string;
	rewardType: 'BASE_CURRENCY' | 'GEMS' | 'COIN';
	createdBy: number | null;
	coinId: number | null;
}

const OUT_OF_FUNDS = 'This code is out of funds right now. Try again later.';
const refuse = (message: string) => ({
	response: json({ error: message }, { status: 400 }),
	afterCommit: undefined
});

export function describeReward(amount: number, symbol?: string | null): string {
	return symbol ? `${Number(amount.toFixed(8))} *${symbol}` : formatValue(amount);
}

/**
 * Pays out one redemption of a player-made code: moves the reward from the
 * creator to the redeemer and logs it as a transfer on both sides. The caller
 * has locked the code and checked its limit, so every refusal here comes before
 * the first write. Notifications go in `afterCommit`.
 */
export async function redeemPlayerCode(tx: Tx, code: PlayerCode, redeemerId: number) {
	if (code.createdBy === redeemerId) return refuse('You cannot redeem your own promo code');
	if (code.createdBy === null) return refuse('This promo code is no longer active');
	const creatorId = code.createdBy;

	// Locked in id order, so two players redeeming each other's codes cannot deadlock.
	const people = await tx
		.select({
			id: user.id,
			username: user.username,
			image: user.image,
			flags: user.flags,
			isBanned: user.isBanned,
			balance: user.baseCurrencyBalance
		})
		.from(user)
		.where(inArray(user.id, [creatorId, redeemerId]))
		.orderBy(asc(user.id))
		.for('update');
	const creator = people.find((person) => person.id === creatorId);
	const redeemer = people.find((person) => person.id === redeemerId);
	if (!creator || !redeemer) return refuse('User not found');
	if (hasFlag(redeemer.flags, 'NO_PROMOCODES')) {
		return refuse('You are not allowed to use promo codes');
	}
	if (creator.isBanned || hasFlag(creator.flags, 'NO_PROMOCODES', 'NO_TRANSFER')) {
		return refuse('This promo code is no longer active');
	}

	const amount = Number(code.rewardAmount);
	const now = new Date();
	let shared: {
		id: number;
		symbol: string;
		name: string;
		icon: string | null;
		price: number;
	} | null = null;
	let ledgerCoinId: number;

	if (code.rewardType === 'COIN') {
		const [row] = code.coinId
			? await tx.select().from(coin).where(eq(coin.id, code.coinId)).limit(1)
			: [];
		if (!row) return refuse('This promo code is no longer active');
		if (!row.isListed) return refuse('This coin is delisted and cannot be traded');
		shared = {
			id: row.id,
			symbol: row.symbol,
			name: row.name,
			icon: row.icon,
			price: Number(row.currentPrice)
		};
		ledgerCoinId = row.id;

		// The condition is what refuses the redemption when the creator is short.
		const [left] = await tx
			.update(userPortfolio)
			.set({ quantity: sql`${userPortfolio.quantity} - ${code.rewardAmount}`, updatedAt: now })
			.where(
				and(
					eq(userPortfolio.userId, creatorId),
					eq(userPortfolio.coinId, row.id),
					gte(userPortfolio.quantity, code.rewardAmount)
				)
			)
			.returning({ quantity: userPortfolio.quantity });
		if (!left) return refuse(OUT_OF_FUNDS);
		if (Number(left.quantity) <= 0.000001) {
			await tx
				.delete(userPortfolio)
				.where(and(eq(userPortfolio.userId, creatorId), eq(userPortfolio.coinId, row.id)));
		}
		await tx
			.insert(userPortfolio)
			.values({ userId: redeemerId, coinId: row.id, quantity: code.rewardAmount })
			.onConflictDoUpdate({
				target: [userPortfolio.userId, userPortfolio.coinId],
				set: { quantity: sql`${userPortfolio.quantity} + ${code.rewardAmount}`, updatedAt: now }
			});
	} else {
		if (Number(creator.balance) < amount) return refuse(OUT_OF_FUNDS);
		// Cash rows in the ledger still need a coin, as in /api/transfer.
		const [ledgerCoin] = await tx
			.select({ id: coin.id })
			.from(coin)
			.orderBy(sql`${coin.symbol} = 'BTC' DESC`, asc(coin.id))
			.limit(1);
		if (!ledgerCoin) return refuse('Coin not found');
		ledgerCoinId = ledgerCoin.id;

		await tx
			.update(user)
			.set({
				baseCurrencyBalance: sql`${user.baseCurrencyBalance} - ${code.rewardAmount}`,
				updatedAt: now
			})
			.where(eq(user.id, creatorId));
		await tx
			.update(user)
			.set({
				baseCurrencyBalance: sql`${user.baseCurrencyBalance} + ${code.rewardAmount}`,
				updatedAt: now
			})
			.where(eq(user.id, redeemerId));
	}

	const value = shared ? amount * shared.price : amount;
	const entry = {
		coinId: ledgerCoinId,
		quantity: shared ? code.rewardAmount : '0',
		pricePerCoin: shared ? shared.price.toFixed(8) : '1',
		totalBaseCurrencyAmount: value.toFixed(8),
		timestamp: now,
		senderUserId: creatorId,
		recipientUserId: redeemerId,
		viaPromo: true
	};
	await tx.insert(transaction).values([
		{ ...entry, userId: creatorId, type: 'TRANSFER_OUT' as const },
		{ ...entry, userId: redeemerId, type: 'TRANSFER_IN' as const }
	]);
	await tx.insert(promoCodeRedemption).values({
		userId: redeemerId,
		promoCodeId: code.id,
		rewardAmount: code.rewardAmount,
		rewardType: code.rewardType
	});

	const reward = describeReward(amount, shared?.symbol);
	return {
		response: json({
			success: true,
			message: `You got ${reward} from @${creator.username}!`,
			rewardAmount: amount,
			rewardType: code.rewardType,
			coinSymbol: shared?.symbol ?? null,
			code: code.code
		}),
		afterCommit: () => {
			createNotification(
				creatorId.toString(),
				'TRANSFER',
				'Promo code redeemed!',
				`@${redeemer.username} redeemed ${reward} from your promo code`,
				`/user/${redeemerId}`
			).catch(console.error);
			redis
				.publish(
					'trades:all',
					JSON.stringify({
						type: 'all-trades',
						data: {
							type: 'TRANSFER_IN',
							username: redeemer.username,
							userImage: redeemer.image,
							amount: shared ? amount : 0,
							coinSymbol: shared?.symbol ?? '$',
							coinName: shared?.name ?? 'Cash',
							coinIcon: shared?.icon ?? null,
							totalValue: value,
							price: shared?.price ?? 1,
							timestamp: now.getTime(),
							userId: redeemerId.toString(),
							viaPromo: true,
							promoCreator: creator.username
						}
					})
				)
				.catch(console.error);
		}
	};
}

export const usesOf =
	sql<number>`(SELECT COUNT(*) FROM ${promoCodeRedemption} WHERE ${promoCodeRedemption.promoCodeId} = "promo_code"."id")`.mapWith(
		Number
	);
