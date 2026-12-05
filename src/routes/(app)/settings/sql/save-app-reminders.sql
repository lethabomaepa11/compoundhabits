INSERT INTO app_reminder_settings (user_id, enabled, times)
VALUES ($1, $2, $3::time[])
ON CONFLICT (user_id) DO UPDATE SET enabled = excluded.enabled, times = excluded.times;
