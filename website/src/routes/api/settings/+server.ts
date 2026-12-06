import { auth } from '$lib/auth';
import { uploadProfilePicture } from '$lib/server/s3';
import { error, json } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { MAX_FILE_SIZE } from '$lib/data/constants';
import { isNameAppropriate } from '$lib/server/moderation';
import { checkAndAwardAchievements } from '$lib/server/achievements';
import { timezoneList } from '$lib/utils/timezones.js';
import { COUNTRY_CODES } from '$lib/data/countries';

const ALLOWED_GENDERS = new Set(['female', 'male', 'prefer_not_to_say']);

async function validateInputs(
	name: string,
	bio: string,
	username: string,
	avatarFile: File | null,
	timezone: string,
	country: string,
	gender: string
) {
	if (!name || !name.trim()) {
		throw error(400, 'Display name is required');
	}

	const trimmedName = name.trim();
	if (trimmedName.length < 2) {
		throw error(400, 'Display name must be at least 2 characters');
	}

	if (trimmedName.length > 50) {
		throw error(400, 'Display name must be 50 characters or less');
	}

	if (!(await isNameAppropriate(trimmedName))) {
		throw error(400, 'Name contains inappropriate content');
	}

	if (bio && bio.length > 160) {
		throw error(400, 'Bio must be 160 characters or less');
	}

	if (username && (username.length < 3 || username.length > 30)) {
		throw error(400, 'Username must be between 3 and 30 characters');
	}

	if (username) {
		const alphanumericRegex = /^[a-z0-9_]+$/;
		if (!alphanumericRegex.test(username)) {
			throw error(400, 'Username must contain only lowercase letters, numbers, and underscores');
		}

		const purelyNumericRegex = /^\d+$/;
		if (purelyNumericRegex.test(username)) {
			throw error(400, 'Username cannot be purely numeric');
		}
	}

	if (username && !(await isNameAppropriate(username))) {
		throw error(400, 'Username contains inappropriate content');
	}

	if (bio && !(await isNameAppropriate(bio))) {
		throw error(400, 'Bio contains inappropriate content');
	}

	if (avatarFile && avatarFile.size > MAX_FILE_SIZE) {
		throw error(400, 'Avatar file must be smaller than 1MB');
	}

	if (timezone && !timezoneList.includes(+timezone)) {
		throw error(400, 'Invalid Timezone provided');
	}

	if (country && !COUNTRY_CODES.has(country.toUpperCase())) {
		throw error(400, 'Invalid country');
	}

	if (gender) {
		if (ALLOWED_GENDERS.has(gender)) {
			// ok
		} else {
			if (gender.length < 1 || gender.length > 30) {
				throw error(400, 'Gender must be 30 characters or less');
			}
			if (!(await isNameAppropriate(gender))) {
				throw error(400, 'Gender contains inappropriate content');
			}
		}
	}
}

export async function POST({ request }) {
	const session = await auth.api.getSession({
		headers: request.headers
	});

	if (!session?.user) {
		throw error(401, 'Not authenticated');
	}

	const formData = await request.formData();

	let name = (formData.get('name') as string)?.trim();
	const bio = formData.get('bio') as string;
	const username = (formData.get('username') as string)?.toLowerCase().trim();
	const avatarFile = formData.get('avatar') as File | null;
	const timezone = (formData.get('timezone') as string)?.trim();
	const country = ((formData.get('country') as string) || '').trim().toUpperCase();
	const genderRaw = ((formData.get('gender') as string) || '').trim();
	const gender = genderRaw.toLowerCase();
	const normalizedGender = ALLOWED_GENDERS.has(gender) ? gender : genderRaw;
	name = name?.trim().replace(/\s+/g, ' ');

	await validateInputs(name, bio, username, avatarFile, timezone, country, normalizedGender);

	const updates: Record<string, any> = {
		name,
		bio,
		username,
		country: country || null,
		gender: normalizedGender || null,
		updatedAt: new Date()
	};

	if (timezone) {
		updates.timezone = +timezone;
	}

	if (avatarFile && avatarFile.size > 0) {
		try {
			const arrayBuffer = await avatarFile.arrayBuffer();
			const key = await uploadProfilePicture(
				session.user.id,
				new Uint8Array(arrayBuffer),
				avatarFile.type
			);
			updates.image = key;
		} catch (e) {
			console.error('Avatar upload failed:', e);
			throw error(500, 'Failed to upload profile picture. Please try again.');
		}
	}

	await db
		.update(user)
		.set(updates)
		.where(eq(user.id, Number(session.user.id)));

	const { clearUserCache } = await import('$lib/../hooks.server.js');
	clearUserCache(session.user.id.toString());

	if (bio && bio.trim().length > 0) {
		checkAndAwardAchievements(Number(session.user.id), ['social']);
	}

	return json({
		success: true,
		imageKey: updates.image ?? null,
		ts: Date.now(),
		name: name ?? null,
		bio: bio ?? null,
		username: username ?? null,
		country: updates.country ?? null,
		gender: updates.gender ?? null
	});
}
