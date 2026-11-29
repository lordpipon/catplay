import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { redis } from '$lib/server/redis';

export const API_DAILY_LIMIT = 2000;

const USAGE_TTL_SECONDS = 60 * 60 * 25;
const OWNER_USERNAME = 'lordpipon';

export type ApiKeyRecord = Record<string, any> & { id: string | number };

export function apiKeyOwnerId(key: unknown): string | null {
	if (!key || typeof key !== 'object') return null;
	const record = key as Record<string, unknown>;
	const owner = record.referenceId ?? record.userId;
	if (owner === null || owner === undefined || owner === '') return null;
	return String(owner);
}

export function normalizeApiKeys(response: unknown): ApiKeyRecord[] {
	const list = Array.isArray(response)
		? response
		: Array.isArray((response as { apiKeys?: unknown } | null)?.apiKeys)
			? ((response as { apiKeys: unknown[] }).apiKeys)
			: [];
	return list as ApiKeyRecord[];
}

function usageKey(keyId: string | number): string {
	const day = new Date().toISOString().slice(0, 10);
	return `apikey:usage:${keyId}:${day}`;
}

export async function isUnlimitedApiUser(userId: string | number | null | undefined): Promise<boolean> {
	if (!userId) return false;
	const id = Number(userId);
	if (!Number.isFinite(id)) return false;
	try {
		const [record] = await db
			.select({ username: user.username })
			.from(user)
			.where(eq(user.id, id))
			.limit(1);
		return String(record?.username ?? '').toLowerCase() === OWNER_USERNAME;
	} catch (error) {
		console.error('[api-usage] Could not check API exemption:', error);
		return false;
	}
}

export async function getApiUsage(keyId: string | number): Promise<number> {
	try {
		const raw = await redis.get(usageKey(keyId));
		const count = Number(raw ?? 0);
		return Number.isFinite(count) && count > 0 ? count : 0;
	} catch (error) {
		console.error('[api-usage] Could not read usage:', error);
		return 0;
	}
}

export async function consumeApiRequest(
	keyId: string | number,
	userId: string | number | null | undefined
): Promise<{ allowed: boolean; count: number; unlimited: boolean }> {
	if (await isUnlimitedApiUser(userId)) {
		return { allowed: true, count: 0, unlimited: true };
	}

	try {
		const key = usageKey(keyId);
		const count = await redis.incr(key);
		if (count === 1) await redis.expire(key, USAGE_TTL_SECONDS);
		return { allowed: count <= API_DAILY_LIMIT, count, unlimited: false };
	} catch (error) {
		console.error('[api-usage] Could not consume request:', error);
		return { allowed: true, count: 0, unlimited: false };
	}
}

export async function clearApiUsage(keyId: string | number): Promise<void> {
	try {
		await redis.del(usageKey(keyId));
	} catch (error) {
		console.error('[api-usage] Could not clear usage:', error);
	}
}
