import { json } from '@sveltejs/kit';
import { checkout } from '#lib/server/billing.js';
import { requireSameOrigin, requireUser } from '#lib/server/http.js';
import type { RequestHandler } from './$types';
export const POST: RequestHandler = async (event) => {
	requireSameOrigin(event);
	return json({ url: await checkout(requireUser(event)) });
};
