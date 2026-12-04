import select_habit_aliases from './sql/layout.server/select_habit_aliases.sql?raw';
import select_habit_systems from './sql/layout.server/select_habit_systems.sql?raw';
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
		getDB().query<Habit>(select_habit_aliases, [locals.user.id]),
		getDB().query<HabitSystem>(select_habit_systems, [locals.user.id]),
		aiAccess(locals.user.id),
		currentTargets(getDB(), locals.user.id, today),
		habitReminders(getDB(), locals.user.id, timeZone)
	]);
	return { habits: habits.rows, systems: systems.rows, ai, targets, reminders };
};
