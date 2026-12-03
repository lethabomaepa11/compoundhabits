import { redirect } from '@sveltejs/kit';
import { billingStatus } from '#lib/server/billing.js';
import { waitlistStatus } from '#lib/server/waitlist.js';
import type { PageServerLoad } from './$types';
export const load: PageServerLoad = async ({ locals, depends }) => {
	if (!locals.user) redirect(303, '/login');
	depends('app:billing');
	const [billing, waitlist] = await Promise.all([
		billingStatus(locals.user.id),
		waitlistStatus(locals.user.id)
	]);
	return { billing, waitlist };
};
