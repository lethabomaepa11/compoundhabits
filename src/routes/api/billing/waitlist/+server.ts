import insert_pro_waitlist from './sql/server/insert_pro_waitlist.sql?raw';
import delete_pro_waitlist from './sql/server/delete_pro_waitlist.sql?raw';
import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { getDB } from '#lib/server/db.js';
import { requireSameOrigin, requireUser, readBody } from '#lib/server/http.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	await readBody(event.request, z.object({ monthlyPriceCents: z.literal(4900) }).strict());
	await getDB().query(insert_pro_waitlist, [user.id]);
	return json({ joined: true });
};
export const DELETE: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	await getDB().query(delete_pro_waitlist, [user.id]);
	return json({ joined: false });
};
