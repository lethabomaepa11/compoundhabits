INSERT INTO habit_targets(user_id,habit_id,effective_on,frequency,occurrences)
				SELECT user_id,id,$3,$4,$5 FROM habits WHERE user_id=$1 AND id=$2
				AND NOT EXISTS (SELECT 1 FROM habit_targets WHERE habit_id=$2 AND user_id=$1)
				ON CONFLICT DO NOTHING