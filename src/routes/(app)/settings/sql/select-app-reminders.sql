SELECT enabled, ARRAY(SELECT left(t::text, 5) FROM unnest(times) t) AS times
FROM app_reminder_settings WHERE user_id = $1;
