import insert_habits from './sql/postgres-tracking/insert_habits.sql?raw';
import insert_habit_targets from './sql/postgres-tracking/insert_habit_targets.sql?raw';
import insert_manual_activity_receipts from './sql/postgres-tracking/insert_manual_activity_receipts.sql?raw';
import select_manual_activity_receipts from './sql/postgres-tracking/select_manual_activity_receipts.sql?raw';
import insert_reminder_occurrences from './sql/postgres-tracking/insert_reminder_occurrences.sql?raw';
import insert_activities from './sql/postgres-tracking/insert_activities.sql?raw';
import update_reminder_occurrences from './sql/postgres-tracking/update_reminder_occurrences.sql?raw';
import update_manual_activity_receipts from './sql/postgres-tracking/update_manual_activity_receipts.sql?raw';
import update_activities from './sql/postgres-tracking/update_activities.sql?raw';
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
		const result = await db.query<{ id: string }>(insert_habits, [this.ownerId, name]);
		const habit = result.rows[0];
		if (!habit)
			throw new TrackingError(409, 'A habit with that name already exists. Choose it from Habits.');
		await db.query(insert_habit_targets, [
			this.ownerId,
			habit.id,
			date,
			target.frequency,
			target.occurrences
		]);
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
			await db.query(insert_manual_activity_receipts, [
				this.ownerId,
				command.requestId,
				fingerprint
			]);
			const receipt = await db.query<{ fingerprint: string; activity_id: string | null }>(
				select_manual_activity_receipts,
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
				const closed = await db.query(insert_reminder_occurrences, [
					this.ownerId,
					habitId,
					command.date
				]);
				if (!closed.rowCount)
					throw new TrackingError(409, 'This reminder is already closed or unavailable.');
			}
			const saved = await db.query<{ id: string }>(insert_activities, [
				this.ownerId,
				habitId,
				command.note,
				command.date
			]);
			if (!saved.rows[0]) throw new TrackingError(404, 'Habit not found.');
			const id = saved.rows[0].id;
			if (command.reminder) {
				await db.query(update_reminder_occurrences, [this.ownerId, habitId, command.date, id]);
			}
			await db.query(update_manual_activity_receipts, [this.ownerId, command.requestId, id]);
			return id;
		});
	}

	async undo(id: string) {
		const result = await this.pool.query(update_activities, [this.ownerId, id]);
		if (!result.rowCount) throw new TrackingError(404, 'Completion not found.');
	}
}
