import type { Pool } from 'pg';
import selectSystem from '../infrastructure/sql/select-system-for-update.sql?raw';
import createSystem from '../infrastructure/sql/create-system.sql?raw';
import createHabit from '../infrastructure/sql/create-system-habit.sql?raw';
import { moveHabits, type Membership } from '../infrastructure/postgres-membership.js';
import type { HabitTarget } from '../domain/habit-target.js';

export class SystemMembershipChanged extends Error {}

export async function createSystemWithHabits(
	pool: Pick<Pool, 'connect'>,
	ownerId: string,
	details: { name: string; description: string; systemId: string | null },
	existing: Membership[],
	newHabits: { name: string; target: HabitTarget }[],
	today: string
) {
	const client = await pool.connect();
	try {
		await client.query('BEGIN');
		const { rows } = await client.query<{ id: string }>(
			details.systemId ? selectSystem : createSystem,
			details.systemId ? [ownerId, details.systemId] : [ownerId, details.name, details.description]
		);
		if (!rows.length) throw new SystemMembershipChanged();
		const systemId = rows[0].id;
		if (existing.length && !(await moveHabits(client, ownerId, existing, systemId)))
			throw new SystemMembershipChanged();
		for (const habit of newHabits) {
			await client.query(createHabit, [
				ownerId,
				systemId,
				habit.name,
				today,
				habit.target.frequency,
				habit.target.occurrences
			]);
		}
		await client.query('COMMIT');
		return systemId;
	} catch (cause) {
		await client.query('ROLLBACK');
		throw cause;
	} finally {
		client.release();
	}
}
