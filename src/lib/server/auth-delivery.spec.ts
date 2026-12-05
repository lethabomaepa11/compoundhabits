import { afterEach, expect, it, vi } from 'vitest';
import { authMethods, deliverAuthEmail } from './auth-delivery.js';

vi.mock('./env.js', () => ({
	env: { BREVO_API_KEY: 'fixture-key', AUTH_EMAIL_FROM: 'sender@example.com' }
}));

afterEach(() => vi.unstubAllGlobals());

it('sends plain-text authentication email through Brevo', async () => {
	const fetch = vi.fn(
		async (_url: string, _options: RequestInit) => new Response(null, { status: 201 })
	);
	vi.stubGlobal('fetch', fetch);
	expect(authMethods().email).toBe(true);
	await deliverAuthEmail('recipient@example.com', 'Sign in', 'Your code is 123456.');
	const [url, request] = fetch.mock.calls[0];
	expect(url).toBe('https://api.brevo.com/v3/smtp/email');
	expect(request.headers).toMatchObject({ 'api-key': 'fixture-key' });
	expect(JSON.parse(String(request.body))).toEqual({
		sender: { email: 'sender@example.com', name: 'CompoundHabits' },
		to: [{ email: 'recipient@example.com' }],
		subject: 'Sign in',
		textContent: 'Your code is 123456.'
	});
});
