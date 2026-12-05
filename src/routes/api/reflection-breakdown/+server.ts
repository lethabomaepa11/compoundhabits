import { error, json } from '@sveltejs/kit';
import { getDB } from '#lib/server/db.js';
import { readBody, requireSameOrigin, requireUser } from '#lib/server/http.js';
import { inputSchema } from '#lib/server/intent.js';
import { splitReflection } from '#lib/server/reflect.js';
import { recordMilestone } from '#lib/server/product-insights.js';
import { PostgresPreviewRepository } from '#lib/server/modules/habits/infrastructure/postgres-preview.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	const input = await readBody(event.request, inputSchema);
	await recordMilestone(user.id, 'capture_submitted');
	const repository = new PostgresPreviewRepository(getDB(), user.id);
	if ((await repository.countAttempt()) > 10)
		error(429, 'Please wait a minute before reviewing another entry.');
	try {
		return json({ items: await splitReflection(input.text, input.timeZone) });
	} catch {
		error(502, 'Could not break down this reflection right now. Your words are still here.');
	}
};
