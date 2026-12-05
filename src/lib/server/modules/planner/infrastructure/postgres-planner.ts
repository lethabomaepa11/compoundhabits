import { getDB } from '#lib/server/db.js';
import type { PlannerRepository, PlannedTask, PlannedTaskInput } from '../application/planner.js';

export class PostgresPlanner implements PlannerRepository {
	constructor(private readonly owner: string) {}

	async list() {
		const result = await getDB().query<PlannedTask>(
			`SELECT id, title, due_on::text AS "dueOn",
			  COALESCE(to_char(due_time, 'HH24:MI'), '') AS "dueTime",
			  completed_at IS NOT NULL AS completed
			 FROM planned_tasks WHERE user_id = $1
			 ORDER BY completed_at IS NOT NULL, due_on, due_time, id`,
			[this.owner]
		);
		return result.rows;
	}

	async create(task: PlannedTaskInput) {
		const result = await getDB().query(
			`INSERT INTO planned_tasks (user_id, id, title, due_on, due_time)
			 VALUES ($1, $2, $3, $4, NULLIF($5, '')::time)
			 ON CONFLICT (user_id, id) DO UPDATE SET title = planned_tasks.title
			 WHERE planned_tasks.title = EXCLUDED.title AND planned_tasks.due_on = EXCLUDED.due_on
			   AND planned_tasks.due_time IS NOT DISTINCT FROM EXCLUDED.due_time`,
			[this.owner, task.id, task.title, task.dueOn, task.dueTime]
		);
		return result.rowCount === 1;
	}

	async setCompleted(id: string, completed: boolean) {
		const result = await getDB().query(
			`UPDATE planned_tasks
			 SET completed_at = CASE WHEN $3 THEN COALESCE(completed_at, now()) ELSE NULL END
			 WHERE user_id = $1 AND id = $2`,
			[this.owner, id, completed]
		);
		return result.rowCount === 1;
	}
}
