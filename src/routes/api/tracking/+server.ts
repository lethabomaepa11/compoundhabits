import with_habit_targets from './sql/server/with_habit_targets.sql?raw';
import insert_habit_targets from '#lib/server/modules/habits/infrastructure/sql/postgres-confirmation/initial-target.sql?raw';
import { error, json, type RequestHandler } from '@sveltejs/kit';
import { z } from 'zod';
import { getDB } from '#lib/server/db.js';
import { readBody, requireSameOrigin, requireUser } from '#lib/server/http.js';
import { localDate } from '#lib/server/intent.js';
import { TrackHabit, TrackingError } from '#lib/server/modules/habits/application/track-habit.js';
import { HabitTarget } from '#lib/server/modules/habits/domain/habit-target.js';
import { PostgresTracking } from '#lib/server/modules/habits/infrastructure/postgres-tracking.js';

const target = z.strictObject({
	occurrences: z.number().int().min(1).max(2147483647),
	frequency: z.enum(['week', 'month'])
});
const newHabit = z.strictObject({ name: z.string().trim().min(1).max(120), target });
const timeZone = z
	.string()
	.max(100)
	.refine((value) => {
		try {
			new Intl.DateTimeFormat('en', { timeZone: value });
			return true;
		} catch {
			return false;
		}
	});
const command = z.discriminatedUnion('action', [
	z.strictObject({ action: z.literal('create'), habit: newHabit, timeZone }),
	z.strictObject({ action: z.literal('set-target'), habitId: z.uuid(), target, timeZone }),
	z.strictObject({ action: z.literal('next-target'), habitId: z.uuid(), target, timeZone }),
	z.strictObject({
		action: z.literal('record'),
		requestId: z.uuid(),
		date: z.iso.date(),
		timeZone,
		habit: z.union([z.strictObject({ id: z.uuid() }), newHabit]),
		note: z.string().trim().max(2000).default(''),
		reminder: z.boolean().optional()
	}),
	z.strictObject({ action: z.literal('undo'), id: z.uuid() })
]);

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	const input = await readBody(event.request, command);
	const tracking = new TrackHabit(new PostgresTracking(getDB(), user.id));
	try {
		if (input.action === 'undo') {
			await tracking.undo(input.id);
			return json({ success: true });
		}
		const today = localDate(input.timeZone);
		event.cookies.set('habit-time-zone', input.timeZone, { path: '/', maxAge: 31536000 });
		if (input.action === 'next-target') {
			const target = new HabitTarget(input.target.occurrences, input.target.frequency);
			const result = await getDB().query(with_habit_targets, [
				user.id,
				input.habitId,
				today,
				target.frequency,
				target.occurrences
			]);
			if (!result.rowCount) error(409, 'Set a current target before changing the next one.');
			return json({ success: true });
		}
		if (input.action === 'set-target') {
			const target = new HabitTarget(input.target.occurrences, input.target.frequency);
			const result = await getDB().query(insert_habit_targets, [
				user.id,
				input.habitId,
				today,
				target.frequency,
				target.occurrences
			]);
			if (!result.rowCount) error(409, 'This habit already has a target or is unavailable.');
			return json({ success: true });
		}
		if (input.action === 'create') {
			const { name, target } = input.habit;
			return json({
				id: await tracking.create(
					name,
					new HabitTarget(target.occurrences, target.frequency),
					today
				)
			});
		}
		if (input.date > today) error(422, 'Choose today or an earlier date.');
		if (input.reminder && (input.date !== today || !('id' in input.habit)))
			error(422, 'Choose a reminder for today.');
		const habit =
			'id' in input.habit
				? input.habit
				: {
						name: input.habit.name,
						target: new HabitTarget(input.habit.target.occurrences, input.habit.target.frequency)
					};
		return json({ id: await tracking.record({ ...input, habit }) });
	} catch (cause) {
		if (cause instanceof TrackingError) error(cause.status, cause.message);
		throw cause;
	}
};
