SELECT h.id,h.name,h.description,h.system_id,count(a.id)::int AS activity_count,max(a.occurred_on)::text AS last_activity,
				ARRAY(SELECT alias FROM habit_aliases x WHERE x.habit_id=h.id AND x.user_id=h.user_id ORDER BY alias) AS aliases
             FROM habits h LEFT JOIN activities a ON a.habit_id=h.id AND a.user_id=h.user_id AND a.reversed_at IS NULL AND a.outcome = 'completed'
             WHERE h.user_id=$1 GROUP BY h.id ORDER BY h.created_at DESC