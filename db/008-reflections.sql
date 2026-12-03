CREATE TABLE reflections (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  frequency text NOT NULL CHECK (frequency IN ('week','month','year')),
  period_start date NOT NULL,
  notes text NOT NULL DEFAULT '',
  benefit text NOT NULL CHECK (benefit IN ('ai-days','coaching')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, frequency, period_start)
);
