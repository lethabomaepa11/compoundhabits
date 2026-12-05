import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL for the intended environment.');
const db = new pg.Client({
	connectionString: process.env.DATABASE_URL,
	connectionTimeoutMillis: 15000
});
await db.connect();
try {
	const {
		rows: [funnel]
	} = await db.query(`
		WITH cohort AS (
			SELECT id, "createdAt" AS joined FROM "user"
			WHERE "createdAt" >= now() - interval '30 days' AND email NOT LIKE '%@example.com'
		), activation AS (
			SELECT c.*, saved.created_at AS first_save, saved.source, saved.occurred_on,
				EXISTS (
					SELECT 1 FROM activities a WHERE a.user_id = c.id
						AND a.created_at > saved.created_at AND a.created_at <= c.joined + interval '7 days'
						AND a.occurred_on <> saved.occurred_on AND a.reversed_at IS NULL
				) AS returned
			FROM cohort c LEFT JOIN LATERAL (
				SELECT created_at, source, occurred_on FROM activities
				WHERE user_id = c.id AND created_at >= c.joined AND reversed_at IS NULL
				ORDER BY created_at, id LIMIT 1
			) saved ON true
		)
		SELECT count(*)::int AS signups,
			count(submitted.user_id)::int AS capture_submitted,
			count(shown.user_id)::int AS review_shown,
			count(*) FILTER (WHERE joined <= now() - interval '24 hours')::int AS eligible_for_first_day,
			count(*) FILTER (WHERE joined <= now() - interval '24 hours' AND first_save <= joined + interval '24 hours')::int AS first_saved_within_day,
			count(*) FILTER (WHERE joined <= now() - interval '24 hours' AND first_save <= joined + interval '24 hours' AND source = 'manual')::int AS manual_first_saves,
			count(*) FILTER (WHERE joined <= now() - interval '7 days' AND first_save <= joined + interval '24 hours')::int AS eligible_activated_for_return,
			count(*) FILTER (WHERE joined <= now() - interval '7 days' AND first_save <= joined + interval '24 hours' AND returned)::int AS logged_on_another_day_within_week
		FROM activation a
		LEFT JOIN activation_milestones submitted ON submitted.user_id = a.id AND submitted.stage = 'capture_submitted'
		LEFT JOIN activation_milestones shown ON shown.user_id = a.id AND shown.stage = 'review_shown'
	`);
	const { rows: feedback } = await db.query(`
		SELECT context, rating, reason, count(*)::int AS responses
		FROM product_feedback f JOIN "user" u ON u.id = f.user_id
		WHERE f.created_at >= now() - interval '30 days' AND u.email NOT LIKE '%@example.com'
		GROUP BY context, rating, reason ORDER BY responses DESC, context, rating, reason
	`);
	console.log(JSON.stringify({ windowDays: 30, funnel, feedback }, null, 2));
} finally {
	await db.end();
}
