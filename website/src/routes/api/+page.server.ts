import { auth } from '$lib/auth';
import {
	API_DAILY_LIMIT,
	getApiUsage,
	isUnlimitedApiUser,
	normalizeApiKeys
} from '$lib/server/api-usage';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const session = await auth.api.getSession({ headers: event.request.headers });

	if (!session?.user) {
		return { apiKey: null, todayUsage: 0, maxDailyRequests: API_DAILY_LIMIT, unlimited: false };
	}

	const keysResponse = await auth.api.listApiKeys({ headers: event.request.headers });
	const keys = normalizeApiKeys(keysResponse);
	const key = keys[0] ?? null;
	const unlimited = await isUnlimitedApiUser(session.user.id);
	const todayUsage = key && !unlimited ? await getApiUsage(key.id) : 0;

	return {
		apiKey: key,
		todayUsage,
		maxDailyRequests: API_DAILY_LIMIT,
		unlimited
	};
};
