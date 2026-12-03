import { beforeEach, expect, it, vi } from 'vitest';
const db = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('./db', () => ({ getDB: () => db }));
vi.mock('#lib/server/env.js', () => ({ env: { WAITLIST_OWNER_USER_ID: 'owner' } }));
import { waitlistStatus } from './waitlist';
import { POST, DELETE } from '../../routes/api/billing/waitlist/+server';
beforeEach(() => vi.clearAllMocks());
function event(
	userId: string | null,
	origin = 'https://compoundhabits.test',
	body: unknown = { monthlyPriceCents: 4900 }
) {
	const url = new URL('https://compoundhabits.test/api/billing/waitlist');
	return {
		url,
		locals: { user: userId ? { id: userId } : null },
		request: new Request(url, {
			method: 'POST',
			headers: { origin, 'Content-Type': 'application/json' },
			body: JSON.stringify(body)
		})
	} as Parameters<typeof POST>[0];
}
it('never queries or returns aggregate counts for another account', async () => {
	db.query.mockResolvedValue({ rows: [], rowCount: 0 });
	expect((await waitlistStatus('member')).interest).toBeNull();
	expect(db.query).toHaveBeenCalledTimes(1);
});
it('returns counts only for the configured owner', async () => {
	db.query
		.mockResolvedValueOnce({ rows: [], rowCount: 0 })
		.mockResolvedValueOnce({ rows: [{ total: 12, recent: 3 }], rowCount: 1 });
	expect((await waitlistStatus('owner')).interest).toEqual({ total: 12, recent: 3 });
});
it('rejects unauthenticated and cross-origin waitlist changes before writing', async () => {
	await expect(POST(event(null))).rejects.toMatchObject({ status: 401 });
	await expect(POST(event('member', 'https://elsewhere.example'))).rejects.toMatchObject({
		status: 403
	});
	await expect(DELETE(event('member', 'https://elsewhere.example'))).rejects.toMatchObject({
		status: 403
	});
	expect(db.query).not.toHaveBeenCalled();
});
it('requires the displayed price and prevents client-supplied account ownership', async () => {
	await expect(POST(event('member', undefined, { monthlyPriceCents: 100 }))).rejects.toMatchObject({
		status: 400
	});
	await expect(
		POST(event('member', undefined, { monthlyPriceCents: 4900, userId: 'owner' }))
	).rejects.toMatchObject({ status: 400 });
	expect(db.query).not.toHaveBeenCalled();
});
it('joins and leaves using only the authenticated account', async () => {
	db.query.mockResolvedValue({ rows: [], rowCount: 1 });
	expect(await (await POST(event('member'))).json()).toEqual({ joined: true });
	expect(db.query).toHaveBeenLastCalledWith(
		expect.stringContaining('ON CONFLICT(user_id) DO NOTHING'),
		['member']
	);
	expect(await (await DELETE(event('member'))).json()).toEqual({ joined: false });
	expect(db.query).toHaveBeenLastCalledWith('DELETE FROM pro_waitlist WHERE user_id=$1', [
		'member'
	]);
});
