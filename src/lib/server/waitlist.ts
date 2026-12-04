import select_pro_waitlist from './sql/waitlist/select_pro_waitlist.sql?raw';
import select_pro_waitlist_2 from './sql/waitlist/select_pro_waitlist_2.sql?raw';
import { env } from '#lib/server/env.js';
import { getDB } from './db';

export async function waitlistStatus(userId: string) {
	const joined = await getDB().query<{ joined_at: Date }>(select_pro_waitlist, [userId]);
	let interest: { total: number; recent: number } | null = null;
	// Owner access is configured server-side against an existing account ID.
	if (env.WAITLIST_OWNER_USER_ID && userId === env.WAITLIST_OWNER_USER_ID) {
		const counts = await getDB().query<{ total: number; recent: number }>(select_pro_waitlist_2);
		interest = counts.rows[0];
	}
	return {
		joined: !!joined.rowCount,
		joinedAt: joined.rows[0]?.joined_at.toISOString() || null,
		interest
	};
}
