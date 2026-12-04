SELECT "createdAt" AS created_at, EXISTS (
				 SELECT 1 FROM billing_payments WHERE user_id=$1 AND NOT voided AND period_end>now()
				) AS paid FROM "user" WHERE id=$1 FOR UPDATE