import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { verifyPayment } from '#lib/server/billing.js';
import { readBody, requireSameOrigin, requireUser } from '#lib/server/http.js';
import type { RequestHandler } from './$types';
export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	const { reference } = await readBody(
		event.request,
		z.object({ reference: z.string().regex(/^[a-zA-Z0-9_-]{1,150}$/) })
	);
	await verifyPayment(reference, user.id);
	return json({ success: true });
};
