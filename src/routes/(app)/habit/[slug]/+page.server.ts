import select_habits from './sql/page.server/select_habits.sql?raw';
import select_activities from './sql/page.server/select_activities.sql?raw';
import { error, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { getDB } from '#lib/server/db.js';
import type { Habit, Activity } from '#lib/types/habits.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, depends }) => {
	if (!locals.user) redirect(303, '/login');
	if (!z.uuid().safeParse(params.slug).success) error(404, 'Habit not found.');
	depends('app:habits');
	const habit = await getDB().query<Habit & { system_name: string | null }>(select_habits, [
		params.slug,
		locals.user.id
	]);
	if (!habit.rows[0]) error(404, 'Habit not found.');
	const activities = await getDB().query<Activity>(select_activities, [
		params.slug,
		locals.user.id
	]);
	return { habit: habit.rows[0], activities: activities.rows };
};

import { saveDetails } from '#lib/server/modules/habits/application/edit-details.js';
export const actions = { details: saveDetails('editHabit') };
