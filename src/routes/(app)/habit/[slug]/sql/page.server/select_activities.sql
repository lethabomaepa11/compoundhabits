SELECT id,text,habit_id,occurred_on::text,quantity,unit FROM activities
     WHERE habit_id=$1 AND user_id=$2 AND reversed_at IS NULL ORDER BY occurred_on DESC, created_at DESC LIMIT 100