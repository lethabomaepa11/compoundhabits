CREATE TABLE reminder_push_subscriptions (
  endpoint text PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  time_zone text NOT NULL
);

CREATE TABLE reminder_deliveries (
  endpoint text NOT NULL REFERENCES reminder_push_subscriptions(endpoint) ON DELETE CASCADE,
  user_id text NOT NULL,
  habit_id uuid NOT NULL,
  scheduled_on date NOT NULL,
  notify_at timestamptz NOT NULL,
  claimed_until timestamptz NOT NULL,
  sent_at timestamptz,
  PRIMARY KEY(endpoint,habit_id,scheduled_on,notify_at),
  FOREIGN KEY(habit_id,user_id) REFERENCES habits(id,user_id) ON DELETE CASCADE
);
