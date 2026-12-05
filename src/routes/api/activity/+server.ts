import { error, json, type RequestHandler } from '@sveltejs/kit';
import { z } from 'zod';
import { localDate } from '#lib/server/intent.js';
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
		outcome: z.enum(['completed', 'missed']).optional(),
		target: z
			.strictObject({
				occurrences: z.number().int().min(1).max(2147483647),
				frequency: z.enum(['week', 'month']),
				timeZone: z.string().max(100)
			})
			.optional(),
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
		const { target, ...confirmation } = input;
		let initialTarget;
		if (target) {
			let effectiveOn;
			try {
				effectiveOn = localDate(target.timeZone);
			} catch {
				throw new ConfirmationError(422, 'Choose a valid time zone.');
			}
			initialTarget = { frequency: target.frequency, occurrences: target.occurrences, effectiveOn };
		}
		const createdItem = await confirmEntry.execute(user.id, {
			...confirmation,
			target: initialTarget
		});
		return json({ success: true, createdItem });
	} catch (cause) {
		if (cause instanceof ConfirmationError) error(cause.status, cause.message);
		error(500, 'Could not save your entry. Please try again.');
	}
};
