import { auth } from '$lib/auth';
import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { eq, sql } from 'drizzle-orm';
import { json, error } from '@sveltejs/kit';
import { CRATE_TIERS } from '$lib/data/shop-catalog';
import type { CrateTierId } from '$lib/data/shop-catalog';
import type { RequestHandler } from './$types';
import { checkAndAwardAchievements } from '$lib/server/achievements';
import { openCrate } from '$lib/server/crates';

export const POST: RequestHandler = async ({ request }) => {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session?.user) throw error(401, 'Unauthorized');

	const userId = Number(session.user.id);
	const { tier: tierId = 'standard' } = (await request.json()) as { tier?: string };

	if (!Object.hasOwn(CRATE_TIERS, tierId)) {
		return json({ error: 'Invalid crate tier' }, { status: 400 });
	}
	const tier = CRATE_TIERS[tierId as CrateTierId];

	const result = await db.transaction(async (tx) => {
		const [userData] = await tx
			.select({ gems: user.gems })
			.from(user)
			.where(eq(user.id, userId))
			.for('update')
			.limit(1);

		if (!userData) throw new Error('User not found');
		if (userData.gems < tier.cost) {
			return { error: `Not enough Gems. Need ${tier.cost} Gems to open.` };
		}

		await tx
			.update(user)
			.set({ gems: sql`${user.gems} - ${tier.cost}` })
			.where(eq(user.id, userId));

		return {
			reward: await openCrate(tx, userId, tier.id),
			newGems: userData.gems - tier.cost
		};
	});

	if ('error' in result) {
		return json({ error: result.error }, { status: 400 });
	}

	checkAndAwardAchievements(userId, ['shop']);

	return json(result);
};
