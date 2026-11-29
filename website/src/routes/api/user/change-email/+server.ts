import { auth } from '$lib/auth';
import { json } from '@sveltejs/kit';
import { verifyDangerCode } from '$lib/server/danger-code';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session?.user) return json({ error: 'Not authenticated' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const currentPassword = body?.currentPassword;
	const newEmail = String(body?.newEmail ?? '').trim().toLowerCase();
	if (!currentPassword) return json({ error: 'Current password is required' }, { status: 400 });
	if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
		return json({ error: 'Enter a valid email address' }, { status: 400 });
	}

	try {
		await verifyDangerCode(session.user.email, body?.code, request.headers, session.user.id);
		await auth.api.verifyPassword({
			body: { password: currentPassword },
			headers: request.headers
		});
		const result = await auth.api.changeEmail({
			body: { newEmail },
			headers: request.headers
		});
		return json({ ok: true, result });
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Failed to change email';
		return json({ error: message }, { status: 400 });
	}
};
