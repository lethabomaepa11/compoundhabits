import type { Pool } from 'pg';
import type { Habit, HabitSystem, Proposal } from '#lib/types/habits.js';
import type { PreviewRepository, PreviewInput } from '../application/preview-entry.js';

export class PostgresPreviewRepository implements PreviewRepository {
	constructor(
		private readonly db: Pool,
		private readonly ownerId: string
	) {}

	async find(id: string) {
		const result = await this.db.query<{ text: string; proposal: Proposal; status: string }>(
			'SELECT text,proposal,status FROM entries WHERE id=$1 AND user_id=$2',
			[id, this.ownerId]
		);
		return result.rows[0];
	}

	async replyId(id: string) {
		const result = await this.db.query<{ reply_id: string }>(
			'SELECT reply_id FROM entry_replies WHERE parent_id=$1 AND user_id=$2',
			[id, this.ownerId]
		);
		return result.rows[0]?.reply_id;
	}

	async context(text: string) {
		const [habitRows, systemRows] = await Promise.all([
			this.db.query<Habit>(
				`SELECT id, name, description, system_id FROM habits WHERE user_id=$1
      ORDER BY ts_rank(to_tsvector('english', name || ' ' || description), plainto_tsquery('english', $2)) DESC, created_at DESC LIMIT 100`,
				[this.ownerId, text]
			),
			this.db.query<HabitSystem>(
				'SELECT id, name, description, category FROM habit_systems WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100',
				[this.ownerId]
			)
		]);

		return { habits: habitRows.rows, systems: systemRows.rows };
	}

	async countAttempt() {
		const limit = await this.db.query<{ attempts: number }>(
			`INSERT INTO interpretation_limits(user_id) VALUES ($1)
     ON CONFLICT (user_id) DO UPDATE SET
       attempts=CASE WHEN interpretation_limits.window_started < now()-interval '1 minute' THEN 1 ELSE interpretation_limits.attempts+1 END,
       window_started=CASE WHEN interpretation_limits.window_started < now()-interval '1 minute' THEN now() ELSE interpretation_limits.window_started END
     RETURNING attempts`,
			[this.ownerId]
		);

		return limit.rows[0].attempts;
	}

	async releaseCapture(id: string) {
		await this.db.query('DELETE FROM capture_usage WHERE user_id=$1 AND request_id=$2', [
			this.ownerId,
			id
		]);
	}

	async store(input: PreviewInput, text: string, proposal: Proposal) {
		const client = await this.db.connect();
		const rollback = async (reason: 'answered' | 'conflict') => {
			await client.query('ROLLBACK');
			return { kind: reason };
		};
		try {
			await client.query('BEGIN');
			if (input.replyTo) {
				await client.query('SELECT id FROM entries WHERE id=$1 AND user_id=$2 FOR UPDATE', [
					input.replyTo,
					this.ownerId
				]);
				const linked = await client.query<{ reply_id: string }>(
					'SELECT reply_id FROM entry_replies WHERE parent_id=$1',
					[input.replyTo]
				);
				if (linked.rows[0] && linked.rows[0].reply_id !== input.requestId)
					return await rollback('answered');
			}
			await client.query(
				`INSERT INTO entries(id,user_id,text,proposal) VALUES ($1,$2,$3,$4) ON CONFLICT(id) DO NOTHING`,
				[input.requestId, this.ownerId, text, JSON.stringify(proposal)]
			);
			const owned = await client.query<{ proposal: Proposal }>(
				'SELECT proposal FROM entries WHERE id=$1 AND user_id=$2 AND text=$3',
				[input.requestId, this.ownerId, text]
			);
			if (!owned.rowCount) return await rollback('conflict');
			if (input.replyTo)
				await client.query(
					'INSERT INTO entry_replies(parent_id,reply_id,user_id) VALUES($1,$2,$3) ON CONFLICT(parent_id) DO NOTHING',
					[input.replyTo, input.requestId, this.ownerId]
				);
			await client.query('COMMIT');
			return { kind: 'stored' as const, proposal: owned.rows[0].proposal };
		} catch (cause) {
			await client.query('ROLLBACK');
			throw cause;
		} finally {
			client.release();
		}
	}
}
