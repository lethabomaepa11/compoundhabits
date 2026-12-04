ALTER TABLE reminder_occurrences
  ADD COLUMN activity_id uuid,
  ADD FOREIGN KEY (activity_id,user_id) REFERENCES activities(id,user_id);
