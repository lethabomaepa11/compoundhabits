import { building } from '$app/env';
import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { getAuth } from '#lib/server/auth.js';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = null;
	if (building) return resolve(event);
	const auth = getAuth();
	if (event.url.pathname.startsWith('/api/auth/')) {
		// Replace any client-supplied value with the address established by the adapter.
		const headers = new Headers(event.request.headers);
		headers.set('x-compound-client-ip', event.getClientAddress());
		event = { ...event, request: new Request(event.request, { headers }) };
	}
	if (!event.url.pathname.startsWith('/api/auth/')) {
		const session = await auth.api.getSession({ headers: event.request.headers });
		event.locals.user = session?.user ?? null;
		if (event.locals.user && ['/login', '/signup'].includes(event.url.pathname)) redirect(303, '/');
	}
	const response = await svelteKitHandler({ event, resolve, auth, building });
	response.headers.set('Cache-Control', 'private, no-store');
	return response;
};
