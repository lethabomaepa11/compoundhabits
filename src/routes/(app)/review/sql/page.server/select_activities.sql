SELECT count(*)::int AS entries,count(DISTINCT occurred_on)::int AS days,
			 count(DISTINCT date_trunc('month',occurred_on))::int AS months
			 FROM activities WHERE user_id=$1 AND occurred_on >= $2 AND occurred_on < $3 AND reversed_at IS NULL AND outcome = 'completed'