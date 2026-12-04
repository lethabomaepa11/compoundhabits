import update_habits from './sql/postgres-membership/update_habits.sql?raw';
import type { PoolClient } from 'pg';

export type Membership = { id: string; current: string | null };

export async function moveHabits(
	client: PoolClient,
	ownerId: string,
	habits: Membership[],
	destination: string | null
) {
	const result = await client.query(update_habits, [
		habits.map((habit) => habit.id),
		habits.map((habit) => habit.current),
		destination,
		ownerId
	]);
	return result.rowCount === habits.length;
}
