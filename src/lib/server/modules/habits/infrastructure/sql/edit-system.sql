UPDATE habit_systems SET name = $2, description = $3 WHERE user_id = $1 AND id = $4 RETURNING id;
