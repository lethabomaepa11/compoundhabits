CREATE TABLE IF NOT EXISTS entry_replies (
 parent_id uuid PRIMARY KEY,
 reply_id uuid NOT NULL UNIQUE,
 user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
 FOREIGN KEY (parent_id,user_id) REFERENCES entries(id,user_id),
 FOREIGN KEY (reply_id,user_id) REFERENCES entries(id,user_id)
);
