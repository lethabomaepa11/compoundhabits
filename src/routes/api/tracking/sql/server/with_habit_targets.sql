WITH active AS (
					SELECT habit_id,frequency,occurrences FROM habit_targets
					WHERE user_id=$1 AND habit_id=$2 AND effective_on<=$3::date
					ORDER BY effective_on DESC LIMIT 1
				)
				INSERT INTO habit_targets(user_id,habit_id,effective_on,frequency,occurrences)
				SELECT $1,habit_id,(date_trunc(frequency,$3::date) +
					CASE WHEN frequency='week' THEN interval '7 days' ELSE interval '1 month' END)::date,
					$4,$5 FROM active
				ON CONFLICT (habit_id,effective_on) DO UPDATE SET frequency=excluded.frequency, occurrences=excluded.occurrences