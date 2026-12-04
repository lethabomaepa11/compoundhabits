INSERT INTO habits(user_id,system_id,name,description) VALUES ($1,$2,$3,$4)
			ON CONFLICT (user_id, lower(name)) DO UPDATE SET name=habits.name RETURNING *