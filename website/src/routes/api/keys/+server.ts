import { json, error } from '@sveltejs/kit';
import { auth } from '$lib/auth';
import { normalizeApiKeys } from '$lib/server/api-usage';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async (event) => {
	const session = await auth.api.getSession({
		headers: event.request.headers
	});

	if (!session?.user) {
		throw error(401, 'Not authenticated');
	}

	const keys = normalizeApiKeys(
		await auth.api.listApiKeys({
			headers: event.request.headers
		})
	);

	return json(keys);
};

export const POST: RequestHandler = async (event) => {
	const session = await auth.api.getSession({
		headers: event.request.headers
	});

	if (!session?.user) {
		throw error(401, 'Not authenticated');
	}

	const existingKeys = normalizeApiKeys(
		await auth.api.listApiKeys({
			headers: event.request.headers
		})
	);

	if (existingKeys.length > 0) {
		throw error(400, 'You can only have one API key at a time');
	}

	const apiKey = await auth.api.createApiKey({
		body: {
			name: 'API Key'
		},
		headers: event.request.headers
	});

	return json(apiKey);
};
