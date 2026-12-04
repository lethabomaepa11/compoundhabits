import with_reminder_push_subscriptions from './sql/push-reminder-dispatcher/with_reminder_push_subscriptions.sql?raw';
import update_reminder_deliveries from './sql/push-reminder-dispatcher/update_reminder_deliveries.sql?raw';
import delete_reminder_push_subscriptions from './sql/push-reminder-dispatcher/delete_reminder_push_subscriptions.sql?raw';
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
	const due = await db.query<Delivery>(with_reminder_push_subscriptions);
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
				await db.query(update_reminder_deliveries, [
					row.endpoint,
					row.habit_id,
					row.scheduled_on,
					row.notify_at
				]);
				delivered++;
			} catch (cause) {
				const status = (cause as { statusCode?: number }).statusCode;
				if (status === 404 || status === 410)
					await db.query(delete_reminder_push_subscriptions, [row.endpoint]);
			}
		})
	);
	return { claimed: due.rows.length, delivered };
}
