CREATE TABLE planned_tasks (
	user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
	id uuid NOT NULL,
	title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 500),
	due_on date NOT NULL,
	due_time time,
	completed_at timestamptz,
	PRIMARY KEY (user_id, id)
);

CREATE INDEX planned_tasks_due_idx ON planned_tasks (user_id, due_on, due_time);
