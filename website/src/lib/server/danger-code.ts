import { auth } from '$lib/auth';

/** Verifies the email code used to confirm dangerous account settings changes. */
export async function verifyDangerCode(
	email: string,
	code: unknown,
	headers: Headers
): Promise<void> {
	const value = String(code ?? '').trim();
	if (!/^\d{6}$/.test(value)) throw new Error('Enter the 6-digit email code');

	await auth.api.checkVerificationOTP({
		body: { email, type: 'email-verification', otp: value },
		headers
	});
}
