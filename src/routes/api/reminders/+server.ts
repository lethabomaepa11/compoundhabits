import insert_habit_reminders from './sql/server/insert_habit_reminders.sql?raw';
import delete_habit_reminders from './sql/server/delete_habit_reminders.sql?raw';
import insert_reminder_occurrences from './sql/server/insert_reminder_occurrences.sql?raw';
import { error, json, type RequestHandler } from '@sveltejs/kit';
import { z } from 'zod';
import { getDB } from '#lib/server/db.js';
import { readBody, requireSameOrigin, requireUser } from '#lib/server/http.js';
import { localDate } from '#lib/server/intent.js';

const request = z.discriminatedUnion('action', [
	z.strictObject({
		action: z.literal('schedule'),
		habitId: z.uuid(),
		time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
		timeZone: z.string().max(100),
		weekdays: z.array(z.number().int().min(1).max(7)).min(1).max(7)
	}),
	z.strictObject({ action: z.literal('disable'), habitId: z.uuid() }),
	z.strictObject({ action: z.enum(['snooze', 'skip']), habitId: z.uuid(), date: z.iso.date() })
]);

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	const input = await readBody(event.request, request);
	const db = getDB();
	if (input.action === 'schedule') {
		try {
			localDate(input.timeZone);
		} catch {
			error(400, 'Choose a valid time zone.');
		}
		const result = await db.query(insert_habit_reminders, [
			user.id,
			input.habitId,
			input.time,
			[...new Set(input.weekdays)]
		]);
		if (!result.rowCount) error(404, 'Habit not found.');
		event.cookies.set('habit-time-zone', input.timeZone, { path: '/', maxAge: 31536000 });
	} else if (input.action === 'disable') {
		await db.query(delete_habit_reminders, [user.id, input.habitId]);
	} else {
		const result = await db.query(insert_reminder_occurrences, [
			user.id,
			input.habitId,
			input.date,
			input.action
		]);
		if (!result.rowCount) error(404, 'Reminder not found.');
	}
	return json({ success: true });
};
