CREATE TABLE IF NOT EXISTS habit_systems (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Personal',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS habit_systems_user_name ON habit_systems(user_id, lower(name));
CREATE TABLE IF NOT EXISTS habits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  system_id uuid,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id),
  FOREIGN KEY (system_id, user_id) REFERENCES habit_systems(id, user_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS habits_user_name ON habits(user_id, lower(name));
CREATE INDEX IF NOT EXISTS habits_search ON habits USING gin(to_tsvector('english', name || ' ' || description));
CREATE TABLE IF NOT EXISTS entries (
  id uuid PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  text text NOT NULL CHECK (length(text) BETWEEN 4 AND 2000),
  proposal jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'committed')),
  result jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
CREATE INDEX IF NOT EXISTS entries_user_created ON entries(user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  habit_id uuid NOT NULL,
  entry_id uuid NOT NULL UNIQUE,
  text text NOT NULL,
  occurred_on date NOT NULL,
  quantity numeric CHECK (quantity >= 0),
  unit text,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (habit_id, user_id) REFERENCES habits(id, user_id),
  FOREIGN KEY (entry_id, user_id) REFERENCES entries(id, user_id)
);
CREATE INDEX IF NOT EXISTS activities_user_date ON activities(user_id, occurred_on DESC);
CREATE INDEX IF NOT EXISTS activities_habit ON activities(habit_id, occurred_on DESC);
