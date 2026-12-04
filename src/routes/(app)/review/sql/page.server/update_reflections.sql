UPDATE reflections SET coaching=jsonb_set(coaching,'{experiment}',to_jsonb($4::text))
			 WHERE user_id=$1 AND frequency=$2 AND period_start=$3 AND coaching IS NOT NULL