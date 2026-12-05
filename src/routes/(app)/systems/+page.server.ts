import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { getDB } from '#lib/server/db.js';
import { localDate } from '#lib/server/intent.js';
import { HabitTarget } from '#lib/server/modules/habits/domain/habit-target.js';
import {
	createSystemWithHabits,
	SystemMembershipChanged
} from '#lib/server/modules/habits/application/create-system.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (!locals.user) redirect(303, '/login');
};

const name = z.string().trim().min(1).max(120);
const wizard = z.object({
	name: z.string().trim().max(120),
	systemId: z.uuid().nullable().default(null),
	description: z.string().trim().max(2000),
	existing: z
		.array(z.object({ id: z.uuid(), current: z.uuid().nullable() }))
		.max(100)
		.refine((items) => new Set(items.map(({ id }) => id)).size === items.length),
	newHabits: z
		.array(
			z.object({
				name,
				frequency: z.enum(['week', 'month']),
				occurrences: z.number().int().min(1).max(2147483647)
			})
		)
		.max(20)
});

export const actions = {
	create: async ({ locals, request, cookies }) => {
		if (!locals.user) redirect(303, '/login');
		const body = (await request.formData()).get('system');
		if (typeof body !== 'string' || body.length > 20000)
			return fail(400, { message: 'Check the system details and try again.' });
		let input: unknown;
		try {
			input = JSON.parse(body);
		} catch {
			return fail(400, { message: 'Check the system details and try again.' });
		}
		const parsed = wizard.safeParse(input);
		if (!parsed.success || (!parsed.data.systemId && !parsed.data.name))
			return fail(400, { message: 'Check the names and habit targets.' });
		const day = localDate('UTC');
		let today = day;
		try {
			today = localDate(cookies.get('habit-time-zone') || 'UTC');
		} catch {
			/* Keep the UTC date for an invalid legacy cookie. */
		}
		let id: string;
		try {
			id = await createSystemWithHabits(
				getDB(),
				locals.user.id,
				parsed.data,
				parsed.data.existing,
				parsed.data.newHabits.map((habit) => ({
					name: habit.name,
					target: new HabitTarget(habit.occurrences, habit.frequency)
				})),
				today
			);
		} catch (cause) {
			if (cause instanceof SystemMembershipChanged)
				return fail(409, {
					message: 'A selected habit moved. Reopen the wizard with the current list.'
				});
			if (cause instanceof Error && 'code' in cause && cause.code === '23505')
				return fail(409, {
					message:
						'A system or habit already uses that name. Choose a different name or select the existing habit.'
				});
			throw cause;
		}
		redirect(303, '/systems/' + id);
	}
} satisfies Actions;
