import { getDB } from '#lib/server/db.js';
import type { Habit, HabitSystem } from '#lib/types/habits.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, depends }) => {
	depends('app:habits');
	if (!locals.user) return { habits: [] as Habit[], systems: [] as HabitSystem[] };
	const [habits, systems] = await Promise.all([
		getDB().query<Habit>(
			`SELECT h.id,h.name,h.description,h.system_id,count(a.id)::int AS activity_count,max(a.occurred_on)::text AS last_activity
             FROM habits h LEFT JOIN activities a ON a.habit_id=h.id AND a.user_id=h.user_id
             WHERE h.user_id=$1 GROUP BY h.id ORDER BY h.created_at DESC`,
			[locals.user.id]
		),
		getDB().query<HabitSystem>(
			'SELECT id,name,description,category FROM habit_systems WHERE user_id=$1 ORDER BY created_at DESC',
			[locals.user.id]
		)
	]);
	return { habits: habits.rows, systems: systems.rows };
};
