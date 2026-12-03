import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { verifyWebhook, nextMonth } from './payment-validation';
const database = vi.hoisted(() => ({ query: vi.fn(), connect: vi.fn() }));
vi.mock('#lib/server/env.js', () => ({
	env: {
		BILLING_ENABLED: 'true',
		PAYSTACK_SECRET_KEY: 'sk_test_fixture',
		PAYSTACK_WEBHOOK_SECRET: 'whsec_fixture',
		PAYSTACK_PLAN_CODE: 'PLN_fixture'
	}
}));
vi.mock('./db', () => ({ getDB: () => database }));
import { verifyPayment, hostedUrl } from './billing';
const now = Date.parse('2026-11-05T12:00:00Z');
const raw = new TextEncoder().encode('{"event":"charge.success"}');
const secret = 'whsec_fixture';
function signature(time = now / 1000) {
	return `t=${time},v1=whk_fixture:${createHmac('sha512', secret).update(`${time}.`).update(raw).digest('hex')}`;
}
describe('payment security', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});
	afterEach(() => vi.unstubAllGlobals());
	it('authenticates raw webhook bytes and rejects tampering, expired signatures and wrong secrets', () => {
		expect(verifyWebhook(raw, signature(), secret, now)).toBe(true);
		expect(verifyWebhook(new TextEncoder().encode('{}'), signature(), secret, now)).toBe(false);
		expect(verifyWebhook(raw, signature(now / 1000 - 301), secret, now)).toBe(false);
		expect(verifyWebhook(raw, signature(), 'whsec_other', now)).toBe(false);
		expect(verifyWebhook(raw, 't=oops,v1=whk_bad:abc', secret, now)).toBe(false);
	});
	it('supports key rotation without accepting an invalid signature', () => {
		expect(verifyWebhook(raw, `${signature()},v1=whk_other:${'0'.repeat(128)}`, secret, now)).toBe(
			true
		);
	});
	it('ends monthly access on the last available day rather than overflowing into another month', () => {
		expect(nextMonth('2026-01-31T10:00:00Z').toISOString()).toBe('2026-02-28T10:00:00.000Z');
		expect(nextMonth('2028-01-31T10:00:00Z').toISOString()).toBe('2028-02-29T10:00:00.000Z');
	});
	it('rejects untrusted checkout redirects', () => {
		expect(() => hostedUrl('https://paystack.com.attacker.example/pay')).toThrow();
		expect(() => hostedUrl('http://checkout.paystack.com/pay')).toThrow();
		expect(hostedUrl('https://checkout.paystack.com/example')).toBe(
			'https://checkout.paystack.com/example'
		);
	});
	const paid = {
		status: 'success',
		reference: 'ch-fixture',
		amount: 4900,
		currency: 'ZAR',
		domain: 'test',
		paid_at: '2026-11-05T00:00:00Z',
		customer: { customer_code: 'CUS_fixture', email: 'owner@example.com' },
		plan: 'PLN_fixture'
	};
	function mockPayment(change: Record<string, unknown> = {}) {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => Response.json({ status: true, data: { ...paid, ...change } }))
		);
	}
	it.each([
		{ amount: 49 },
		{ currency: 'USD' },
		{ status: 'failed' },
		{ plan: 'PLN_other' },
		{ domain: 'live' },
		{ reference: 'other' }
	])('never grants access for a mismatched payment %o', async (change) => {
		mockPayment(change);
		await expect(verifyPayment('ch-fixture', 'owner')).rejects.toMatchObject({ status: 422 });
		expect(database.connect).not.toHaveBeenCalled();
	});
	it('rejects another users checkout even when payment is successful', async () => {
		mockPayment();
		database.query.mockResolvedValue({
			rows: [{ user_id: 'owner', email: 'owner@example.com', plan_code: 'PLN_fixture' }]
		});
		await expect(verifyPayment('ch-fixture', 'intruder')).rejects.toMatchObject({ status: 403 });
		expect(database.connect).not.toHaveBeenCalled();
	});
});
