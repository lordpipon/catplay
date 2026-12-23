import { json } from '@sveltejs/kit';
import { auth } from '$lib/auth';
import { claimAchievements } from '$lib/server/achievements';

export async function POST({ request }) {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session?.user) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const { claimAll, achievementId } = await request.json();
	if (!claimAll && (!achievementId || typeof achievementId !== 'string')) {
		return json({ error: 'Invalid achievement ID' }, { status: 400 });
	}

	const { count, ...rewards } = await claimAchievements(
		Number(session.user.id),
		claimAll ? undefined : achievementId
	);
	if (count === 0) {
		return json({ error: 'Nothing to claim' }, { status: 400 });
	}

	return json({ claimed: count, ...rewards });
}
