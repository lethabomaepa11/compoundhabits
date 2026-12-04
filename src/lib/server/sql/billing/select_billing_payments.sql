
 SELECT (SELECT max(period_end) FROM billing_payments WHERE user_id=$1 AND NOT voided) AS paid_until,
 (SELECT status FROM billing_accounts WHERE user_id=$1) AS status,
 (SELECT subscription_code FROM billing_accounts WHERE user_id=$1) AS subscription_code,
 (SELECT count(*)::int FROM capture_usage WHERE user_id=$1 AND created_at >= date_trunc('month',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') AS used