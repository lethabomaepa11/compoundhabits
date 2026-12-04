import { error, json, type RequestHandler } from '@sveltejs/kit';
import { z } from 'zod';
import { aiAccess } from '#lib/server/modules/access/ai-access.js';
import { reserveCapture } from '#lib/server/billing.js';
import { getDB } from '#lib/server/db.js';
import { readBody, requireSameOrigin, requireUser } from '#lib/server/http.js';
import { suggestHabit } from '#lib/server/modules/habits/infrastructure/groq-habit-coach.js';

const request = z.strictObject({ goal: z.string().trim().min(4).max(280) });
export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	const { goal } = await readBody(event.request, request);
	if (!(await aiAccess(user.id)).active)
		error(403, 'Your AI access has ended. You can still create a habit manually.');
	const limit = await getDB().query<{ attempts: number }>(
		`INSERT INTO interpretation_limits(user_id) VALUES ($1)
		 ON CONFLICT (user_id) DO UPDATE SET
		 attempts=CASE WHEN interpretation_limits.window_started<now()-interval '1 minute' THEN 1 ELSE interpretation_limits.attempts+1 END,
		 window_started=CASE WHEN interpretation_limits.window_started<now()-interval '1 minute' THEN now() ELSE interpretation_limits.window_started END
		 RETURNING attempts`,
		[user.id]
	);
	if (limit.rows[0].attempts > 10) error(429, 'Please wait a minute before trying again.');
	const requestId = crypto.randomUUID();
	await reserveCapture(user.id, requestId);
	try {
		return json(await suggestHabit(goal));
	} catch {
		await getDB().query('DELETE FROM capture_usage WHERE user_id=$1 AND request_id=$2', [
			user.id,
			requestId
		]);
		error(502, 'Could not suggest an action. Your words are still here.');
	}
};
