import { auth } from '$lib/auth';
import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { authSessionToken, markLoginVerified } from '$lib/server/login-verification';
import type { RequestHandler } from './$types';

const BOOLEAN_FIELDS = [
	'emailCodeRequired',
	'notifyPasswordChanges',
	'notifyEmailChanges',
	'notifyPasskeys',
	'notifySignIns'
] as const;

export const POST: RequestHandler = async ({ request, cookies }) => {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session?.user) return json({ error: 'Not authenticated' }, { status: 401 });

	const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
	const update: Record<string, boolean> = {};
	for (const field of BOOLEAN_FIELDS) {
		if (typeof body[field] === 'boolean') update[field] = body[field];
	}
	if (Object.keys(update).length === 0) {
		return json({ error: 'No valid settings provided' }, { status: 400 });
	}

	const userId = Number(session.user.id);
	await db.update(user).set(update).where(eq(user.id, userId));

	// Turning the requirement on should not lock the user out of their current
	// session; the next sign-in will still require a code.
	if (update.emailCodeRequired === true) {
		markLoginVerified(cookies, authSessionToken(session));
	}

	return json({ ok: true, ...update });
};
