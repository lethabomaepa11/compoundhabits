SELECT count(*) = 3 AND bool_and(outcome = 'missed') AS needs_reflection
FROM (
	SELECT outcome FROM activities
	WHERE user_id = $1 AND habit_id = $2 AND reversed_at IS NULL
	ORDER BY occurred_on DESC, created_at DESC, id DESC
	LIMIT 3
) recent;
