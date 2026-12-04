import select_billing_accounts from './sql/server/select_billing_accounts.sql?raw';
import { error, json } from '@sveltejs/kit';
import { z } from 'zod';
import { paystack, hostedUrl } from '#lib/server/billing.js';
import { getDB } from '#lib/server/db.js';
import { requireSameOrigin, requireUser } from '#lib/server/http.js';
import type { RequestHandler } from './$types';
export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	const result = await getDB().query<{ subscription_code: string | null }>(
		select_billing_accounts,
		[user.id]
	);
	const code = result.rows[0]?.subscription_code;
	if (!code) error(409, 'Your subscription details are still syncing. Please try again shortly.');
	const data = z
		.object({ link: z.string() })
		.parse(await paystack(`/subscription/${encodeURIComponent(code)}/manage/link`));
	return json({ url: hostedUrl(data.link) });
};
