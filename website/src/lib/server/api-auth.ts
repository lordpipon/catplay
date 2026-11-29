import { auth } from '$lib/auth';
import { error } from '@sveltejs/kit';
import { apiKeyOwnerId, consumeApiRequest } from '$lib/server/api-usage';

export async function verifyApiKeyAndGetUser(request: Request) {
	const authHeader = request.headers.get('Authorization');
	if (!authHeader?.startsWith('Bearer ')) {
		throw error(401, 'API key required. Use Authorization: Bearer <api-key>');
	}

	const apiKeyStr = authHeader.substring(7);
	const {
		valid,
		error: verifyError,
		key
	} = await auth.api.verifyApiKey({
		body: { key: apiKeyStr }
	});

	if (verifyError || !valid || !key) {
		throw error(401, 'Invalid API key');
	}

	const ownerId = apiKeyOwnerId(key);
	const usage = await consumeApiRequest(key.id, ownerId);
	if (!usage.allowed) {
		throw error(429, 'Daily API limit of 2,000 requests reached. Try again tomorrow.');
	}

	return ownerId;
}
