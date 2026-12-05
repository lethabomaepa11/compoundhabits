CREATE TABLE app_reminder_settings (
	user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
	enabled boolean NOT NULL DEFAULT false,
	times time[] NOT NULL DEFAULT ARRAY['09:00', '12:00', '21:00']::time[],
	CHECK (cardinality(times) = 3)
);

CREATE TABLE app_reminder_deliveries (
	endpoint text NOT NULL REFERENCES reminder_push_subscriptions(endpoint) ON DELETE CASCADE,
	notify_at timestamptz NOT NULL,
	claimed_until timestamptz NOT NULL,
	sent_at timestamptz,
	PRIMARY KEY (endpoint, notify_at)
);
