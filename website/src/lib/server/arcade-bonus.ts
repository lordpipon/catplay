import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { hasFlag } from '$lib/data/flags';

/**
 * VIP perk: 2% extra on arcade winnings.
 * Returns 1 for regular users so existing payout math stays unchanged.
 */
export async function getArcadeWinMultiplier(userId: number | string): Promise<number> {
	const id = Number(userId);
	if (!Number.isFinite(id)) return 1;

	const [record] = await db
		.select({ flags: user.flags })
		.from(user)
		.where(eq(user.id, id))
		.limit(1);

	return hasFlag(record?.flags, 'IS_VIP') ? 1.02 : 1;
}

export async function applyArcadeWinBonus(
	userId: number | string,
	amount: number
): Promise<number> {
	const value = Number(amount);
	if (!Number.isFinite(value) || value <= 0) return 0;
	const boosted = value * (await getArcadeWinMultiplier(userId));
	return Math.round(boosted * 100000000) / 100000000;
}
