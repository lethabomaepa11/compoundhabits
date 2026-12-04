import insert_interpretation_limits from './sql/server/insert_interpretation_limits.sql?raw';
import delete_capture_usage from './sql/server/delete_capture_usage.sql?raw';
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
	const limit = await getDB().query<{ attempts: number }>(insert_interpretation_limits, [user.id]);
	if (limit.rows[0].attempts > 10) error(429, 'Please wait a minute before trying again.');
	const requestId = crypto.randomUUID();
	await reserveCapture(user.id, requestId);
	try {
		return json(await suggestHabit(goal));
	} catch {
		await getDB().query(delete_capture_usage, [user.id, requestId]);
		error(502, 'Could not suggest an action. Your words are still here.');
	}
};
