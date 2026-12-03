import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { getDB } from '#lib/server/db.js';
import { requireSameOrigin, requireUser, readBody } from '#lib/server/http.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	await readBody(event.request, z.object({ monthlyPriceCents: z.literal(4900) }).strict());
	await getDB().query(
		'INSERT INTO pro_waitlist(user_id,monthly_price_cents) VALUES($1,4900) ON CONFLICT(user_id) DO NOTHING',
		[user.id]
	);
	return json({ joined: true });
};
export const DELETE: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	await getDB().query('DELETE FROM pro_waitlist WHERE user_id=$1', [user.id]);
	return json({ joined: false });
};
