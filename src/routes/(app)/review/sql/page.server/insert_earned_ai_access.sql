INSERT INTO earned_ai_access(user_id,reason,expires_at)
					 SELECT $1,$2,greatest(now(),$3::timestamptz,max(expires_at)) + $4 * interval '1 day'
					 FROM earned_ai_access WHERE user_id=$1