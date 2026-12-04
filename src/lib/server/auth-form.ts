import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { parseSetCookieHeader, toCookieOptions } from 'better-auth/cookies';
import { getAuth } from './auth.js';
import { requireSameOrigin } from './http.js';

export function submitAuthForm(mode: 'sign-up' | 'sign-in') {
	return async (event: RequestEvent) => {
		requireSameOrigin(event);
		const fields = await event.request.formData();
		const headers = new Headers(event.request.headers);
		headers.set('content-type', 'application/json');
		headers.delete('content-length');
		headers.set('x-compound-client-ip', event.getClientAddress());
		const result = await getAuth().handler(
			new Request(new URL('/api/auth/' + mode + '/email', event.url), {
				method: 'POST',
				headers,
				body: JSON.stringify({
					email: String(fields.get('email') ?? '').trim(),
					password: fields.get('password'),
					...(mode === 'sign-up' ? { name: String(fields.get('name') ?? '').trim() } : {})
				})
			})
		);
		if (!result.ok) {
			const details = await result.json().catch(() => null);
			return fail(result.status, { message: details?.message || 'Please try again.' });
		}
		for (const value of result.headers.getSetCookie()) {
			for (const [name, attributes] of parseSetCookieHeader(value)) {
				event.cookies.set(name, attributes.value, {
					...toCookieOptions(attributes),
					path: attributes.path || '/'
				});
			}
		}
		redirect(303, '/');
	};
}
