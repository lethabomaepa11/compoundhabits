UPDATE app_reminder_deliveries SET sent_at = now()
WHERE endpoint = $1 AND notify_at = $2;
