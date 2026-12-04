SELECT id FROM habit_systems WHERE user_id = $1 AND id = $2 FOR UPDATE;
