import type { Pool, PoolClient } from 'pg';
import {
	TrackingError,
	type ManualCompletion,
	type TrackingRepository
} from '../application/track-habit.js';
import type { HabitTarget } from '../domain/habit-target.js';

export class PostgresTracking implements TrackingRepository {
	constructor(
		private readonly pool: Pool,
		private readonly ownerId: string
	) {}

	private async transaction<T>(work: (db: PoolClient) => Promise<T>) {
		const db = await this.pool.connect();
		try {
			await db.query('BEGIN');
			const result = await work(db);
			await db.query('COMMIT');
			return result;
		} catch (cause) {
			await db.query('ROLLBACK');
			throw cause;
		} finally {
			db.release();
		}
	}

	private async createHabit(db: PoolClient, name: string, target: HabitTarget, date: string) {
		const result = await db.query<{ id: string }>(
			`INSERT INTO habits(user_id,name) VALUES ($1,$2)
			ON CONFLICT (user_id,lower(name)) DO NOTHING RETURNING id`,
			[this.ownerId, name]
		);
		const habit = result.rows[0];
		if (!habit)
			throw new TrackingError(409, 'A habit with that name already exists. Choose it from Habits.');
		await db.query(
			'INSERT INTO habit_targets(user_id,habit_id,effective_on,frequency,occurrences) VALUES ($1,$2,$3,$4,$5)',
			[this.ownerId, habit.id, date, target.frequency, target.occurrences]
		);
		return habit.id;
	}

	create(name: string, target: HabitTarget, date: string) {
		return this.transaction((db) => this.createHabit(db, name, target, date));
	}

	record(command: ManualCompletion) {
		return this.transaction(async (db) => {
			const fingerprint = JSON.stringify([
				command.date,
				command.note,
				command.habit,
				!!command.reminder
			]);
			await db.query(
				'INSERT INTO manual_activity_receipts(user_id,request_id,fingerprint) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',
				[this.ownerId, command.requestId, fingerprint]
			);
			const receipt = await db.query<{ fingerprint: string; activity_id: string | null }>(
				'SELECT fingerprint,activity_id FROM manual_activity_receipts WHERE user_id=$1 AND request_id=$2 FOR UPDATE',
				[this.ownerId, command.requestId]
			);
			if (receipt.rows[0].fingerprint !== fingerprint)
				throw new TrackingError(409, 'This request was already used for a different completion.');
			if (receipt.rows[0].activity_id) return receipt.rows[0].activity_id;

			const habitId =
				'id' in command.habit
					? command.habit.id
					: await this.createHabit(db, command.habit.name, command.habit.target, command.date);
			if (command.reminder) {
				const closed = await db.query(
					`INSERT INTO reminder_occurrences(user_id,habit_id,scheduled_on,closed_at)
					SELECT user_id,habit_id,$3,now() FROM habit_reminders
					WHERE user_id=$1 AND habit_id=$2 AND extract(isodow FROM $3::date)=ANY(weekdays)
					ON CONFLICT(habit_id,user_id,scheduled_on) DO UPDATE SET closed_at=excluded.closed_at
					WHERE reminder_occurrences.closed_at IS NULL`,
					[this.ownerId, habitId, command.date]
				);
				if (!closed.rowCount)
					throw new TrackingError(409, 'This reminder is already closed or unavailable.');
			}
			const saved = await db.query<{ id: string }>(
				`INSERT INTO activities(user_id,habit_id,text,occurred_on,source)
				 SELECT user_id,id,COALESCE(NULLIF($3,''),name),$4,'manual'
				 FROM habits WHERE user_id=$1 AND id=$2 RETURNING id`,
				[this.ownerId, habitId, command.note, command.date]
			);
			if (!saved.rows[0]) throw new TrackingError(404, 'Habit not found.');
			const id = saved.rows[0].id;
			if (command.reminder) {
				await db.query(
					'UPDATE reminder_occurrences SET activity_id=$4 WHERE user_id=$1 AND habit_id=$2 AND scheduled_on=$3',
					[this.ownerId, habitId, command.date, id]
				);
			}
			await db.query(
				'UPDATE manual_activity_receipts SET activity_id=$3 WHERE user_id=$1 AND request_id=$2',
				[this.ownerId, command.requestId, id]
			);
			return id;
		});
	}

	async undo(id: string) {
		const result = await this.pool.query(
			"UPDATE activities SET reversed_at=COALESCE(reversed_at,now()) WHERE user_id=$1 AND id=$2 AND source='manual'",
			[this.ownerId, id]
		);
		if (!result.rowCount) throw new TrackingError(404, 'Completion not found.');
	}
}
