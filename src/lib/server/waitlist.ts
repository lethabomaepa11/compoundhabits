import { env } from '#lib/server/env.js';
import { getDB } from './db';

export async function waitlistStatus(userId: string) {
	const joined = await getDB().query<{ joined_at: Date }>(
		'SELECT joined_at FROM pro_waitlist WHERE user_id=$1',
		[userId]
	);
	let interest: { total: number; recent: number } | null = null;
	// Owner access is configured server-side against an existing account ID.
	if (env.WAITLIST_OWNER_USER_ID && userId === env.WAITLIST_OWNER_USER_ID) {
		const counts = await getDB().query<{ total: number; recent: number }>(
			"SELECT count(*)::int AS total,count(*) FILTER (WHERE joined_at>=now()-interval '7 days')::int AS recent FROM pro_waitlist"
		);
		interest = counts.rows[0];
	}
	return {
		joined: !!joined.rowCount,
		joinedAt: joined.rows[0]?.joined_at.toISOString() || null,
		interest
	};
}
