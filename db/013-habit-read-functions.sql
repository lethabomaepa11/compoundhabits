CREATE FUNCTION compoundhabits_ai_access(text)
RETURNS TABLE(created_at timestamptz, paid_until timestamptz, earned_until timestamptz)
LANGUAGE sql STABLE AS $$
SELECT
			u."createdAt"::timestamptz AS created_at,
			(SELECT max(period_end) FROM billing_payments WHERE user_id=$1 AND NOT voided) AS paid_until,
			(SELECT max(expires_at) FROM earned_ai_access WHERE user_id=$1) AS earned_until
			FROM "user" u WHERE u.id=$1
$$;

CREATE FUNCTION compoundhabits_current_targets(text,date)
RETURNS TABLE(habit_id uuid, frequency text, occurrences integer, completed integer, streak integer, points integer)
LANGUAGE sql STABLE AS $$
WITH versions AS (
			SELECT habit_id,frequency,occurrences,effective_on,
				lead(effective_on) OVER (PARTITION BY habit_id ORDER BY effective_on) AS ends_on
			FROM habit_targets WHERE user_id=$1
		), active_targets AS (
			SELECT DISTINCT ON (habit_id) habit_id, frequency, occurrences, effective_on
			FROM versions WHERE effective_on <= $2::date
			ORDER BY habit_id, effective_on DESC
		), done_periods AS (
			SELECT t.habit_id, t.frequency, t.occurrences,
				date_trunc(t.frequency,a.occurred_on)::date AS period_start,
				count(*)::int AS completed
			FROM versions t
			JOIN activities a ON a.habit_id=t.habit_id AND a.user_id=$1
				AND a.reversed_at IS NULL AND a.occurred_on <= $2::date
				AND a.occurred_on >= t.effective_on
				AND (t.ends_on IS NULL OR a.occurred_on < t.ends_on)
			GROUP BY t.habit_id,t.frequency,t.occurrences,period_start
		), achieved AS (
			SELECT d.*,
				row_number() OVER (PARTITION BY habit_id ORDER BY period_start DESC) AS position,
				CASE WHEN frequency='week' THEN (date_trunc('week',$2::date)::date - period_start)/7
					ELSE (extract(year FROM $2::date)-extract(year FROM period_start))*12
						+extract(month FROM $2::date)-extract(month FROM period_start) END AS distance
			FROM done_periods d JOIN active_targets t USING(habit_id,frequency)
			WHERE d.completed >= d.occurrences
		), streaks AS (
			SELECT habit_id,count(*)::int AS streak
			FROM (
				SELECT a.*,min(distance) OVER (PARTITION BY habit_id) AS latest
				FROM achieved a
			) ranked
			WHERE latest <= 1 AND distance = latest + position - 1
			GROUP BY habit_id
		)
		SELECT t.habit_id,t.frequency,t.occurrences,coalesce(d.completed,0) AS completed,coalesce(s.streak,0) AS streak,
			((SELECT count(*) FROM activities a WHERE a.user_id=$1 AND a.habit_id=t.habit_id AND a.reversed_at IS NULL)
			+ (SELECT count(*) * 5 FROM done_periods p WHERE p.habit_id=t.habit_id AND p.completed>=p.occurrences)
			+ (SELECT count(*) * 3 FROM done_periods p WHERE p.habit_id=t.habit_id AND p.completed>=p.occurrences
				AND EXISTS (SELECT 1 FROM done_periods previous WHERE previous.habit_id=p.habit_id
					AND previous.frequency=p.frequency AND previous.completed>=previous.occurrences
					AND previous.period_start=p.period_start - CASE WHEN p.frequency='week' THEN interval '7 days' ELSE interval '1 month' END))
			+ (SELECT count(*) FROM reminder_occurrences o JOIN activities a ON a.id=o.activity_id AND a.user_id=o.user_id
				WHERE o.user_id=$1 AND o.habit_id=t.habit_id AND a.reversed_at IS NULL))::int AS points
		FROM active_targets t
		LEFT JOIN done_periods d ON d.habit_id=t.habit_id AND d.frequency=t.frequency
			AND d.period_start=date_trunc(t.frequency,$2::date)::date AND d.occurrences=t.occurrences
		LEFT JOIN streaks s ON s.habit_id=t.habit_id
$$;
