import with_reminder_push_subscriptions from './sql/push-reminder-dispatcher/with_reminder_push_subscriptions.sql?raw';
import claimAppReminders from './sql/push-reminder-dispatcher/claim-app-reminders.sql?raw';
import completeAppReminder from './sql/push-reminder-dispatcher/complete-app-reminder.sql?raw';
import update_reminder_deliveries from './sql/push-reminder-dispatcher/update_reminder_deliveries.sql?raw';
import delete_reminder_push_subscriptions from './sql/push-reminder-dispatcher/delete_reminder_push_subscriptions.sql?raw';
import { sendNotification } from 'web-push';
import { env } from '#lib/server/env.js';
import { getDB } from '#lib/server/db.js';

type PushEndpoint = {
	endpoint: string;
	p256dh: string;
	auth: string;
	notify_at: Date;
};

type HabitDelivery = PushEndpoint & {
	habit_id: string;
	scheduled_on: string;
};

export async function dispatchPushReminders() {
	const db = getDB();
	const [habitReminders, appReminders] = await Promise.all([
		db.query<HabitDelivery>(with_reminder_push_subscriptions),
		db.query<PushEndpoint & { slot: number }>(claimAppReminders)
	]);
	const due = [...habitReminders.rows, ...appReminders.rows];
	const useKeys = {
		subject: env.VAPID_SUBJECT,
		publicKey: env.VAPID_PUBLIC_KEY,
		privateKey: env.VAPID_PRIVATE_KEY
	};
	let delivered = 0;
	await Promise.all(
		due.map(async (row) => {
			const habit = 'habit_id' in row ? row : null;
			try {
				await sendNotification(
					{ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
					JSON.stringify({
						tag: habit
							? habit.habit_id + ':' + habit.scheduled_on
							: 'daily-reflection-' + ('slot' in row ? row.slot : 3)
					}),
					{ vapidDetails: useKeys, timeout: 8000, TTL: 300 }
				);
				if (habit) {
					await db.query(update_reminder_deliveries, [
						habit.endpoint,
						habit.habit_id,
						habit.scheduled_on,
						habit.notify_at
					]);
				} else {
					await db.query(completeAppReminder, [row.endpoint, row.notify_at]);
				}
				delivered++;
			} catch (cause) {
				const status = (cause as { statusCode?: number }).statusCode;
				if (status === 404 || status === 410)
					await db.query(delete_reminder_push_subscriptions, [row.endpoint]);
			}
		})
	);
	return { claimed: due.length, delivered };
}
