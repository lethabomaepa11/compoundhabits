import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { getDB } from '#lib/server/db.js';
import { authMethods } from '#lib/server/auth-delivery.js';
import selectSettings from './sql/select-app-reminders.sql?raw';
import saveSettings from './sql/save-app-reminders.sql?raw';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, '/login');
	const { rows } = await getDB().query<{ enabled: boolean; times: string[] }>(selectSettings, [
		locals.user.id
	]);
	return {
		reminders: rows[0] ?? { enabled: false, times: ['09:00', '12:00', '21:00'] },
		phoneChannel: authMethods().phone
	};
};

const times = z
	.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/))
	.length(3)
	.refine((entries) => new Set(entries).size === 3);

export const actions = {
	save: async ({ locals, request }) => {
		if (!locals.user) redirect(303, '/login');
		const fields = await request.formData();
		const schedule = times.safeParse(fields.getAll('time'));
		if (!schedule.success) return fail(400, { message: 'Choose three different reminder times.' });
		await getDB().query(saveSettings, [locals.user.id, fields.has('enabled'), schedule.data]);
		return { message: 'App reminder settings saved.' };
	}
} satisfies Actions;
