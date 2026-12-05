CREATE TABLE activation_milestones (
	user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
	stage text NOT NULL CHECK (stage IN ('capture_submitted', 'review_shown')),
	first_at timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (user_id, stage)
);

CREATE TABLE product_feedback (
	user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
	id uuid NOT NULL,
	context text NOT NULL CHECK (context IN ('review', 'settings', 'save_error')),
	rating text NOT NULL CHECK (rating IN ('yes', 'partly', 'no', 'report')),
	reason text CHECK (reason IN ('wrong_habit', 'wrong_date', 'missed_item', 'setback_as_win', 'other')),
	note text CHECK (char_length(note) <= 500),
	created_at timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (user_id, id)
);

CREATE INDEX product_feedback_created ON product_feedback (created_at);
