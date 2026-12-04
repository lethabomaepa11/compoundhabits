INSERT INTO reminder_occurrences(user_id,habit_id,scheduled_on,closed_at)
					SELECT user_id,habit_id,$3,now() FROM habit_reminders
					WHERE user_id=$1 AND habit_id=$2 AND extract(isodow FROM $3::date)=ANY(weekdays)
					ON CONFLICT(habit_id,user_id,scheduled_on) DO UPDATE SET closed_at=excluded.closed_at
					WHERE reminder_occurrences.closed_at IS NULL