INSERT INTO interpretation_limits(user_id) VALUES ($1)
     ON CONFLICT (user_id) DO UPDATE SET
       attempts=CASE WHEN interpretation_limits.window_started < now()-interval '1 minute' THEN 1 ELSE interpretation_limits.attempts+1 END,
       window_started=CASE WHEN interpretation_limits.window_started < now()-interval '1 minute' THEN now() ELSE interpretation_limits.window_started END
     RETURNING attempts