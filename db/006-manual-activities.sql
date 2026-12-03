ALTER TABLE activities
  ALTER COLUMN entry_id DROP NOT NULL,
  ADD COLUMN source text NOT NULL DEFAULT 'reviewed',
  ADD COLUMN reversed_at timestamptz,
  ADD CONSTRAINT activities_source_entry CHECK (
    (source = 'reviewed' AND entry_id IS NOT NULL) OR
    (source = 'manual' AND entry_id IS NULL)
  ),
  ADD UNIQUE (id, user_id);

CREATE TABLE habit_targets (
  user_id text NOT NULL,
  habit_id uuid NOT NULL,
  effective_on date NOT NULL,
  frequency text NOT NULL CHECK (frequency IN ('week', 'month')),
  occurrences integer NOT NULL CHECK (occurrences > 0),
  PRIMARY KEY (habit_id, effective_on),
  FOREIGN KEY (habit_id, user_id) REFERENCES habits(id, user_id) ON DELETE CASCADE
);

CREATE TABLE habit_aliases (
  user_id text NOT NULL,
  habit_id uuid NOT NULL,
  alias text NOT NULL CHECK (length(btrim(alias)) BETWEEN 1 AND 120),
  FOREIGN KEY (habit_id, user_id) REFERENCES habits(id, user_id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX habit_aliases_unique ON habit_aliases(habit_id, lower(btrim(alias)));

CREATE TABLE manual_activity_receipts (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  request_id uuid NOT NULL,
  fingerprint text NOT NULL,
  activity_id uuid,
  PRIMARY KEY (user_id, request_id),
  FOREIGN KEY (activity_id, user_id) REFERENCES activities(id, user_id)
);
