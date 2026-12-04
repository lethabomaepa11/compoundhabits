import select_habit_systems from './sql/page.server/select_habit_systems.sql?raw';
import { error, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { getDB } from '#lib/server/db.js';
import type { HabitSystem } from '#lib/types/habits.js';
import type { PageServerLoad } from './$types';
export const load: PageServerLoad = async ({ locals, params, depends }) => {
	if (!locals.user) redirect(303, '/login');
	if (!z.uuid().safeParse(params.systemId).success) error(404, 'System not found.');
	depends('app:habits');
	const system = await getDB().query<HabitSystem>(select_habit_systems, [
		params.systemId,
		locals.user.id
	]);
	if (!system.rows[0]) error(404, 'System not found.');
	return { system: system.rows[0] };
};

import { saveDetails } from '#lib/server/modules/habits/application/edit-details.js';
export const actions = { details: saveDetails('editSystem') };
