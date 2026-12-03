CREATE TABLE earned_ai_access (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  reason text NOT NULL,
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (user_id, reason)
);
