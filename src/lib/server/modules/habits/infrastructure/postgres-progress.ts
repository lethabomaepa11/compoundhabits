import type { Pool } from 'pg';

export type TargetProgress = {
	habit_id: string;
	frequency: 'week' | 'month';
	occurrences: number;
	completed: number;
	streak: number;
};

export async function currentTargets(db: Pool, ownerId: string, today: string) {
	const result = await db.query<TargetProgress>(
		`WITH active_targets AS (
			SELECT DISTINCT ON (habit_id) habit_id, frequency, occurrences, effective_on
			FROM habit_targets WHERE user_id=$1 AND effective_on <= $2::date
			ORDER BY habit_id, effective_on DESC
		), done_periods AS (
			SELECT t.habit_id, t.frequency, t.occurrences,
				date_trunc(t.frequency,a.occurred_on)::date AS period_start,
				count(*)::int AS completed
			FROM active_targets t
			JOIN activities a ON a.habit_id=t.habit_id AND a.user_id=$1
				AND a.reversed_at IS NULL AND a.occurred_on <= $2::date
				AND a.occurred_on >= t.effective_on
			GROUP BY t.habit_id,t.frequency,t.occurrences,period_start
		), achieved AS (
			SELECT d.*,
				row_number() OVER (PARTITION BY habit_id ORDER BY period_start DESC) AS position,
				CASE WHEN frequency='week' THEN (date_trunc('week',$2::date)::date - period_start)/7
					ELSE (extract(year FROM $2::date)-extract(year FROM period_start))*12
						+extract(month FROM $2::date)-extract(month FROM period_start) END AS distance
			FROM done_periods d WHERE completed >= occurrences
		), streaks AS (
			SELECT habit_id,count(*)::int AS streak
			FROM (
				SELECT a.*,min(distance) OVER (PARTITION BY habit_id) AS latest
				FROM achieved a
			) ranked
			WHERE latest <= 1 AND distance = latest + position - 1
			GROUP BY habit_id
		)
		SELECT t.habit_id,t.frequency,t.occurrences,coalesce(d.completed,0) AS completed,coalesce(s.streak,0) AS streak
		FROM active_targets t
		LEFT JOIN done_periods d ON d.habit_id=t.habit_id AND d.period_start=date_trunc(t.frequency,$2::date)::date
		LEFT JOIN streaks s ON s.habit_id=t.habit_id`,
		[ownerId, today]
	);
	return result.rows;
}
