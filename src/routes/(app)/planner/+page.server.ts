import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { plannedTaskInput } from '#lib/server/modules/planner/application/planner.js';
import { PostgresPlanner } from '#lib/server/modules/planner/infrastructure/postgres-planner.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, '/login');
	return {
		plans: await new PostgresPlanner(locals.user.id).list(),
		requestId: crypto.randomUUID()
	};
};

export const actions: Actions = {
	create: async ({ locals, request }) => {
		if (!locals.user) redirect(303, '/login');
		const input = plannedTaskInput.safeParse(Object.fromEntries(await request.formData()));
		if (!input.success) return fail(400, { message: 'Enter a task and a valid date.' });
		if (!(await new PostgresPlanner(locals.user.id).create(input.data)))
			return fail(409, { message: 'This plan was already saved with different details.' });
		return { message: 'Task added.' };
	},
	progress: async ({ locals, request }) => {
		if (!locals.user) redirect(303, '/login');
		const input = z
			.strictObject({ id: z.uuid(), completed: z.enum(['true', 'false']) })
			.safeParse(Object.fromEntries(await request.formData()));
		if (!input.success) return fail(400, { message: 'Choose a task.' });
		if (
			!(await new PostgresPlanner(locals.user.id).setCompleted(
				input.data.id,
				input.data.completed === 'true'
			))
		)
			return fail(404, { message: 'Task unavailable.' });
		return { message: input.data.completed === 'true' ? 'Task completed.' : 'Task reopened.' };
	}
};
