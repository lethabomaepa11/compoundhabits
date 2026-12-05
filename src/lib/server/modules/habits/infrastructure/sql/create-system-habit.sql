WITH habit AS (
	INSERT INTO habits (user_id, system_id, name)
	VALUES ($1, $2, $3)
	RETURNING id
)
INSERT INTO habit_targets (user_id, habit_id, effective_on, frequency, occurrences)
SELECT $1, id, $4, $5, $6 FROM habit;
