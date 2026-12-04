import select_activities from './sql/page.server/select_activities.sql?raw';
import { redirect } from '@sveltejs/kit';
import { getDB } from '#lib/server/db.js';
import type { Activity } from '#lib/types/habits.js';
import type { PageServerLoad } from './$types';
export const load: PageServerLoad = async ({ locals, depends, url }) => {
	if (!locals.user) redirect(303, '/login');
	depends('app:habits');
	const requested = Number(url.searchParams.get('page') || 1);
	const page = Number.isInteger(requested) && requested > 0 ? Math.min(requested, 10000) : 1;
	const rows = await getDB().query<Activity>(select_activities, [locals.user.id, (page - 1) * 30]);
	return { activities: rows.rows.slice(0, 30), hasMore: rows.rows.length > 30, currentPage: page };
};
