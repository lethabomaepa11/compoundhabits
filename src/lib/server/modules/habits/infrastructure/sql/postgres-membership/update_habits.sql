UPDATE habits h SET system_id=$3
		 FROM unnest($1::uuid[], $2::uuid[]) AS selected(id, current_system)
		 WHERE h.id=selected.id AND h.user_id=$4
		 AND h.system_id IS NOT DISTINCT FROM selected.current_system