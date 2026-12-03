CREATE TABLE habit_reminders (
  user_id text NOT NULL,
  habit_id uuid NOT NULL,
  local_time time NOT NULL,
  weekdays smallint[] NOT NULL CHECK (
    cardinality(weekdays) BETWEEN 1 AND 7 AND weekdays <@ ARRAY[1,2,3,4,5,6,7]::smallint[]
  ),
  PRIMARY KEY (habit_id, user_id),
  FOREIGN KEY (habit_id,user_id) REFERENCES habits(id,user_id) ON DELETE CASCADE
);

CREATE TABLE reminder_occurrences (
  user_id text NOT NULL,
  habit_id uuid NOT NULL,
  scheduled_on date NOT NULL,
  closed_at timestamptz,
  snoozed_until timestamptz,
  PRIMARY KEY (habit_id,user_id,scheduled_on),
  FOREIGN KEY (habit_id,user_id) REFERENCES habits(id,user_id) ON DELETE CASCADE
);
