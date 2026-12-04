import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { billingStatus, hostedUrl } from '#lib/server/billing.js';
import { waitlistStatus } from '#lib/server/waitlist.js';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = async ({ locals, depends }) => {
	if (!locals.user) redirect(303, '/login');
	depends('app:billing');
	const [billing, waitlist] = await Promise.all([
		billingStatus(locals.user.id),
		waitlistStatus(locals.user.id)
	]);
	return { billing, waitlist };
};

function billingAction(
	endpoint: 'checkout' | 'manage' | 'waitlist' | 'verify',
	message: string,
	method: 'POST' | 'DELETE' = 'POST'
) {
	return async (event: RequestEvent) => {
		const fields = await event.request.formData();
		const reference = fields.get('reference');
		const origin = event.request.headers.get('origin');
		if (origin !== event.url.origin) return fail(403, { message: 'Invalid request origin.' });
		const body = endpoint === 'waitlist' ? { monthlyPriceCents: 4900 } : { reference };
		let result;
		try {
			const response = await event.fetch('/api/billing/' + endpoint, {
				method,
				headers: { origin, 'content-type': 'application/json', accept: 'application/json' },
				body: method === 'POST' ? JSON.stringify(body) : undefined
			});
			result = await response.json();
			if (!response.ok) return fail(response.status, { message: result.message || 'Please try again.' });
		} catch {
			return fail(502, { message: 'Could not complete the billing request. Please try again.' });
		}
		if (result.url) redirect(303, hostedUrl(result.url), { external: true });
		return { message };
	};
}

export const actions = {
	checkout: billingAction('checkout', ''),
	manage: billingAction('manage', ''),
	join: billingAction('waitlist', "You're on the Pro waitlist."),
	leave: billingAction('waitlist', 'You left the Pro waitlist.', 'DELETE'),
	verify: billingAction('verify', 'Payment verified. Your Pro allowance is ready.')
} satisfies Actions;
