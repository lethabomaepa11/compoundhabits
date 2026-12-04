import select_entries from './sql/postgres-preview/select_entries.sql?raw';
import select_entry_replies from './sql/postgres-preview/select_entry_replies.sql?raw';
import select_habits from './sql/postgres-preview/select_habits.sql?raw';
import select_habit_systems from './sql/postgres-preview/select_habit_systems.sql?raw';
import insert_interpretation_limits from './sql/postgres-preview/insert_interpretation_limits.sql?raw';
import delete_capture_usage from './sql/postgres-preview/delete_capture_usage.sql?raw';
import select_entries_2 from './sql/postgres-preview/select_entries_2.sql?raw';
import select_entry_replies_2 from './sql/postgres-preview/select_entry_replies_2.sql?raw';
import insert_entries from './sql/postgres-preview/insert_entries.sql?raw';
import select_entries_3 from './sql/postgres-preview/select_entries_3.sql?raw';
import insert_entry_replies from './sql/postgres-preview/insert_entry_replies.sql?raw';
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
			select_entries,
			[id, this.ownerId]
		);
		return result.rows[0];
	}

	async replyId(id: string) {
		const result = await this.db.query<{ reply_id: string }>(select_entry_replies, [
			id,
			this.ownerId
		]);
		return result.rows[0]?.reply_id;
	}

	async context(text: string) {
		const [habitRows, systemRows] = await Promise.all([
			this.db.query<Habit>(select_habits, [this.ownerId, text]),
			this.db.query<HabitSystem>(select_habit_systems, [this.ownerId])
		]);

		return { habits: habitRows.rows, systems: systemRows.rows };
	}

	async countAttempt() {
		const limit = await this.db.query<{ attempts: number }>(insert_interpretation_limits, [
			this.ownerId
		]);

		return limit.rows[0].attempts;
	}

	async releaseCapture(id: string) {
		await this.db.query(delete_capture_usage, [this.ownerId, id]);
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
				await client.query(select_entries_2, [input.replyTo, this.ownerId]);
				const linked = await client.query<{ reply_id: string }>(select_entry_replies_2, [
					input.replyTo
				]);
				if (linked.rows[0] && linked.rows[0].reply_id !== input.requestId)
					return await rollback('answered');
			}
			await client.query(insert_entries, [
				input.requestId,
				this.ownerId,
				text,
				JSON.stringify(proposal)
			]);
			const owned = await client.query<{ proposal: Proposal }>(select_entries_3, [
				input.requestId,
				this.ownerId,
				text
			]);
			if (!owned.rowCount) return await rollback('conflict');
			if (input.replyTo)
				await client.query(insert_entry_replies, [input.replyTo, input.requestId, this.ownerId]);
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
