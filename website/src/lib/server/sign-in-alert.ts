import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { session as sessionTable, user as userTable } from '$lib/server/db/schema';
import { redis } from '$lib/server/redis';
import { sendSecurityAlertEmail } from '$lib/server/email';

type AlertDetail = { label: string; value: string };

function buildDetails(ip: string | null | undefined, userAgent: string | null | undefined): AlertDetail[] {
	const details: AlertDetail[] = [];
	if (ip?.trim()) details.push({ label: 'IP address', value: ip.trim() });
	if (userAgent?.trim()) details.push({ label: 'Device', value: userAgent.trim().slice(0, 160) });
	return details;
}

export async function sendSignInAlertOnce(
	sessionToken: string | undefined,
	emailHint?: string,
	detailsHint?: AlertDetail[]
): Promise<void> {
	if (!sessionToken) return;

	const dedupeKey = `security:signin-alert:${sessionToken}`;
	let claimed = true;
	try {
		claimed = (await redis.set(dedupeKey, '1', { NX: true, EX: 60 * 60 * 24 * 7 })) === 'OK';
	} catch (error) {
		console.error('[security-email] Could not claim sign-in alert:', error);
	}
	if (!claimed) return;

	let email = emailHint;
	let details = detailsHint;
	if (!email || !details) {
		try {
			const [record] = await db
				.select({
					email: userTable.email,
					ipAddress: sessionTable.ipAddress,
					userAgent: sessionTable.userAgent
				})
				.from(sessionTable)
				.innerJoin(userTable, eq(sessionTable.userId, userTable.id))
				.where(eq(sessionTable.token, sessionToken))
				.limit(1);
			email = email ?? record?.email;
			details = details ?? buildDetails(record?.ipAddress, record?.userAgent);
		} catch (error) {
			console.error('[security-email] Could not load sign-in details:', error);
		}
	}

	if (!email) return;
	void sendSecurityAlertEmail(email, 'SIGNED_IN', details ?? []).catch((error) =>
		console.error('[security-email] Failed to send sign-in alert:', error)
	);
}
