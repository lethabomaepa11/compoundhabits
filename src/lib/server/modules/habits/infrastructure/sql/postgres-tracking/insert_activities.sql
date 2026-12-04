INSERT INTO activities(user_id,habit_id,text,occurred_on,source)
				 SELECT user_id,id,COALESCE(NULLIF($3,''),name),$4,'manual'
				 FROM habits WHERE user_id=$1 AND id=$2 RETURNING id