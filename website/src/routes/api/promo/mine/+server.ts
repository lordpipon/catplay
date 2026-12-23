import { auth } from '$lib/auth';
import { error, json } from '@sveltejs/kit';
import { randomInt } from 'node:crypto';
import { and, desc, eq, gt, sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { coin, promoCode, user, userPortfolio } from '$lib/server/db/schema';
import { usesOf } from '$lib/server/player-promo';
import { hasFlag } from '$lib/data/flags';
import { PLAYER_PROMO } from '$lib/data/player-promo';
import type { RequestHandler } from './$types';

// No 0/O or 1/I/L, so a code can be read aloud or copied by hand.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => {
	const part = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
	return `CAT-${part()}-${part()}`;
};

async function requireUser(request: Request) {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session?.user) throw error(401, 'Not authenticated');
	return Number(session.user.id);
}

const refuse = (message: string) => json({ error: message }, { status: 400 });

export const GET: RequestHandler = async ({ request }) => {
	const userId = await requireUser(request);
	const rows = await db
		.select({
			id: promoCode.id,
			code: promoCode.code,
			rewardAmount: promoCode.rewardAmount,
			coinSymbol: coin.symbol,
			maxUses: promoCode.maxUses,
			isActive: promoCode.isActive,
			expiresAt: promoCode.expiresAt,
			usedCount: usesOf
		})
		.from(promoCode)
		.leftJoin(coin, eq(coin.id, promoCode.coinId))
		.where(and(eq(promoCode.createdBy, userId), eq(promoCode.fundedByCreator, true)))
		.orderBy(desc(promoCode.id));
	return json({ codes: rows.map((row) => ({ ...row, rewardAmount: Number(row.rewardAmount) })) });
};

export const POST: RequestHandler = async ({ request }) => {
	const userId = await requireUser(request);
	const { type, amount, coinSymbol, maxUses, validHours } = await request.json();

	if (type !== 'CASH' && type !== 'COIN') return refuse('Invalid amount');
	if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
		return refuse('Invalid amount');
	}
	if (amount > Number.MAX_SAFE_INTEGER) return refuse('Amount too large');
	if (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > PLAYER_PROMO.MAX_USES) {
		return refuse('Number of uses must be between 1 and 1,000');
	}
	if (!PLAYER_PROMO.VALID_HOURS.includes(validHours)) return refuse('Invalid expiration');
	// Rounded down, so "max" never asks for more than the balance.
	const scale = type === 'CASH' ? 100 : 1e8;
	const reward =
		amount * scale < Number.MAX_SAFE_INTEGER ? Math.floor(amount * scale + 1e-6) / scale : amount;

	return await db.transaction(async (tx) => {
		// The lock also keeps parallel requests from passing the active-code limit.
		const [creator] = await tx
			.select({ flags: user.flags, balance: user.baseCurrencyBalance })
			.from(user)
			.where(eq(user.id, userId))
			.for('update')
			.limit(1);
		if (!creator) throw error(404, 'User not found');
		if (hasFlag(creator.flags, 'NO_PROMOCODES', 'NO_TRANSFER')) {
			return refuse('You are not allowed to use promo codes');
		}

		const [{ active }] = await tx
			.select({ active: sql<number>`COUNT(*)`.mapWith(Number) })
			.from(promoCode)
			.where(
				and(
					eq(promoCode.createdBy, userId),
					eq(promoCode.fundedByCreator, true),
					eq(promoCode.isActive, true),
					gt(promoCode.expiresAt, new Date()),
					sql`${usesOf} < ${promoCode.maxUses}`
				)
			);
		if (active >= PLAYER_PROMO.MAX_ACTIVE_CODES) {
			return refuse(`You can have at most ${PLAYER_PROMO.MAX_ACTIVE_CODES} active promo codes`);
		}

		let coinId: number | null = null;
		let value = reward;
		if (type === 'COIN') {
			const [holding] = await tx
				.select({
					id: coin.id,
					price: coin.currentPrice,
					isListed: coin.isListed,
					quantity: userPortfolio.quantity
				})
				.from(userPortfolio)
				.innerJoin(coin, eq(coin.id, userPortfolio.coinId))
				.where(
					and(
						eq(userPortfolio.userId, userId),
						eq(coin.symbol, String(coinSymbol ?? '').toUpperCase())
					)
				)
				.limit(1);
			if (!holding || Number(holding.quantity) < reward) return refuse('Insufficient coins');
			if (!holding.isListed) return refuse('This coin is delisted and cannot be traded');
			coinId = holding.id;
			value = reward * Number(holding.price);
		} else if (Number(creator.balance) < reward) {
			return refuse('Insufficient funds');
		}
		if (value < PLAYER_PROMO.MIN_VALUE) {
			return refuse('Each redemption must be worth at least $10.00');
		}

		const [created] = await tx
			.insert(promoCode)
			.values({
				code: newCode(),
				rewardAmount: reward.toFixed(8),
				rewardType: type === 'COIN' ? 'COIN' : 'BASE_CURRENCY',
				maxUses,
				createdBy: userId,
				fundedByCreator: true,
				coinId,
				expiresAt: new Date(Date.now() + validHours * 60 * 60 * 1000)
			})
			.returning({ id: promoCode.id, code: promoCode.code });
		return json({ success: true, ...created });
	});
};

/** Turns a code off. Kept rather than deleted, because its redemptions refer to it. */
export const DELETE: RequestHandler = async ({ request }) => {
	const userId = await requireUser(request);
	const { id } = await request.json();
	if (!Number.isInteger(id)) return refuse('Invalid promo code');
	const [code] = await db
		.update(promoCode)
		.set({ isActive: false })
		.where(
			and(
				eq(promoCode.id, id),
				eq(promoCode.createdBy, userId),
				eq(promoCode.fundedByCreator, true)
			)
		)
		.returning({ id: promoCode.id });
	return code ? json({ success: true }) : refuse('Invalid promo code');
};
