import type { Pool } from 'pg';

export type HabitReminder = {
	habit_id: string;
	time: string;
	weekdays: number[];
	due: boolean;
	scheduled_on: string;
};

export async function habitReminders(db: Pool, ownerId: string, timeZone: string) {
	const result = await db.query<HabitReminder>(
		`WITH clock AS (SELECT now() AT TIME ZONE $2 AS local_now)
		 SELECT r.habit_id,to_char(r.local_time,'HH24:MI') AS time,r.weekdays,
		  clock.local_now::date::text AS scheduled_on,
		  (extract(isodow FROM clock.local_now)=ANY(r.weekdays)
		   AND clock.local_now::time>=r.local_time AND o.closed_at IS NULL
		   AND (o.snoozed_until IS NULL OR o.snoozed_until<=now())) AS due
		 FROM habit_reminders r CROSS JOIN clock
		 LEFT JOIN reminder_occurrences o ON o.user_id=r.user_id AND o.habit_id=r.habit_id
		   AND o.scheduled_on=clock.local_now::date
		 WHERE r.user_id=$1`,
		[ownerId, timeZone]
	);
	return result.rows;
}
