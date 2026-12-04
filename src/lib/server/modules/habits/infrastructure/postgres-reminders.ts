import with_clock from './sql/postgres-reminders/with_clock.sql?raw';
import type { Pool } from 'pg';

export type HabitReminder = {
	habit_id: string;
	time: string;
	weekdays: number[];
	due: boolean;
	pending_today: boolean;
	scheduled_on: string;
};

export async function habitReminders(db: Pool, ownerId: string, timeZone: string) {
	const result = await db.query<HabitReminder>(with_clock, [ownerId, timeZone]);
	return result.rows;
}
