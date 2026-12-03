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
			const destination = await client.query(
				'SELECT 1 FROM habit_systems WHERE id=$1 AND user_id=$2 FOR KEY SHARE',
				[input.destination, user.id]
			);
			if (!destination.rowCount) error(404, 'System not found.');
		}
		const result = await client.query(
			`UPDATE habits h SET system_id=$3
			 FROM unnest($1::uuid[], $2::uuid[]) AS selected(id, current_system)
			 WHERE h.id=selected.id AND h.user_id=$4
			 AND h.system_id IS NOT DISTINCT FROM selected.current_system`,
			[
				input.habits.map((h) => h.id),
				input.habits.map((h) => h.current),
				input.destination,
				user.id
			]
		);
		if (result.rowCount !== input.habits.length)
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
