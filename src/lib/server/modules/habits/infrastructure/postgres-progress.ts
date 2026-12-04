import select_compoundhabits_current_targets from './sql/postgres-progress/select_compoundhabits_current_targets.sql?raw';
import type { Pool } from 'pg';

export type TargetProgress = {
	habit_id: string;
	frequency: 'week' | 'month';
	occurrences: number;
	completed: number;
	streak: number;
	points: number;
};

export async function currentTargets(db: Pool, ownerId: string, today: string) {
	const result = await db.query<TargetProgress>(select_compoundhabits_current_targets, [
		ownerId,
		today
	]);
	return result.rows;
}
