import { auth } from '$lib/auth';
import { json } from '@sveltejs/kit';
import { authSessionToken, markLoginVerified } from '$lib/server/login-verification';
import { sendSignInAlertOnce } from '$lib/server/sign-in-alert';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, cookies }) => {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session?.user) return json({ error: 'Not authenticated' }, { status: 401 });

	const body = (await request.json().catch(() => ({}))) as {
		code?: string;
		purpose?: 'danger' | 'login';
	};
	const code = String(body.code ?? '').trim();
	if (!/^\d{6}$/.test(code)) return json({ error: 'Enter the 6-digit code' }, { status: 400 });

	const purpose = body.purpose === 'login' ? 'login' : 'danger';
	const type = purpose === 'login' ? 'sign-in' : 'email-verification';

	try {
		await auth.api.checkVerificationOTP({
			body: { email: session.user.email, type, otp: code },
			headers: request.headers
		});

		if (purpose === 'login') {
			const token = authSessionToken(session);
			markLoginVerified(cookies, token);
			void sendSignInAlertOnce(token, session.user.email);
		}
		return json({ ok: true });
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Invalid or expired code';
		return json({ error: message }, { status: 400 });
	}
};
