import { auth } from '$lib/auth';
import { resolveExpiredQuestions, processAccountDeletions, bootstrapFirstAdmin } from '$lib/server/job';
import { rolloverSeasons } from '$lib/server/seasons';
import { rolloverBattlepass } from '$lib/server/battlepass';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { redis } from '$lib/server/redis';
import { building } from '$app/environment';
import { json, redirect, type Handle, type RequestEvent } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { user, gemTransactions } from '$lib/server/db/schema';
import { eq, sql } from 'drizzle-orm';
import { minesCleanupInactiveGames, minesAutoCashout } from '$lib/server/games/mines';
import { towerCleanupInactiveGames } from '$lib/server/games/tower';
import { chickenCleanupInactiveGames } from '$lib/server/games/chicken';
import { hasFlag, UserFlags } from '$lib/data/flags';
import { ensureProxyRangesLoaded } from '$lib/server/anti-abuse';
import { clearExpiredBan, isBanActive } from '$lib/server/ban';
import { authSessionToken, isLoginVerified } from '$lib/server/login-verification';

function isHalloween2026() {
	const now = Date.now();
	const start = Date.UTC(2026, 9, 31, 0, 0, 0);
	const end = Date.UTC(2026, 10, 1, 0, 0, 0);
	return now >= start && now < end;
}

async function resolveUsernameOrEmail(event: RequestEvent) {
	const { request } = event;
	if (request.method !== 'POST' || !event.url.pathname.endsWith('/sign-in/email')) return;
	const contentType = request.headers.get('content-type') ?? '';
	if (!contentType.includes('application/json')) return;
	let body: Record<string, unknown>;
	try {
		body = await request.clone().json();
	} catch {
		return;
	}
	const identifier = typeof body.email === 'string' ? body.email.trim() : '';
	if (!identifier || identifier.includes('@')) return;
	const [match] = await db
		.select({ email: user.email })
		.from(user)
		.where(eq(sql`lower(${user.username})`, identifier.toLowerCase()))
		.limit(1);
	if (!match) return;
	body.email = match.email;
	event.request = new Request(request.url, {
		method: request.method,
		headers: request.headers,
		body: JSON.stringify(body)
	});
}

async function initializeScheduler() {
	if (building) return;

	try {
		const lockKey = 'hopium:scheduler';
		const lockValue = `${process.pid}-${Date.now()}`;
		const lockTTL = 300; // 5 minutes

		const result = await redis.set(lockKey, lockValue, {
			NX: true,
			EX: lockTTL
		});

		if (result === 'OK') {
			console.log(`🕐 Starting scheduler (PID: ${process.pid})`);

			// Renew lock periodically
			const renewInterval = setInterval(
				async () => {
					try {
						const currentValue = await redis.get(lockKey);
						if (currentValue === lockValue) {
							await redis.expire(lockKey, lockTTL);
						} else {
							// Lost the lock, stop scheduler
							clearInterval(renewInterval);
							clearInterval(schedulerInterval);
							console.log('Lost scheduler lock, stopping...');
						}
					} catch (error) {
						console.error('Failed to renew scheduler lock:', error);
					}
				},
				(lockTTL / 2) * 1000
			); // Renew at half the TTL

			resolveExpiredQuestions().catch(console.error);
			processAccountDeletions().catch(console.error);
			rolloverSeasons().catch(console.error);
			rolloverBattlepass().catch(console.error);
			bootstrapFirstAdmin().catch(console.error);

			const schedulerInterval = setInterval(
				() => {
					resolveExpiredQuestions().catch(console.error);
					processAccountDeletions().catch(console.error);
					rolloverSeasons().catch(console.error);
					rolloverBattlepass().catch(console.error);
					bootstrapFirstAdmin().catch(console.error);
				},
				5 * 60 * 1000
			);

		const minesCleanupInterval = setInterval(() => {
			minesCleanupInactiveGames().catch(console.error);
			minesAutoCashout().catch(console.error);
			towerCleanupInactiveGames().catch(console.error);
			chickenCleanupInactiveGames().catch(console.error);
		}, 60 * 1000);

			// Cleanup on process exit
			const cleanup = async () => {
				clearInterval(renewInterval);
				clearInterval(schedulerInterval);
				clearInterval(minesCleanupInterval);
				const currentValue = await redis.get(lockKey);
				if (currentValue === lockValue) {
					await redis.del(lockKey);
				}
			};

			process.on('SIGTERM', cleanup);
			process.on('SIGINT', cleanup);
			process.on('beforeExit', cleanup);
		} else {
			console.log('📋 Scheduler already running');
		}
	} catch (error) {
		console.error('Failed to initialize scheduler:', error);
	}
}

initializeScheduler();
ensureProxyRangesLoaded().catch((e) => console.error('Failed to load proxy ranges:', e));

const sessionCache = new Map<
	string,
	{
		userData: any;
		timestamp: number;
		ttl: number;
	}
>();

const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const CACHE_CLEANUP_INTERVAL = 10 * 60 * 1000; // 10 minutes

setInterval(() => {
	const now = Date.now();
	for (const [key, value] of sessionCache.entries()) {
		if (now - value.timestamp > value.ttl) {
			sessionCache.delete(key);
		}
	}
}, CACHE_CLEANUP_INTERVAL);

export const handle: Handle = async ({ event, resolve }) => {
	if (event.url.pathname.startsWith('/.well-known/appspecific/com.chrome.devtools')) {
		return new Response(null, { status: 204 });
	}

	// Get session from auth
	const session = await auth.api.getSession({
		headers: event.request.headers
	});

	let userData = null;

	if (session?.user) {
		const userId = session.user.id;
		const cacheKey = `user:${userId}`;
		const now = Date.now();

		let cached = sessionCache.get(cacheKey);
		if (cached?.userData?.isBanned && cached.userData.banExpires) {
			const expiresAt = new Date(cached.userData.banExpires).getTime();
			if (Number.isFinite(expiresAt) && expiresAt <= now) {
				sessionCache.delete(cacheKey);
				cached = undefined;
			}
		}
		if (cached && now - cached.timestamp < cached.ttl) {
			userData = cached.userData;
		} else {
			const [userRecord] = await db
				.select({
					id: user.id,
					name: user.name,
					username: user.username,
					email: user.email,
					flags: user.flags,
					image: user.image,
					isBanned: user.isBanned,
					banReason: user.banReason,
					banExpires: user.banExpires,
					baseCurrencyBalance: user.baseCurrencyBalance,
					bio: user.bio,
					country: user.country,
					gender: user.gender,
					volumeMaster: user.volumeMaster,
					volumeMuted: user.volumeMuted,
					nameColor: user.nameColor,
					prestigeLevel: user.prestigeLevel,
					disableMentions: user.disableMentions,
					timezone: user.timezone,
					halloweenBadge2026: user.halloweenBadge2026
				})
				.from(user)
				.where(eq(user.id, Number(userId)))
				.limit(1);

			if (userRecord && !userRecord.halloweenBadge2026 && isHalloween2026()) {
				await db
					.update(user)
					.set({ halloweenBadge2026: true })
					.where(eq(user.id, userRecord.id));
				userRecord.halloweenBadge2026 = true;
			}

			if (userRecord?.isBanned) {
				if (!isBanActive(userRecord)) {
					await clearExpiredBan(userRecord.id);
					userRecord.isBanned = false;
					userRecord.banReason = null;
					userRecord.banExpires = null;
				} else {
					try {
						await auth.api.signOut({
							headers: event.request.headers
						});
					} catch (e) {
						console.error('Failed to sign out banned user:', e);
					}

					if (event.url.pathname !== '/banned') {
						const banReason = encodeURIComponent(userRecord.banReason || 'Account suspended');
						const until = userRecord.banExpires
							? `&until=${encodeURIComponent(new Date(userRecord.banExpires).toISOString())}`
							: '';
						throw redirect(302, `/banned?reason=${banReason}${until}`);
					}
				}
			}

			if (userRecord && !userRecord.isBanned) {
				const [spendResult] = await db
					.select({ total: sql<number>`COALESCE(SUM(${gemTransactions.usdAmount}), 0)` })
					.from(gemTransactions)
					.where(eq(gemTransactions.userId, userRecord.id));
				const totalUsdSpent = Number(spendResult?.total ?? 0);

				userData = {
					id: userRecord.id.toString(),
					name: userRecord.name,
					username: userRecord.username,
					email: userRecord.email,
					flags: userRecord.flags,
					isHeadAdmin: hasFlag(userRecord.flags, 'IS_HEAD_ADMIN') || false,
					isAdmin: hasFlag(userRecord.flags, 'IS_HEAD_ADMIN', 'IS_ADMIN') || false,
					image: userRecord.image || '',
					isBanned: userRecord.isBanned || false,
					banReason: userRecord.banReason,
					banExpires: userRecord.banExpires,
					avatarUrl: userRecord.image,
					baseCurrencyBalance: parseFloat(userRecord.baseCurrencyBalance || '0'),
					bio: userRecord.bio || '',
					country: userRecord.country ?? null,
					gender: userRecord.gender ?? null,
					volumeMaster: parseFloat(userRecord.volumeMaster || '0.7'),
					volumeMuted: userRecord.volumeMuted || false,
					nameColor: userRecord.nameColor ?? null,
					founderBadge: hasFlag(userRecord.flags, 'FOUNDER_BADGE') ?? false,
					prestigeLevel: userRecord.prestigeLevel ?? 0,
					disableMentions: userRecord.disableMentions ?? false,
					hideAds: totalUsdSpent >= 499,
					timezone: userRecord.timezone
				};

				const cacheTTL = hasFlag(userRecord.flags, 'IS_ADMIN', 'IS_HEAD_ADMIN')
					? CACHE_TTL * 2
					: CACHE_TTL;
				sessionCache.set(cacheKey, {
					userData,
					timestamp: now,
					ttl: cacheTTL
				});
			}
		}
	}

	event.locals.userSession = userData;

	// Optional second step after sign-in: email code for accounts that enabled it.
	// This also covers Google OAuth users because the gate runs on the session.
	// Authenticator-app users already have a second factor and are not gated here.
	if (session?.user && !isLoginVerified(event.cookies, authSessionToken(session))) {
		const [security] = await db
			.select({ emailCodeRequired: user.emailCodeRequired, twoFactorEnabled: user.twoFactorEnabled })
			.from(user)
			.where(eq(user.id, Number(session.user.id)))
			.limit(1);

		if (security?.emailCodeRequired && !security.twoFactorEnabled) {
			const path = event.url.pathname;
			const isVerificationEndpoint =
				path === '/api/user/send-login-code' || path === '/api/user/check-email-code';
			const isAuthEndpoint = path.startsWith('/api/auth/');
			const isStaticAsset =
				path.startsWith('/_app/') ||
				path.startsWith('/images/') ||
				path === '/favicon.png' ||
				path === '/catplay.png' ||
				path === '/favicon.ico';

			if (!isVerificationEndpoint && !isAuthEndpoint && !isStaticAsset) {
				if (path.startsWith('/api/')) {
					return json(
						{ error: 'Email code required', loginCodeRequired: true },
						{ status: 403 }
					);
				}
				if (!event.url.searchParams.has('signIn')) {
					const url = new URL(event.url);
					url.searchParams.set('signIn', '1');
					throw redirect(302, url.pathname + url.search);
				}
			}
		}
	}

	if (event.url.pathname.startsWith('/api/') && !event.url.pathname.startsWith('/api/proxy/')) {
		await resolveUsernameOrEmail(event);
		const response = await svelteKitHandler({ event, resolve, auth, building: false });
		response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');

		return response;
	}

	return svelteKitHandler({ event, resolve, auth, building: false });
};

export function clearUserCache(userId: string) {
	sessionCache.delete(`user:${userId}`);
}
