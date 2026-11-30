import { auth } from '$lib/auth';
import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import {
	user, battlepassSeason, battlepassTier, battlepassProgress
} from '$lib/server/db/schema';
import { eq, and, lt, sql } from 'drizzle-orm';
import { hasFlag } from '$lib/data/flags';
import { getActivityCounts as getRawCounts } from '$lib/server/activity';
import type { RequestHandler } from './$types';
import { createNotification } from '$lib/server/notification';

// Delta = current - baseline (what was earned SINCE joining the battlepass)
function getDeltaCounts(raw: Record<string, number>, progress: any) {
	return {
		trades: Math.max(0, raw.trades - (progress.baselineTrades ?? 0)),
		arcade_games: Math.max(0, raw.arcade_games - (progress.baselineArcade ?? 0))
	};
}

// Merged counts map sent to the client: delta for repeatable activities, lifetime for milestones
function getMergedCounts(raw: Record<string, number>, progress: any) {
	const delta = getDeltaCounts(raw, progress);
	return { ...raw, ...delta };
}

function isTierComplete(tier: { taskType: string; taskTarget: number }, counts: Record<string, number>): boolean {
	if (tier.taskType === 'manual') return false;
	return (counts[tier.taskType] ?? 0) >= tier.taskTarget;
}

function getCountsForVerification(raw: Record<string, number>, progress: any) {
	return getMergedCounts(raw, progress);
}

function parseClaimed(value: string | null | undefined): number[] {
	try {
		const parsed = JSON.parse(value || '[]');
		return Array.isArray(parsed) ? parsed.map(Number).filter(Number.isInteger) : [];
	} catch {
		return [];
	}
}

export const GET: RequestHandler = async ({ request }) => {
	const session = await auth.api.getSession({ headers: request.headers });

	const [season] = await db.select().from(battlepassSeason)
		.where(eq(battlepassSeason.isActive, true)).limit(1);
	if (!season) return json({ season: null, tiers: [], progress: null, isVip: false, counts: {} });

	const tiers = await db.select().from(battlepassTier)
		.where(eq(battlepassTier.seasonId, season.id))
		.orderBy(battlepassTier.level, battlepassTier.tier);

	if (!session?.user) return json({ season, tiers, progress: null, isVip: false, counts: {} });

	const userId = Number(session.user.id);
	const [userData] = await db.select({
		flags: user.flags,
		totalArcadeGamesPlayed: user.totalArcadeGamesPlayed,
		loginStreak: user.loginStreak,
		gems: user.gems,
		baseCurrencyBalance: user.baseCurrencyBalance
	}).from(user).where(eq(user.id, userId)).limit(1);

	const isVip = hasFlag(userData?.flags, 'IS_VIP');
	const raw = await getRawCounts(userId, userData);

	// Get or create progress — record baseline on first join
	let [progress] = await db.select().from(battlepassProgress)
		.where(and(eq(battlepassProgress.userId, userId), eq(battlepassProgress.seasonId, season.id)))
		.limit(1);

	if (!progress) {
		// Snapshot current activity as baseline so they start from 0
		[progress] = await db.insert(battlepassProgress).values({
			userId,
			seasonId: season.id,
			level: 0,
			xp: 0,
			claimedTiers: '[]',
			baselineTrades: raw.trades,
			baselineArcade: raw.arcade_games,
			baselineStreak: 0
		}).returning();
	}

	const delta = getMergedCounts(raw, progress);

	// Level = highest consecutive free-tier reward claimed. No early unlocks:
	// level 3 cannot be reached until level 2 has been claimed first.
	const freeTiers = tiers.filter(t => t.tier === 'free').sort((a, b) => a.level - b.level);
	const claimedIds = parseClaimed(progress.claimedTiers);
	let computedLevel = 0;
	for (const tier of freeTiers) {
		if (claimedIds.includes(tier.id)) {
			computedLevel = tier.level;
		} else {
			break;
		}
	}

	const previousLevel = progress.level;
	if (computedLevel !== previousLevel) {
		// Persist progress first. A notification failure must never roll back
		// the level the user just earned.
		[progress] = await db.update(battlepassProgress)
			.set({ level: computedLevel, xp: computedLevel * 100 })
			.where(and(eq(battlepassProgress.userId, userId), eq(battlepassProgress.seasonId, season.id)))
			.returning();
		if (computedLevel > previousLevel) {
			try {
				await createNotification(
					session.user.id.toString(),
					'BATTLEPASS',
					`Battlepass Level ${computedLevel}!`,
					`You reached Level ${computedLevel}. New rewards are ready to claim!`,
					'/battlepass'
				);
			} catch (e) {
				console.error('Battlepass level notification failed:', e);
			}
		}
	}

	return json({ season, tiers, progress, isVip, counts: delta });
};

export const POST: RequestHandler = async ({ request }) => {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session?.user) return json({ error: 'Not authenticated' }, { status: 401 });
	const userId = Number(session.user.id);

	const body = await request.json().catch(() => ({}));
	const action = body.action;
	const tierId = Number(body.tierId);

	if (action === 'claim') {
		if (!Number.isInteger(tierId)) return json({ error: 'Invalid claim request' }, { status: 400 });

		const [tier] = await db.select().from(battlepassTier).where(eq(battlepassTier.id, tierId)).limit(1);
		if (!tier) return json({ error: 'Tier not found' }, { status: 404 });

		const [userData] = await db.select({
			flags: user.flags, gems: user.gems, baseCurrencyBalance: user.baseCurrencyBalance,
			totalArcadeGamesPlayed: user.totalArcadeGamesPlayed, loginStreak: user.loginStreak
		}).from(user).where(eq(user.id, userId)).limit(1);

		const isVip = hasFlag(userData.flags, 'IS_VIP');
		if (tier.tier === 'premium' && !isVip)
			return json({ error: 'VIP required for premium rewards' }, { status: 403 });

		const [season] = await db.select().from(battlepassSeason)
			.where(eq(battlepassSeason.id, tier.seasonId)).limit(1);
		if (!season?.isActive) return json({ error: 'Season not active' }, { status: 400 });

		let [progress] = await db.select().from(battlepassProgress)
			.where(and(eq(battlepassProgress.userId, userId), eq(battlepassProgress.seasonId, tier.seasonId)))
			.limit(1);

		// A claim should still work if the user opened the page in an old tab or
		// their progress row was removed. Create it with the same baselines GET uses.
		if (!progress) {
			const raw = await getRawCounts(userId, userData);
			[progress] = await db.insert(battlepassProgress).values({
				userId,
				seasonId: tier.seasonId,
				level: 0,
				xp: 0,
				claimedTiers: '[]',
				baselineTrades: raw.trades,
				baselineArcade: raw.arcade_games,
				baselineStreak: 0
			}).onConflictDoNothing().returning();
			if (!progress) {
				[progress] = await db.select().from(battlepassProgress)
					.where(and(eq(battlepassProgress.userId, userId), eq(battlepassProgress.seasonId, tier.seasonId)))
					.limit(1);
			}
		}

		// Verify task completed
		if (tier.taskType !== 'manual') {
			const raw = await getRawCounts(userId, userData);
			const counts = getCountsForVerification(raw, progress);
			if (!isTierComplete(tier, counts))
				return json({ error: `Task not complete yet: ${tier.taskDescription}` }, { status: 400 });
		}

		let claimed = parseClaimed(progress.claimedTiers);
		if (claimed.includes(tierId)) return json({ error: 'Already claimed' }, { status: 400 });

		// No early unlock: every earlier reward in the same track must be claimed
		// before this level can be marked complete.
		const earlierTiers = await db
			.select({ id: battlepassTier.id })
			.from(battlepassTier)
			.where(
				and(
					eq(battlepassTier.seasonId, tier.seasonId),
					eq(battlepassTier.tier, tier.tier),
					lt(battlepassTier.level, tier.level)
				)
			);
		if (earlierTiers.some((earlier) => !claimed.includes(earlier.id)))
			return json({ error: 'Claim earlier levels first — no early unlock' }, { status: 400 });

		const requiredLevel = Math.max(0, tier.level - 1);
		if (progress.level < requiredLevel)
			return json({ error: `Complete previous levels first (you are level ${progress.level})` }, { status: 400 });

		claimed.push(tierId);

		// Level is driven by the free track in strict order.
		const seasonTiers = await db
			.select({ id: battlepassTier.id, level: battlepassTier.level, tier: battlepassTier.tier })
			.from(battlepassTier)
			.where(eq(battlepassTier.seasonId, tier.seasonId))
			.orderBy(battlepassTier.level, battlepassTier.tier);
		let nextLevel = 0;
		for (const freeTier of seasonTiers.filter((t) => t.tier === 'free')) {
			if (!claimed.includes(freeTier.id)) break;
			nextLevel = freeTier.level;
		}

		const rewardAmount = Number(tier.rewardAmount) || 0;
		const userUpdate: any = { updatedAt: new Date() };
		if (tier.rewardType === 'gems') userUpdate.gems = sql`${user.gems} + ${rewardAmount}`;
		if (tier.rewardType === 'cash')
			userUpdate.baseCurrencyBalance = sql`CAST(${user.baseCurrencyBalance} AS NUMERIC) + ${rewardAmount}`;

		// Premium gem rewards also grant a cash bonus (gems × 25)
		if (tier.tier === 'premium' && tier.rewardType === 'gems')
			userUpdate.baseCurrencyBalance = sql`CAST(${user.baseCurrencyBalance} AS NUMERIC) + ${rewardAmount * 25}`;

		await db.transaction(async (tx) => {
			await tx.update(user).set(userUpdate).where(eq(user.id, userId));
			await tx.update(battlepassProgress)
				.set({
					claimedTiers: JSON.stringify(claimed),
					level: nextLevel,
					xp: nextLevel * 100
				})
				.where(and(eq(battlepassProgress.userId, userId), eq(battlepassProgress.seasonId, tier.seasonId)));
		});

		try {
			await createNotification(
				session.user.id.toString(),
				'BATTLEPASS',
				'Battlepass Reward Claimed!',
				`Level ${tier.level} ${tier.tier === 'premium' ? 'Premium ' : ''}reward: ${tier.rewardLabel}`,
				'/battlepass'
			);
		} catch (e) {
			console.error('Battlepass reward notification failed:', e);
		}

		return json({ success: true, reward: { type: tier.rewardType, amount: Number(tier.rewardAmount), label: tier.rewardLabel } });
	}

	return json({ error: 'Unknown action' }, { status: 400 });
};
