import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { env as privateEnv } from '$env/dynamic/private';
import { SITE_ORIGIN } from '$lib/site';

const COOKIE_NAME = 'catplay_login_verified';

function secret(): string {
	return privateEnv.PRIVATE_BETTER_AUTH_SECRET || 'catplay-login-verification';
}

function sign(token: string): string {
	return createHmac('sha256', secret()).update(token).digest('base64url');
}

export function authSessionToken(session: unknown): string | undefined {
	const value = session as { session?: { token?: string }; token?: string } | null;
	return value?.session?.token ?? value?.token;
}

export function verificationCookieValue(token: string): string {
	return `${token}.${sign(token)}`;
}

export function isLoginVerified(cookies: Cookies, token: string | undefined): boolean {
	if (!token) return false;
	const raw = cookies.get(COOKIE_NAME);
	if (!raw) return false;
	const separator = raw.lastIndexOf('.');
	if (separator < 1) return false;
	const cookieToken = raw.slice(0, separator);
	const cookieSignature = raw.slice(separator + 1);
	if (cookieToken !== token) return false;

	const expected = Buffer.from(sign(token));
	const actual = Buffer.from(cookieSignature);
	if (expected.length !== actual.length) return false;
	return timingSafeEqual(expected, actual);
}

export function markLoginVerified(cookies: Cookies, token: string | undefined): void {
	if (!token) return;
	cookies.set(COOKIE_NAME, verificationCookieValue(token), {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: SITE_ORIGIN.startsWith('https://'),
		maxAge: 60 * 60 * 24 * 30
	});
}
