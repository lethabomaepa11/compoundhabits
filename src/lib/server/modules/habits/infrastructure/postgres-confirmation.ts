import initialTarget from './sql/postgres-confirmation/initial-target.sql?raw';
import select_entries from './sql/postgres-confirmation/select_entries.sql?raw';
import select_habit_systems from './sql/postgres-confirmation/select_habit_systems.sql?raw';
import select_habits from './sql/postgres-confirmation/select_habits.sql?raw';
import insert_habit_systems from './sql/postgres-confirmation/insert_habit_systems.sql?raw';
import insert_habits from './sql/postgres-confirmation/insert_habits.sql?raw';
import selectSetbackPattern from './sql/postgres-confirmation/select_setback_pattern.sql?raw';
import insert_activities from './sql/postgres-confirmation/insert_activities.sql?raw';
import update_entries from './sql/postgres-confirmation/update_entries.sql?raw';
import type { Pool, PoolClient } from 'pg';
import type {
	ConfirmationResult,
	InitialTarget,
	ConfirmationStore,
	ReviewedEntryRepository
} from '../application/confirm-entry.js';

class PostgresReviewedEntries implements ReviewedEntryRepository {
	constructor(
		private readonly db: PoolClient,
		private readonly ownerId: string
	) {}

	async lock(entryId: string) {
		const result = await this.db.query<
			NonNullable<Awaited<ReturnType<ReviewedEntryRepository['lock']>>>
		>(select_entries, [entryId, this.ownerId]);
		return result.rows[0] ?? null;
	}

	async ownsSystem(id: string) {
		const result = await this.db.query(select_habit_systems, [id, this.ownerId]);
		return result.rowCount === 1;
	}

	async ownsHabit(id: string) {
		const result = await this.db.query(select_habits, [id, this.ownerId]);
		return result.rowCount === 1;
	}

	async saveSystem(name: string, description: string, category: string) {
		const result = await this.db.query(insert_habit_systems, [
			this.ownerId,
			name,
			description,
			category
		]);
		return result.rows[0];
	}

	async saveHabit(
		name: string,
		description: string,
		systemId: string | null,
		target?: InitialTarget
	) {
		const result = await this.db.query<{ id: string }>(insert_habits, [
			this.ownerId,
			systemId,
			name,
			description
		]);
		if (target)
			await this.db.query(initialTarget, [
				this.ownerId,
				result.rows[0].id,
				target.effectiveOn,
				target.frequency,
				target.occurrences
			]);
		return result.rows[0];
	}

	async saveActivity(
		entryId: string,
		text: string,
		habitId: string,
		date: string,
		quantity: number | null,
		unit: string | null,
		outcome: 'completed' | 'missed' = 'completed'
	) {
		const result = await this.db.query<Record<string, unknown>>(insert_activities, [
			this.ownerId,
			habitId,
			entryId,
			text,
			date,
			quantity,
			unit,
			outcome
		]);
		if (outcome !== 'missed') return result.rows[0];
		const { rows } = await this.db.query<{ needs_reflection: boolean }>(selectSetbackPattern, [
			this.ownerId,
			habitId
		]);
		return { ...result.rows[0], needs_reflection: rows[0].needs_reflection };
	}

	async complete(entryId: string, result: ConfirmationResult) {
		await this.db.query(update_entries, [JSON.stringify(result), entryId, this.ownerId]);
	}
}

export class PostgresConfirmationStore implements ConfirmationStore {
	constructor(private readonly pool: Pick<Pool, 'connect'>) {}

	async transaction<T>(
		ownerId: string,
		work: (repository: ReviewedEntryRepository) => Promise<T>
	): Promise<T> {
		const db = await this.pool.connect();
		try {
			await db.query('BEGIN');
			const result = await work(new PostgresReviewedEntries(db, ownerId));
			await db.query('COMMIT');
			return result;
		} catch (cause) {
			await db.query('ROLLBACK');
			throw cause;
		} finally {
			db.release();
		}
	}
}
