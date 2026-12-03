import { getDB } from '#lib/server/db.js';
import { aiAccess } from '#lib/server/modules/access/ai-access.js';
import {
	currentTargets,
	type TargetProgress
} from '#lib/server/modules/habits/infrastructure/postgres-progress.js';
import { localDate } from '#lib/server/intent.js';
import {
	habitReminders,
	type HabitReminder
} from '#lib/server/modules/habits/infrastructure/postgres-reminders.js';
import type { Habit, HabitSystem } from '#lib/types/habits.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, depends, cookies }) => {
	depends('app:habits');
	if (!locals.user)
		return {
			habits: [] as Habit[],
			systems: [] as HabitSystem[],
			ai: null,
			targets: [] as TargetProgress[],
			reminders: [] as HabitReminder[]
		};
	let today = localDate('UTC');
	let timeZone = 'UTC';
	try {
		const requested = cookies.get('habit-time-zone') || 'UTC';
		today = localDate(requested);
		timeZone = requested;
	} catch {
		/* Old or invalid cookie. */
	}
	const [habits, systems, ai, targets, reminders] = await Promise.all([
		getDB().query<Habit>(
			`SELECT h.id,h.name,h.description,h.system_id,count(a.id)::int AS activity_count,max(a.occurred_on)::text AS last_activity,
				ARRAY(SELECT alias FROM habit_aliases x WHERE x.habit_id=h.id AND x.user_id=h.user_id ORDER BY alias) AS aliases
             FROM habits h LEFT JOIN activities a ON a.habit_id=h.id AND a.user_id=h.user_id AND a.reversed_at IS NULL
             WHERE h.user_id=$1 GROUP BY h.id ORDER BY h.created_at DESC`,
			[locals.user.id]
		),
		getDB().query<HabitSystem>(
			'SELECT id,name,description,category FROM habit_systems WHERE user_id=$1 ORDER BY created_at DESC',
			[locals.user.id]
		),
		aiAccess(locals.user.id),
		currentTargets(getDB(), locals.user.id, today),
		habitReminders(getDB(), locals.user.id, timeZone)
	]);
	return { habits: habits.rows, systems: systems.rows, ai, targets, reminders };
};
