import select_habit_systems from './sql/server/select_habit_systems.sql?raw';
import { moveHabits } from '#lib/server/modules/habits/infrastructure/postgres-membership.js';
import { error, json, type RequestHandler } from '@sveltejs/kit';
import { z } from 'zod';
import { getDB } from '#lib/server/db.js';
import { readBody, requireSameOrigin, requireUser } from '#lib/server/http.js';

const membership = z
	.strictObject({
		destination: z.uuid().nullable(),
		habits: z
			.array(z.strictObject({ id: z.uuid(), current: z.uuid().nullable() }))
			.min(1)
			.max(100)
	})
	.refine(({ habits }) => new Set(habits.map(({ id }) => id)).size === habits.length);

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	const input = await readBody(event.request, membership);
	const client = await getDB().connect();
	try {
		await client.query('BEGIN');
		if (input.destination) {
			const destination = await client.query(select_habit_systems, [input.destination, user.id]);
			if (!destination.rowCount) error(404, 'System not found.');
		}
		if (!(await moveHabits(client, user.id, input.habits, input.destination)))
			error(409, 'A selected habit changed. Refresh and review your selection.');
		await client.query('COMMIT');
		return json({ success: true });
	} catch (cause) {
		await client.query('ROLLBACK');
		throw cause;
	} finally {
		client.release();
	}
};
