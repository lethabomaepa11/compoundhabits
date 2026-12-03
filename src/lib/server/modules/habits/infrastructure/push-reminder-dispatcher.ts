import { sendNotification } from 'web-push';
import { env } from '#lib/server/env.js';
import { getDB } from '#lib/server/db.js';

type Delivery = {
	endpoint: string;
	p256dh: string;
	auth: string;
	habit_id: string;
	scheduled_on: string;
	notify_at: Date;
};

export async function dispatchPushReminders() {
	const db = getDB();
	const due = await db.query<Delivery>(
		`WITH pending AS (
			SELECT p.endpoint,r.user_id,r.habit_id,c.local_today::date AS scheduled_on,p.p256dh,p.auth,
				coalesce(o.snoozed_until,(c.local_today::date+r.local_time) AT TIME ZONE p.time_zone) AS notify_at
			FROM reminder_push_subscriptions p JOIN habit_reminders r ON r.user_id=p.user_id
			CROSS JOIN LATERAL (SELECT now() AT TIME ZONE p.time_zone AS local_today) c
			LEFT JOIN reminder_occurrences o ON o.user_id=r.user_id AND o.habit_id=r.habit_id AND o.scheduled_on=c.local_today::date
			LEFT JOIN LATERAL (
				SELECT effective_on,frequency,occurrences FROM habit_targets
				WHERE user_id=r.user_id AND habit_id=r.habit_id AND effective_on<=c.local_today::date
				ORDER BY effective_on DESC LIMIT 1
			) t ON true
			WHERE extract(isodow FROM c.local_today)=ANY(r.weekdays) AND o.closed_at IS NULL
			  AND (t.occurrences IS NULL OR t.occurrences > (
				SELECT count(*) FROM activities WHERE user_id=r.user_id AND habit_id=r.habit_id
					AND reversed_at IS NULL AND occurred_on<=c.local_today::date
					AND occurred_on>=greatest(t.effective_on,date_trunc(t.frequency,c.local_today)::date)
			  ))
		), candidates AS (
			SELECT p.* FROM pending p LEFT JOIN reminder_deliveries d
				USING(endpoint,habit_id,scheduled_on,notify_at)
			WHERE p.notify_at<=now() AND d.sent_at IS NULL AND coalesce(d.claimed_until,'-infinity')<=now()
			ORDER BY p.notify_at,p.endpoint,p.habit_id LIMIT 20
		), claimed AS (
			INSERT INTO reminder_deliveries(endpoint,user_id,habit_id,scheduled_on,notify_at,claimed_until)
			SELECT endpoint,user_id,habit_id,scheduled_on,notify_at,now()+interval '5 minutes' FROM candidates
			ON CONFLICT(endpoint,habit_id,scheduled_on,notify_at) DO UPDATE SET claimed_until=excluded.claimed_until
			WHERE reminder_deliveries.sent_at IS NULL AND reminder_deliveries.claimed_until<=now()
			RETURNING *
		)
		SELECT c.endpoint,p.p256dh,p.auth,c.habit_id,c.scheduled_on::text,c.notify_at
		FROM claimed c JOIN candidates p USING(endpoint,habit_id,scheduled_on,notify_at)`
	);
	const useKeys = {
		subject: env.VAPID_SUBJECT,
		publicKey: env.VAPID_PUBLIC_KEY,
		privateKey: env.VAPID_PRIVATE_KEY
	};
	let delivered = 0;
	await Promise.all(
		due.rows.map(async (row) => {
			try {
				await sendNotification(
					{ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
					JSON.stringify({ tag: row.habit_id + ':' + row.scheduled_on }),
					{ vapidDetails: useKeys, timeout: 8000, TTL: 300 }
				);
				await db.query(
					`UPDATE reminder_deliveries SET sent_at=now()
				 WHERE endpoint=$1 AND habit_id=$2 AND scheduled_on=$3 AND notify_at=$4`,
					[row.endpoint, row.habit_id, row.scheduled_on, row.notify_at]
				);
				delivered++;
			} catch (cause) {
				const status = (cause as { statusCode?: number }).statusCode;
				if (status === 404 || status === 410)
					await db.query('DELETE FROM reminder_push_subscriptions WHERE endpoint=$1', [
						row.endpoint
					]);
			}
		})
	);
	return { claimed: due.rows.length, delivered };
}
