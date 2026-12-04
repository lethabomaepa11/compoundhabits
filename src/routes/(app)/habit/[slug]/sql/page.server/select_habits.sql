SELECT h.id,h.name,h.description,h.system_id,s.name AS system_name FROM habits h
     LEFT JOIN habit_systems s ON s.id=h.system_id AND s.user_id=h.user_id WHERE h.id=$1 AND h.user_id=$2