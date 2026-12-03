import { error, json, type RequestHandler } from '@sveltejs/kit';
import { z } from 'zod';
import { getDB } from '#lib/server/db.js';
import {
	ConfirmEntry,
	ConfirmationError
} from '#lib/server/modules/habits/application/confirm-entry.js';
import { PostgresConfirmationStore } from '#lib/server/modules/habits/infrastructure/postgres-confirmation.js';
import { readBody, requireSameOrigin, requireUser } from '#lib/server/http.js';

const commitSchema = z
	.object({
		entryId: z.uuid(),
		habitId: z.uuid().optional(),
		newHabitName: z.string().trim().min(1).max(120).optional()
	})
	.strict()
	.refine((input) => !(input.habitId && input.newHabitName));

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	const input = await readBody(event.request, commitSchema);
	const confirmEntry = new ConfirmEntry(new PostgresConfirmationStore(getDB()));
	try {
		const createdItem = await confirmEntry.execute(user.id, input);
		return json({ success: true, createdItem });
	} catch (cause) {
		if (cause instanceof ConfirmationError) error(cause.status, cause.message);
		error(500, 'Could not save your entry. Please try again.');
	}
};
