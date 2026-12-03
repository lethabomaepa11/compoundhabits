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
		getDB().query<Activity>(
			`SELECT a.id,a.text,a.habit_id,h.name AS habit_name,a.occurred_on::text,a.quantity,a.unit
      FROM activities a JOIN habits h ON h.id=a.habit_id AND h.user_id=a.user_id
      WHERE a.user_id=$1 AND a.reversed_at IS NULL ORDER BY a.created_at DESC LIMIT 30`,
			[locals.user.id]
		),
		getDB().query<{ total: string; days: string }>(
			'SELECT count(*) AS total,count(DISTINCT occurred_on) AS days FROM activities WHERE user_id=$1 AND reversed_at IS NULL',
			[locals.user.id]
		),
		getDB().query<DailyCount>(
			"SELECT occurred_on::text AS day,count(*)::int AS count FROM activities WHERE user_id=$1 AND reversed_at IS NULL AND occurred_on >= current_date - interval '180 days' GROUP BY occurred_on ORDER BY occurred_on",
			[locals.user.id]
		)
	]);
	return {
		activities: activities.rows,
		totalActivities: Number(metrics.rows[0].total),
		activeDays: Number(metrics.rows[0].days),
		daily: daily.rows
	};
};
