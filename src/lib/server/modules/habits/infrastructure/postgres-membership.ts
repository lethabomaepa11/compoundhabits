import type { PoolClient } from 'pg';

export type Membership = { id: string; current: string | null };

export async function moveHabits(
	client: PoolClient,
	ownerId: string,
	habits: Membership[],
	destination: string | null
) {
	const result = await client.query(
		`UPDATE habits h SET system_id=$3
		 FROM unnest($1::uuid[], $2::uuid[]) AS selected(id, current_system)
		 WHERE h.id=selected.id AND h.user_id=$4
		 AND h.system_id IS NOT DISTINCT FROM selected.current_system`,
		[habits.map((habit) => habit.id), habits.map((habit) => habit.current), destination, ownerId]
	);
	return result.rowCount === habits.length;
}
