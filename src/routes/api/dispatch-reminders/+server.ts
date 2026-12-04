import { error, json, type RequestHandler } from '@sveltejs/kit';
import { timingSafeEqual } from 'node:crypto';
import { env } from '#lib/server/env.js';
import { dispatchPushReminders } from '#lib/server/modules/habits/infrastructure/push-reminder-dispatcher.js';

export const GET: RequestHandler = async ({ request }) => {
	if (!env.CRON_SECRET || !env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY || !env.VAPID_SUBJECT)
		error(503, 'Push delivery is unavailable.');
	const actual = Buffer.from(request.headers.get('authorization') || '');
	const expected = Buffer.from('Bearer ' + env.CRON_SECRET);
	if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
		error(401, 'Unauthorized.');
	return json(await dispatchPushReminders());
};
