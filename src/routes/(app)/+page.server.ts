import select_activities from './sql/page.server/select_activities.sql?raw';
import select_activities_2 from './sql/page.server/select_activities_2.sql?raw';
import select_activities_3 from './sql/page.server/select_activities_3.sql?raw';
import { getDB } from '#lib/server/db.js';
import type { Activity } from '#lib/types/habits.js';
import type { PageServerLoad } from './$types';
import type { DailyCount } from '#lib/progress.js';

export const load: PageServerLoad = async ({ locals, depends }) => {
	depends('app:habits');
	if (!locals.user)
		return {
			activities: [] as Activity[],
			totalActivities: 0,
			activeDays: 0,
			daily: [] as DailyCount[]
		};
	const [activities, metrics, daily] = await Promise.all([
		getDB().query<Activity>(select_activities, [locals.user.id]),
		getDB().query<{ total: string; days: string }>(select_activities_2, [locals.user.id]),
		getDB().query<DailyCount>(select_activities_3, [locals.user.id])
	]);
	return {
		activities: activities.rows,
		totalActivities: Number(metrics.rows[0].total),
		activeDays: Number(metrics.rows[0].days),
		daily: daily.rows
	};
};
