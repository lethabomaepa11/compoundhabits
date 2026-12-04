import { redirect } from '@sveltejs/kit';
import { getDB } from '#lib/server/db.js';
import type { Activity } from '#lib/types/habits.js';
import type { PageServerLoad } from './$types';
export const load: PageServerLoad = async ({ locals, depends, url }) => {
	if (!locals.user) redirect(303, '/login');
	depends('app:habits');
	const requested = Number(url.searchParams.get('page') || 1);
	const page = Number.isInteger(requested) && requested > 0 ? Math.min(requested, 10000) : 1;
	const rows = await getDB().query<Activity>(
		`SELECT a.id,a.text,a.habit_id,h.name AS habit_name,a.occurred_on::text,a.quantity,a.unit FROM activities a JOIN habits h ON h.id=a.habit_id AND h.user_id=a.user_id WHERE a.user_id=$1 AND a.reversed_at IS NULL ORDER BY a.occurred_on DESC,a.created_at DESC,a.id DESC LIMIT 31 OFFSET $2`,
		[locals.user.id, (page - 1) * 30]
	);
	return { activities: rows.rows.slice(0, 30), hasMore: rows.rows.length > 30, currentPage: page };
};
