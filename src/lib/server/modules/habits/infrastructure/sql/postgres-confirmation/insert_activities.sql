INSERT INTO activities(user_id,habit_id,entry_id,text,occurred_on,quantity,unit,outcome)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *, occurred_on::text