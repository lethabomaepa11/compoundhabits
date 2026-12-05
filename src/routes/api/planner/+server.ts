import { error, json, type RequestHandler } from '@sveltejs/kit';
import { readBody, requireSameOrigin, requireUser } from '#lib/server/http.js';
import { plannedTaskInput } from '#lib/server/modules/planner/application/planner.js';
import { PostgresPlanner } from '#lib/server/modules/planner/infrastructure/postgres-planner.js';

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	const input = await readBody(event.request, plannedTaskInput);
	if (!(await new PostgresPlanner(user.id).create(input)))
		error(409, 'This plan was already saved with different details.');
	return json({ id: input.id });
};
