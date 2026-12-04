UPDATE reminder_deliveries SET sent_at=now()
				 WHERE endpoint=$1 AND habit_id=$2 AND scheduled_on=$3 AND notify_at=$4