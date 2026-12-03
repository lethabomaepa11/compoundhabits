import { error, type RequestEvent } from '@sveltejs/kit';
import { z } from 'zod';

export function requireUser(event: RequestEvent) {
	if (!event.locals.user) error(401, 'Please log in to continue.');
	return event.locals.user;
}
export function requireSameOrigin(event: RequestEvent) {
	if (event.request.headers.get('origin') !== event.url.origin)
		error(403, 'Invalid request origin.');
}
export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
	const body = await request.text();
	if (body.length > 10000) error(413, 'Request is too large.');
	try {
		return schema.parse(JSON.parse(body));
	} catch {
		error(400, 'Please check the submitted fields.');
	}
}
