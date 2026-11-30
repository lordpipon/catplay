import { db } from '$lib/server/db';
import { battlepassSeason, battlepassTier } from '$lib/server/db/schema';
import { desc, eq } from 'drizzle-orm';

export const BATTLEPASS_LENGTH_MS = 90 * 24 * 60 * 60 * 1000;

/**
 * Keeps exactly one active Battlepass season. When the active season expires,
 * it is archived and a fresh 90-day season is created with a copy of the most
 * recent tier layout. Progress is keyed by season, so users start at zero.
 */
export async function rolloverBattlepass() {
	try {
		const now = new Date();
		const [active] = await db
			.select()
			.from(battlepassSeason)
			.where(eq(battlepassSeason.isActive, true))
			.orderBy(desc(battlepassSeason.id))
			.limit(1);

		if (active && new Date(active.endsAt).getTime() > now.getTime()) return;

		const [source] = active
			? [active]
			: await db
					.select()
					.from(battlepassSeason)
					.orderBy(desc(battlepassSeason.id))
					.limit(1);

		await db.transaction(async (tx) => {
			if (active) {
				await tx
					.update(battlepassSeason)
					.set({ isActive: false })
					.where(eq(battlepassSeason.id, active.id));
			}

			const [created] = await tx
				.insert(battlepassSeason)
				.values({
					name: 'Battlepass',
					description: null,
					startsAt: now,
					endsAt: new Date(now.getTime() + BATTLEPASS_LENGTH_MS),
					isActive: true
				})
				.returning();

			if (!created) return;

			const sourceTiers = source
				? await tx
						.select()
						.from(battlepassTier)
						.where(eq(battlepassTier.seasonId, source.id))
				: [];

			if (sourceTiers.length > 0) {
				await tx
					.insert(battlepassTier)
					.values(
						sourceTiers.map((tier) => ({
							seasonId: created.id,
							level: tier.level,
							tier: tier.tier,
							taskDescription: tier.taskDescription,
							taskType: tier.taskType,
							taskTarget: tier.taskTarget,
							rewardType: tier.rewardType,
							rewardAmount: tier.rewardAmount,
							rewardLabel: tier.rewardLabel
						}))
					)
					.onConflictDoNothing();
			}

			console.log(
				`🎟️ Rolled Battlepass season ${source?.id ?? 'none'} into ${created.id} (90 days)`
			);
		});
	} catch (error) {
		console.error('Battlepass rollover failed:', error);
	}
}
