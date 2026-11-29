import { auth } from '$lib/auth';
import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session?.user) return json({ error: 'Not authenticated' }, { status: 401 });

	const userId = Number(session.user.id);
	const [record] = await db
		.select({
			email: user.email,
			emailCodeRequired: user.emailCodeRequired,
			twoFactorEnabled: user.twoFactorEnabled
		})
		.from(user)
		.where(eq(user.id, userId))
		.limit(1);
	if (!record) return json({ error: 'User not found' }, { status: 404 });
	// Authenticator-app users already have a second factor; the optional email
	// code gate applies only to password and Google sign-ins.
	if (!record.emailCodeRequired || record.twoFactorEnabled) {
		return json({ ok: true, skipped: true });
	}

	try {
		await auth.api.sendVerificationOTP({
			body: { email: record.email, type: 'sign-in' },
			headers: request.headers
		});
		return json({ ok: true });
	} catch (error) {
		console.error('[login-code] Failed to send code:', error);
		return json({ error: 'Could not send code' }, { status: 500 });
	}
};
