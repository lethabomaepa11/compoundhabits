import type { Pool, PoolClient } from 'pg';
import type {
	ConfirmationResult,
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
		>('SELECT id,text,proposal,status,result FROM entries WHERE id=$1 AND user_id=$2 FOR UPDATE', [
			entryId,
			this.ownerId
		]);
		return result.rows[0] ?? null;
	}

	async ownsSystem(id: string) {
		const result = await this.db.query('SELECT 1 FROM habit_systems WHERE id=$1 AND user_id=$2', [
			id,
			this.ownerId
		]);
		return result.rowCount === 1;
	}

	async ownsHabit(id: string) {
		const result = await this.db.query('SELECT 1 FROM habits WHERE id=$1 AND user_id=$2', [
			id,
			this.ownerId
		]);
		return result.rowCount === 1;
	}

	async saveSystem(name: string, description: string, category: string) {
		const result = await this.db.query(
			`INSERT INTO habit_systems(user_id,name,description,category) VALUES ($1,$2,$3,$4)
			ON CONFLICT (user_id, lower(name)) DO UPDATE SET name=habit_systems.name RETURNING *`,
			[this.ownerId, name, description, category]
		);
		return result.rows[0];
	}

	async saveHabit(name: string, description: string, systemId: string | null) {
		const result = await this.db.query<{ id: string }>(
			`INSERT INTO habits(user_id,system_id,name,description) VALUES ($1,$2,$3,$4)
			ON CONFLICT (user_id, lower(name)) DO UPDATE SET name=habits.name RETURNING *`,
			[this.ownerId, systemId, name, description]
		);
		return result.rows[0];
	}

	async saveActivity(
		entryId: string,
		text: string,
		habitId: string,
		date: string,
		quantity: number | null,
		unit: string | null
	) {
		const result = await this.db.query(
			`INSERT INTO activities(user_id,habit_id,entry_id,text,occurred_on,quantity,unit)
			VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *, occurred_on::text`,
			[this.ownerId, habitId, entryId, text, date, quantity, unit]
		);
		return result.rows[0];
	}

	async complete(entryId: string, result: ConfirmationResult) {
		await this.db.query(
			"UPDATE entries SET status='committed', result=$1 WHERE id=$2 AND user_id=$3",
			[JSON.stringify(result), entryId, this.ownerId]
		);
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
