INSERT INTO habit_reminders(user_id,habit_id,local_time,weekdays)
			 SELECT user_id,id,$3,$4 FROM habits WHERE user_id=$1 AND id=$2
			 ON CONFLICT(habit_id,user_id) DO UPDATE SET local_time=excluded.local_time,weekdays=excluded.weekdays