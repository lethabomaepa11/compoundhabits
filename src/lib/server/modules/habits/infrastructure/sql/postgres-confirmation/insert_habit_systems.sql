INSERT INTO habit_systems(user_id,name,description,category) VALUES ($1,$2,$3,$4)
			ON CONFLICT (user_id, lower(name)) DO UPDATE SET name=habit_systems.name RETURNING *