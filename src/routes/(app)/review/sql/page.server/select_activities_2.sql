SELECT h.name,count(*)::int AS completions,count(DISTINCT a.occurred_on)::int AS days
			 FROM activities a JOIN habits h ON h.id=a.habit_id AND h.user_id=a.user_id
			 WHERE a.user_id=$1 AND a.occurred_on >= $2 AND a.occurred_on < $3 AND a.reversed_at IS NULL AND a.outcome = 'completed'
			 GROUP BY h.id ORDER BY completions DESC LIMIT 12