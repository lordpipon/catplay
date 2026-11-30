import { auth } from '$lib/auth';
import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { questDefinition, questProgress, user } from '$lib/server/db/schema';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { getActivityCounts } from '$lib/server/activity';
import { createNotification } from '$lib/server/notification';
import type { RequestHandler } from './$types';

type Period = 'daily' | 'weekly' | 'monthly';

const PERIODS: Period[] = ['daily', 'weekly', 'monthly'];
const PERIOD_ORDER: Record<string, number> = { daily: 0, weekly: 1, monthly: 2 };
const DIFFICULTY_ORDER: Record<string, number> = { easy: 0, medium: 1, hard: 2, extreme: 3 };

function startOfUtcDay(now: Date): Date {
	return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function getPeriodKey(period: Period, now: Date): string {
	const day = startOfUtcDay(now);
	if (period === 'daily') return day.toISOString().slice(0, 10);
	if (period === 'weekly') {
		const mondayOffset = (day.getUTCDay() + 6) % 7;
		day.setUTCDate(day.getUTCDate() - mondayOffset);
		return day.toISOString().slice(0, 10);
	}
	return `${day.getUTCFullYear()}-${String(day.getUTCMonth() + 1).padStart(2, '0')}`;
}

function getNextReset(period: Period, now: Date): string {
	const next = startOfUtcDay(now);
	if (period === 'daily') {
		next.setUTCDate(next.getUTCDate() + 1);
	} else if (period === 'weekly') {
		const mondayOffset = (next.getUTCDay() + 6) % 7;
		next.setUTCDate(next.getUTCDate() - mondayOffset + 7);
	} else {
		next.setUTCMonth(next.getUTCMonth() + 1, 1);
	}
	return next.toISOString();
}

function parseBaselines(value: string | null | undefined): Record<string, number> {
	try {
		const parsed = JSON.parse(value || '{}');
		return parsed && typeof parsed === 'object' ? parsed : {};
	} catch {
		return {};
	}
}

function progressFor(quest: any, row: any, counts: Record<string, number>, signedIn: boolean) {
	const target = Number(quest.taskTarget) || 1;
	if (!signedIn || !row) return { current: 0, target, pct: 0, claimed: false, claimedAt: null };

	const baselines = parseBaselines(row.baselines);
	const raw = Number(counts[quest.taskType] ?? 0) - Number(baselines[quest.taskType] ?? 0);
	const current = Math.max(0, Math.min(target, Math.floor(raw)));
	return {
		current,
		target,
		pct: target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 100,
		claimed: Boolean(row.claimed),
		claimedAt: row.claimedAt ?? null
	};
}

function sortDefinitions(definitions: any[]) {
	return definitions.sort((a, b) => {
		const periodDiff = (PERIOD_ORDER[a.period] ?? 99) - (PERIOD_ORDER[b.period] ?? 99);
		if (periodDiff !== 0) return periodDiff;
		const difficultyDiff =
			(DIFFICULTY_ORDER[a.difficulty] ?? 99) - (DIFFICULTY_ORDER[b.difficulty] ?? 99);
		if (difficultyDiff !== 0) return difficultyDiff;
		return a.sortOrder - b.sortOrder;
	});
}

export const GET: RequestHandler = async ({ request }) => {
	const session = await auth.api.getSession({ headers: request.headers });
	const now = new Date();
	const periodKeys: Record<Period, string> = {
		daily: getPeriodKey('daily', now),
		weekly: getPeriodKey('weekly', now),
		monthly: getPeriodKey('monthly', now)
	};
	const resetAt: Record<Period, string> = {
		daily: getNextReset('daily', now),
		weekly: getNextReset('weekly', now),
		monthly: getNextReset('monthly', now)
	};

	const definitions = sortDefinitions(
		await db.select().from(questDefinition).where(eq(questDefinition.isActive, true))
	);

	if (!session?.user) {
		return json({
			signedIn: false,
			periodKeys,
			resetAt,
			quests: definitions.map((quest) => ({
				...quest,
				progress: progressFor(quest, null, {}, false)
			}))
		});
	}

	const userId = Number(session.user.id);
	const [userData] = await db
		.select({
			flags: user.flags,
			totalArcadeGamesPlayed: user.totalArcadeGamesPlayed,
			loginStreak: user.loginStreak,
			baseCurrencyBalance: user.baseCurrencyBalance,
			gems: user.gems
		})
		.from(user)
		.where(eq(user.id, userId))
		.limit(1);

	const counts = await getActivityCounts(userId, userData);
	const allKeys = Object.values(periodKeys);
	const existing = await db
		.select()
		.from(questProgress)
		.where(and(eq(questProgress.userId, userId), inArray(questProgress.periodKey, allKeys)));

	const rowsByKey = new Map(existing.map((row) => [`${row.questId}:${row.periodKey}`, row]));
	const baselinesSnapshot = JSON.stringify(counts);
	const missing = definitions
		.filter((quest) => !rowsByKey.has(`${quest.id}:${periodKeys[quest.period as Period]}`))
		.map((quest) => ({
			userId,
			questId: quest.id,
			periodKey: periodKeys[quest.period as Period],
			baselines: baselinesSnapshot
		}));

	if (missing.length > 0) {
		const inserted = await db
			.insert(questProgress)
			.values(missing)
			.onConflictDoNothing()
			.returning();
		for (const row of inserted) rowsByKey.set(`${row.questId}:${row.periodKey}`, row);
	}

	return json({
		signedIn: true,
		periodKeys,
		resetAt,
		quests: definitions.map((quest) => ({
			...quest,
			progress: progressFor(
				quest,
				rowsByKey.get(`${quest.id}:${periodKeys[quest.period as Period]}`),
				counts,
				true
			)
		}))
	});
};

export const POST: RequestHandler = async ({ request }) => {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session?.user) return json({ error: 'Not authenticated' }, { status: 401 });

	const body = await request.json().catch(() => ({}));
	const questId = Number(body.questId);
	const period = body.period as Period;
	if (!Number.isInteger(questId) || !PERIODS.includes(period))
		return json({ error: 'Invalid claim request' }, { status: 400 });

	const now = new Date();
	const userId = Number(session.user.id);
	const [quest] = await db
		.select()
		.from(questDefinition)
		.where(and(eq(questDefinition.id, questId), eq(questDefinition.isActive, true)))
		.limit(1);
	if (!quest || quest.period !== period)
		return json({ error: 'Quest not found' }, { status: 404 });

	const periodKey = getPeriodKey(period, now);
	const [row] = await db
		.select()
		.from(questProgress)
		.where(
			and(
				eq(questProgress.userId, userId),
				eq(questProgress.questId, questId),
				eq(questProgress.periodKey, periodKey)
			)
		)
		.limit(1);
	if (!row) return json({ error: 'Refresh the page and try again' }, { status: 409 });
	if (row.claimed) return json({ error: 'Already claimed' }, { status: 409 });

	const [userData] = await db
		.select({
			flags: user.flags,
			totalArcadeGamesPlayed: user.totalArcadeGamesPlayed,
			loginStreak: user.loginStreak,
			baseCurrencyBalance: user.baseCurrencyBalance,
			gems: user.gems
		})
		.from(user)
		.where(eq(user.id, userId))
		.limit(1);

	const counts = await getActivityCounts(userId, userData);
	const check = progressFor(quest, row, counts, true);
	if (check.current < check.target)
		return json({ error: `Task not complete yet: ${quest.taskDescription}` }, { status: 400 });

	const rewardAmount = Number(quest.rewardAmount) || 0;
	const cashReward = quest.rewardType === 'gems' ? 0 : rewardAmount;
	const gemReward =
		(quest.rewardType === 'gems' ? rewardAmount : 0) + (Number(quest.gemReward) || 0);
	const rewardLabel = [
		cashReward > 0 ? quest.rewardLabel || `$${cashReward}` : null,
		gemReward > 0 ? `${gemReward} gems` : null
	]
		.filter(Boolean)
		.join(' + ');

	const userUpdate: any = { updatedAt: now };
	if (cashReward > 0)
		userUpdate.baseCurrencyBalance = sql`CAST(${user.baseCurrencyBalance} AS NUMERIC) + ${cashReward}`;
	if (gemReward > 0) userUpdate.gems = sql`${user.gems} + ${gemReward}`;

	const claimed = await db.transaction(async (tx) => {
		const [updatedRow] = await tx
			.update(questProgress)
			.set({ claimed: true, claimedAt: now })
			.where(and(eq(questProgress.id, row.id), eq(questProgress.claimed, false)))
			.returning();
		if (!updatedRow) return false;

		await tx.update(user).set(userUpdate).where(eq(user.id, userId));
		return true;
	});

	if (!claimed) return json({ error: 'Already claimed' }, { status: 409 });

	try {
		await createNotification(
			session.user.id.toString(),
			'BATTLEPASS',
			'Quest completed!',
			`${quest.title}: ${rewardLabel}`,
			'/quests'
		);
	} catch (error) {
		console.error('Quest reward notification failed:', error);
	}

	return json({
		success: true,
		reward: {
			type: quest.rewardType,
			amount: cashReward,
			gems: gemReward,
			label: rewardLabel
		}
	});
};
