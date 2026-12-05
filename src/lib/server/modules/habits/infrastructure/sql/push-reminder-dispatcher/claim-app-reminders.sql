WITH due AS (
	SELECT DISTINCT p.endpoint, p.p256dh, p.auth, schedule.notify_at, slot.position::integer AS slot
	FROM reminder_push_subscriptions p
	JOIN app_reminder_settings r ON r.user_id = p.user_id AND r.enabled
	CROSS JOIN LATERAL unnest(r.times) WITH ORDINALITY AS slot(local_time, position)
	CROSS JOIN (VALUES (0), (1)) AS day_offset(days_ago)
	CROSS JOIN LATERAL (
		SELECT ((((now() AT TIME ZONE p.time_zone)::date - day_offset.days_ago) + slot.local_time)
			AT TIME ZONE p.time_zone) AS notify_at
	) schedule
	LEFT JOIN app_reminder_deliveries d
		ON d.endpoint = p.endpoint AND d.notify_at = schedule.notify_at
	WHERE schedule.notify_at BETWEEN now() - interval '30 minutes' AND now()
		AND d.sent_at IS NULL AND coalesce(d.claimed_until, '-infinity') <= now()
	ORDER BY schedule.notify_at, p.endpoint
	LIMIT 20
), claimed AS (
	INSERT INTO app_reminder_deliveries (endpoint, notify_at, claimed_until)
	SELECT endpoint, notify_at, now() + interval '5 minutes' FROM due
	ON CONFLICT (endpoint, notify_at) DO UPDATE SET claimed_until = excluded.claimed_until
	WHERE app_reminder_deliveries.sent_at IS NULL AND app_reminder_deliveries.claimed_until <= now()
	RETURNING endpoint, notify_at
)
SELECT due.* FROM due JOIN claimed USING (endpoint, notify_at);
