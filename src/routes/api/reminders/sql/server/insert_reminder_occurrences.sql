INSERT INTO reminder_occurrences(user_id,habit_id,scheduled_on,closed_at,snoozed_until)
			 SELECT user_id,habit_id,$3,CASE WHEN $4='skip' THEN now() END,
			 CASE WHEN $4='snooze' THEN now()+interval '15 minutes' END
			 FROM habit_reminders WHERE user_id=$1 AND habit_id=$2
			 ON CONFLICT(habit_id,user_id,scheduled_on) DO UPDATE
			 SET closed_at=coalesce(reminder_occurrences.closed_at,excluded.closed_at),snoozed_until=excluded.snoozed_until