import { json, error } from '@sveltejs/kit';
import { auth } from '$lib/auth';
import { apiKeyOwnerId } from '$lib/server/api-usage';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
	const session = await auth.api.getSession({
		headers: event.request.headers
	});

	if (!session?.user) {
		throw error(401, 'Not authenticated');
	}

	const existingKey = await auth.api.getApiKey({
		query: { id: event.params.id },
		headers: event.request.headers
	});

	if (!existingKey) {
		throw error(404, 'API key not found');
	}

	const ownerId = apiKeyOwnerId(existingKey);
	if (!ownerId || ownerId !== String(session.user.id)) {
		throw error(403, 'Not authorized to regenerate this API key');
	}

	await auth.api.deleteApiKey({
		body: { keyId: event.params.id },
		headers: event.request.headers
	});

	// Server-side call: userId is required because the request's session is not
	// forwarded here. Rate limits are enforced in api-auth.ts, not by the plugin.
	const newKey = await auth.api.createApiKey({
		body: {
			name: existingKey.name ?? 'API Key',
			userId: ownerId
		}
	});

	return json(newKey);
};
