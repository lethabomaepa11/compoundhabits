SELECT a.id,a.text,a.habit_id,h.name AS habit_name,a.occurred_on::text,a.quantity,a.unit, a.outcome
      FROM activities a JOIN habits h ON h.id=a.habit_id AND h.user_id=a.user_id
      WHERE a.user_id=$1 AND a.reversed_at IS NULL ORDER BY a.created_at DESC LIMIT 30