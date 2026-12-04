INSERT INTO habit_systems(user_id,name) VALUES ($1,$2)
			 ON CONFLICT(user_id,lower(name)) DO NOTHING RETURNING id