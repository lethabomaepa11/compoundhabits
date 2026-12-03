import { error, json, type RequestHandler } from '@sveltejs/kit';
import { z } from 'zod';
import { env } from '#lib/server/env.js';
import { getDB } from '#lib/server/db.js';
import { localDate } from '#lib/server/intent.js';
import { readBody, requireSameOrigin, requireUser } from '#lib/server/http.js';

const hosts = new Set([
	'fcm.googleapis.com',
	'updates.push.services.mozilla.com',
	'web.push.apple.com',
	'wns2-bl2p.notify.windows.com'
]);
const endpoint = z
	.url()
	.max(1800)
	.refine((value) => {
		const url = new URL(value);
		return (
			url.protocol === 'https:' &&
			!url.port &&
			!url.username &&
			!url.password &&
			(hosts.has(url.hostname) || /^[a-z0-9-]+\.notify\.windows\.com$/.test(url.hostname))
		);
	});
const key = z
	.string()
	.min(16)
	.max(256)
	.regex(/^[A-Za-z0-9_-]+$/);
export const GET: RequestHandler = (event) => {
	requireUser(event);
	return json({ publicKey: env.VAPID_PUBLIC_KEY || null });
};

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	const input = await readBody(
		event.request,
		z.strictObject({
			endpoint,
			keys: z.strictObject({ p256dh: key, auth: key }),
			timeZone: z.string().max(100)
		})
	);
	try {
		localDate(input.timeZone);
	} catch {
		error(400, 'Choose a valid time zone.');
	}
	await getDB().query(
		`INSERT INTO reminder_push_subscriptions(endpoint,user_id,p256dh,auth,time_zone) VALUES ($1,$2,$3,$4,$5)
		 ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id,p256dh=excluded.p256dh,auth=excluded.auth,time_zone=excluded.time_zone`,
		[input.endpoint, user.id, input.keys.p256dh, input.keys.auth, input.timeZone]
	);
	return json({ success: true });
};

export const DELETE: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	const input = await readBody(event.request, z.strictObject({ endpoint }));
	await getDB().query('DELETE FROM reminder_push_subscriptions WHERE endpoint=$1 AND user_id=$2', [
		input.endpoint,
		user.id
	]);
	return json({ success: true });
};
