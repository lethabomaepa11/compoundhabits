INSERT INTO activities(user_id,habit_id,entry_id,text,occurred_on,quantity,unit)
			VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *, occurred_on::text