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
		const result = await db.query(
			`INSERT INTO habit_reminders(user_id,habit_id,local_time,weekdays)
			 SELECT user_id,id,$3,$4 FROM habits WHERE user_id=$1 AND id=$2
			 ON CONFLICT(habit_id,user_id) DO UPDATE SET local_time=excluded.local_time,weekdays=excluded.weekdays`,
			[user.id, input.habitId, input.time, [...new Set(input.weekdays)]]
		);
		if (!result.rowCount) error(404, 'Habit not found.');
		event.cookies.set('habit-time-zone', input.timeZone, { path: '/', maxAge: 31536000 });
	} else if (input.action === 'disable') {
		await db.query('DELETE FROM habit_reminders WHERE user_id=$1 AND habit_id=$2', [
			user.id,
			input.habitId
		]);
	} else {
		const result = await db.query(
			`INSERT INTO reminder_occurrences(user_id,habit_id,scheduled_on,closed_at,snoozed_until)
			 SELECT user_id,habit_id,$3,CASE WHEN $4='skip' THEN now() END,
			 CASE WHEN $4='snooze' THEN now()+interval '15 minutes' END
			 FROM habit_reminders WHERE user_id=$1 AND habit_id=$2
			 ON CONFLICT(habit_id,user_id,scheduled_on) DO UPDATE
			 SET closed_at=coalesce(reminder_occurrences.closed_at,excluded.closed_at),snoozed_until=excluded.snoozed_until`,
			[user.id, input.habitId, input.date, input.action]
		);
		if (!result.rowCount) error(404, 'Reminder not found.');
	}
	return json({ success: true });
};
