import { eq } from 'drizzle-orm';
import { auth } from '$lib/auth';
import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';

/**
 * Verifies the code used to confirm dangerous account settings changes.
 *
 * Accounts with an authenticator app can use a current TOTP code or an emailed
 * code. Accounts without 2FA use the emailed code only.
 */
export async function verifyDangerCode(
	email: string,
	code: unknown,
	headers: Headers,
	userId?: string | number | null
): Promise<void> {
	const value = String(code ?? '').trim();
	if (!/^\d{6}$/.test(value)) throw new Error('Enter the 6-digit code');

	if (userId !== undefined && userId !== null && userId !== '') {
		const id = Number(userId);
		if (Number.isFinite(id)) {
			const [record] = await db
				.select({ twoFactorEnabled: user.twoFactorEnabled })
				.from(user)
				.where(eq(user.id, id))
				.limit(1);

			if (record?.twoFactorEnabled) {
				try {
					await auth.api.verifyTOTP({ body: { code: value }, headers });
					return;
				} catch {
					// Fall through to the emailed code below.
				}
			}
		}
	}

	try {
		await auth.api.checkVerificationOTP({
			body: { email, type: 'email-verification', otp: value },
			headers
		});
	} catch {
		throw new Error('Invalid or expired code');
	}
}
