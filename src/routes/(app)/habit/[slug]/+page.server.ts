import { error, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { getDB } from '#lib/server/db.js';
import type { Habit, Activity } from '#lib/types/habits.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, depends }) => {
	if (!locals.user) redirect(303, '/login');
	if (!z.uuid().safeParse(params.slug).success) error(404, 'Habit not found.');
	depends('app:habits');
	const habit = await getDB().query<Habit & { system_name: string | null }>(
		`SELECT h.id,h.name,h.description,h.system_id,s.name AS system_name FROM habits h
     LEFT JOIN habit_systems s ON s.id=h.system_id AND s.user_id=h.user_id WHERE h.id=$1 AND h.user_id=$2`,
		[params.slug, locals.user.id]
	);
	if (!habit.rows[0]) error(404, 'Habit not found.');
	const activities = await getDB().query<Activity>(
		`SELECT id,text,habit_id,occurred_on::text,quantity,unit FROM activities
     WHERE habit_id=$1 AND user_id=$2 AND reversed_at IS NULL ORDER BY occurred_on DESC, created_at DESC LIMIT 100`,
		[params.slug, locals.user.id]
	);
	return { habit: habit.rows[0], activities: activities.rows };
};
