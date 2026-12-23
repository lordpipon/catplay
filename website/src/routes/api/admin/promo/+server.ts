import { auth } from '$lib/auth';
import { error, json } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { coin, promoCode, promoCodeRedemption, user } from '$lib/server/db/schema';
import { and, eq, count, desc, ilike, or } from 'drizzle-orm';
import { usesOf } from '$lib/server/player-promo';
import { writeAdminLog } from '$lib/server/admin-log';
import type { RequestHandler } from './$types';
import { hasFlag } from '$lib/data/flags';

export const POST: RequestHandler = async ({ request }) => {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session?.user) {
		throw error(403, 'Admin access required');
	}
	const [currentUser] = await db
		.select({ flags: user.flags })
		.from(user)
		.where(eq(user.id, Number(session.user.id)))
		.limit(1);
	if (!hasFlag(currentUser.flags, 'IS_ADMIN', 'IS_HEAD_ADMIN'))
		throw error(403, 'Admin access required');

	const { code, description, rewardAmount, rewardType, maxUses, expiresAt, isSecret } =
		await request.json();

	if (!code || !rewardAmount || !rewardType) {
		return json({ error: 'Code, reward amount, and reward type are required' }, { status: 400 });
	}
	if (rewardAmount > 1_000_000 && rewardType === 'BASE_CURRENCY') {
		return json(
			{ error: "You can't create a promocode that gives more than $1 million per use." },
			{ status: 400 }
		);
	}
	if (rewardAmount > 1_000_000 && rewardType === 'GEMS') {
		return json(
			{ error: "You can't create a promocode that gives more than 1 million gems per use." },
			{ status: 400 }
		);
	}

	const normalizedCode = code.trim().toUpperCase();
	const userId = Number(session.user.id);

	const [existingCode] = await db
		.select({ id: promoCode.id })
		.from(promoCode)
		.where(eq(promoCode.code, normalizedCode))
		.limit(1);

	if (existingCode) {
		return json({ error: 'Promo code already exists' }, { status: 400 });
	}

	const [newPromoCode] = await db
		.insert(promoCode)
		.values({
			code: normalizedCode,
			description: description || null,
			rewardAmount: Number(rewardAmount).toFixed(8),
			rewardType: rewardType, // Save the reward type
			maxUses: maxUses || null,
			isSecret: Boolean(isSecret),
			expiresAt: expiresAt ? new Date(expiresAt) : null,
			createdBy: userId
		})
		.returning();

	if (!isSecret) {
		writeAdminLog(
			userId,
			'PROMO_CREATE',
			null,
			`Code: ${normalizedCode}, Amount: ${rewardAmount}, Type: ${rewardType}`
		);
	}

	return json({
		success: true,
		promoCode: {
			id: newPromoCode.id,
			code: newPromoCode.code,
			description: newPromoCode.description,
			rewardAmount: Number(newPromoCode.rewardAmount),
			rewardType: newPromoCode.rewardType,
			maxUses: newPromoCode.maxUses,
			expiresAt: newPromoCode.expiresAt
		}
	});
};

export const DELETE: RequestHandler = async ({ request }) => {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session?.user) {
		throw error(403, 'Head Admin access required');
	}
	const [currentUser] = await db
		.select({ flags: user.flags })
		.from(user)
		.where(eq(user.id, Number(session.user.id)))
		.limit(1);
	if (!hasFlag(currentUser.flags, 'IS_HEAD_ADMIN')) throw error(403, 'Head Admin access required');

	const { id } = await request.json();
	if (!id) return json({ error: 'Promo code ID is required' }, { status: 400 });

	const [target] = await db
		.select({
			id: promoCode.id,
			code: promoCode.code,
			createdBy: promoCode.createdBy,
			fundedByCreator: promoCode.fundedByCreator
		})
		.from(promoCode)
		.where(eq(promoCode.id, id))
		.limit(1);

	if (!target) throw error(404, 'Promo code not found');

	// Player codes moved real balances, so they are turned off and their redemptions kept.
	if (target.fundedByCreator) {
		await db.update(promoCode).set({ isActive: false }).where(eq(promoCode.id, target.id));
		writeAdminLog(
			Number(session.user.id),
			'PROMO_DELETE',
			target.createdBy,
			`Turned off player code: ${target.code}`
		);
		return json({ success: true });
	}

	await db.delete(promoCodeRedemption).where(eq(promoCodeRedemption.promoCodeId, id));
	await db.delete(promoCode).where(eq(promoCode.id, id));

	writeAdminLog(Number(session.user.id), 'PROMO_DELETE', null, `Code: ${target.code}`);

	return json({ success: true });
};

const PLAYER_CODES_SHOWN = 100;

/** Newest codes made by players, optionally only those whose code or creator matches. */
async function listPlayerCodes(search: string) {
	const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
	const rows = await db
		.select({
			id: promoCode.id,
			code: promoCode.code,
			rewardAmount: promoCode.rewardAmount,
			rewardType: promoCode.rewardType,
			coinSymbol: coin.symbol,
			maxUses: promoCode.maxUses,
			isActive: promoCode.isActive,
			createdAt: promoCode.createdAt,
			expiresAt: promoCode.expiresAt,
			creator: user.username,
			usedCount: usesOf
		})
		.from(promoCode)
		.leftJoin(user, eq(user.id, promoCode.createdBy))
		.leftJoin(coin, eq(coin.id, promoCode.coinId))
		.where(
			and(
				eq(promoCode.fundedByCreator, true),
				search ? or(ilike(promoCode.code, pattern), ilike(user.username, pattern)) : undefined
			)
		)
		.orderBy(desc(promoCode.id))
		.limit(PLAYER_CODES_SHOWN);
	return rows.map((row) => ({ ...row, rewardAmount: Number(row.rewardAmount) }));
}

export const GET: RequestHandler = async ({ request, url }) => {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session?.user) {
		throw error(403, 'Admin access required');
	}
	const [currentUser] = await db
		.select({ flags: user.flags })
		.from(user)
		.where(eq(user.id, Number(session.user.id)))
		.limit(1);
	if (!hasFlag(currentUser.flags, 'IS_ADMIN', 'IS_HEAD_ADMIN'))
		throw error(403, 'Admin access required');

	if (url.searchParams.get('madeBy') === 'players') {
		const search = (url.searchParams.get('search') ?? '').trim().replace(/^@/, '').slice(0, 50);
		return json({ codes: await listPlayerCodes(search) });
	}

	const rows = await db
		.select({
			id: promoCode.id,
			code: promoCode.code,
			description: promoCode.description,
			rewardAmount: promoCode.rewardAmount,
			rewardType: promoCode.rewardType,
			maxUses: promoCode.maxUses,
			isActive: promoCode.isActive,
			createdAt: promoCode.createdAt,
			expiresAt: promoCode.expiresAt,
			usedCount: count(promoCodeRedemption.id).as('usedCount'),
			...(hasFlag(currentUser.flags, 'IS_HEAD_ADMIN') ? { isSecret: promoCode.isSecret } : {})
		})
		.from(promoCode)
		.leftJoin(promoCodeRedemption, eq(promoCode.id, promoCodeRedemption.promoCodeId))
		.where(
			and(
				eq(promoCode.fundedByCreator, false),
				hasFlag(currentUser.flags, 'IS_HEAD_ADMIN') ? undefined : eq(promoCode.isSecret, false)
			)
		)
		.groupBy(promoCode.id);

	return json({
		codes: rows.map((pc) => ({
			...pc,
			rewardAmount: Number(pc.rewardAmount)
		}))
	});
};
