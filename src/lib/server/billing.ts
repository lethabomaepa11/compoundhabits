import { randomUUID } from 'node:crypto';
import { error } from '@sveltejs/kit';
import { z } from 'zod';
import type { Pool } from 'pg';
import { env } from '#lib/server/env.js';
import { getDB } from './db';
import { nextMonth } from './payment-validation';

export const PRO_PRICE = 4900;
export const billingReady = () =>
	env.BILLING_ENABLED === 'true' &&
	/^sk_(test|live)_/.test(env.PAYSTACK_SECRET_KEY) &&
	env.PAYSTACK_WEBHOOK_SECRET.startsWith('whsec_') &&
	env.PAYSTACK_PLAN_CODE.startsWith('PLN_');
export const billingTestMode = () => env.PAYSTACK_SECRET_KEY.startsWith('sk_test_');
export async function paystack(path: string, body?: unknown): Promise<unknown> {
	if (!billingReady())
		error(503, 'Subscriptions are not open yet. Your free workspace is still available.');
	const response = await fetch(`https://api.paystack.co${path}`, {
		method: body ? 'POST' : 'GET',
		headers: {
			Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
			'Content-Type': 'application/json'
		},
		...(body ? { body: JSON.stringify(body) } : {}),
		signal: AbortSignal.timeout(15000)
	});
	if (!response.ok) error(502, 'The payment provider is unavailable. Please try again shortly.');
	const result = z.object({ status: z.boolean(), data: z.unknown() }).parse(await response.json());
	if (!result.status) error(502, 'The payment provider could not complete this request.');
	return result.data;
}
export function hostedUrl(value: string) {
	const url = new URL(value);
	if (
		url.protocol !== 'https:' ||
		!['checkout.paystack.com', 'paystack.com', 'paystack.co'].includes(url.hostname)
	)
		error(502, 'Unexpected payment destination.');
	return url.href;
}
export async function billingStatus(userId: string, db: Pick<Pool, 'query'> = getDB()) {
	const result = await db.query<{
		paid_until: Date | null;
		status: string | null;
		subscription_code: string | null;
		used: number;
	}>(
		`
 SELECT (SELECT max(period_end) FROM billing_payments WHERE user_id=$1 AND NOT voided) AS paid_until,
 (SELECT status FROM billing_accounts WHERE user_id=$1) AS status,
 (SELECT subscription_code FROM billing_accounts WHERE user_id=$1) AS subscription_code,
 (SELECT count(*)::int FROM capture_usage WHERE user_id=$1 AND created_at >= date_trunc('month',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') AS used`,
		[userId]
	);
	const row = result.rows[0];
	const pro = !!row.paid_until && row.paid_until.getTime() > Date.now();
	return {
		pro,
		paidUntil: row.paid_until?.toISOString() || null,
		status: row.status || 'free',
		canManage: !!row.subscription_code,
		used: row.used,
		limit: pro ? 300 : 30,
		enabled: billingReady(),
		testMode: billingTestMode()
	};
}
export async function reserveCapture(userId: string, requestId: string) {
	// Limits only start once an upgrade path is actually available.
	if (!billingReady()) return;
	const client = await getDB().connect();
	try {
		await client.query('BEGIN');
		await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`capture:${userId}`]);
		const existing = await client.query(
			'SELECT 1 FROM capture_usage WHERE user_id=$1 AND request_id=$2',
			[userId, requestId]
		);
		if (!existing.rowCount) {
			const state = await billingStatus(userId, client);
			if (state.used >= state.limit)
				error(
					429,
					'You have reached your monthly capture allowance. Your journal and existing conversations remain available.'
				);
			await client.query('INSERT INTO capture_usage(user_id,request_id) VALUES ($1,$2)', [
				userId,
				requestId
			]);
		}
		await client.query('COMMIT');
	} catch (cause) {
		await client.query('ROLLBACK');
		throw cause;
	} finally {
		client.release();
	}
}
export async function checkout(user: { id: string; email: string }) {
	const plan = z
		.object({
			plan_code: z.string(),
			amount: z.number(),
			currency: z.string(),
			interval: z.string()
		})
		.parse(await paystack(`/plan/${encodeURIComponent(env.PAYSTACK_PLAN_CODE)}`));
	if (
		plan.amount !== PRO_PRICE ||
		plan.currency !== 'ZAR' ||
		plan.interval !== 'monthly' ||
		plan.plan_code !== env.PAYSTACK_PLAN_CODE
	)
		error(503, 'The subscription plan needs configuration. No payment has been started.');
	const client = await getDB().connect();
	try {
		await client.query('BEGIN');
		await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`billing:${user.id}`]);
		const state = await billingStatus(user.id, client);
		if (
			state.pro ||
			(state.canManage && !['cancelled', 'complete', 'non-renewing'].includes(state.status))
		)
			error(409, 'Manage your current subscription before starting another.');
		const pending = await client.query<{ checkout_url: string | null }>(
			"SELECT checkout_url FROM billing_checkouts WHERE user_id=$1 AND created_at > now()-interval '24 hours' ORDER BY created_at DESC LIMIT 1",
			[user.id]
		);
		if (pending.rows[0]?.checkout_url) {
			await client.query('COMMIT');
			return hostedUrl(pending.rows[0].checkout_url);
		}
		const reference = `ch-${randomUUID()}`;
		await client.query(
			'INSERT INTO billing_checkouts(reference,user_id,email,plan_code) VALUES ($1,$2,$3,$4)',
			[reference, user.id, user.email, plan.plan_code]
		);
		const result = z.object({ authorization_url: z.string() }).parse(
			await paystack('/transaction/initialize', {
				email: user.email,
				amount: PRO_PRICE,
				currency: 'ZAR',
				plan: plan.plan_code,
				reference,
				channels: ['card'],
				callback_url: `${env.BETTER_AUTH_URL}/billing`,
				metadata: { product: 'compoundhabits' }
			})
		);
		const url = hostedUrl(result.authorization_url);
		await client.query('UPDATE billing_checkouts SET checkout_url=$1 WHERE reference=$2', [
			url,
			reference
		]);
		await client.query('COMMIT');
		return url;
	} catch (cause) {
		await client.query('ROLLBACK');
		throw cause;
	} finally {
		client.release();
	}
}
const transactionSchema = z.object({
	status: z.string(),
	reference: z.string(),
	amount: z.number(),
	currency: z.string(),
	domain: z.enum(['test', 'live']),
	paid_at: z.string().nullable().optional(),
	paidAt: z.string().nullable().optional(),
	customer: z.object({ customer_code: z.string(), email: z.string() }),
	plan: z.union([z.string(), z.object({ plan_code: z.string() })]).nullish(),
	plan_object: z.object({ plan_code: z.string().optional() }).nullish()
});
export async function verifyPayment(reference: string, owner?: string) {
	const data = transactionSchema.parse(
		await paystack(`/transaction/verify/${encodeURIComponent(reference)}`)
	);
	const plan =
		typeof data.plan === 'string' ? data.plan : data.plan?.plan_code || data.plan_object?.plan_code;
	if (
		data.status !== 'success' ||
		data.reference !== reference ||
		data.amount !== PRO_PRICE ||
		data.currency !== 'ZAR' ||
		plan !== env.PAYSTACK_PLAN_CODE ||
		data.domain !== (billingTestMode() ? 'test' : 'live')
	)
		error(422, 'This payment is not a confirmed CompoundHabits subscription.');
	const initial = await getDB().query<{ user_id: string; email: string; plan_code: string }>(
		'SELECT user_id,email,plan_code FROM billing_checkouts WHERE reference=$1',
		[reference]
	);
	const account = initial.rows[0];
	const recurring = !account
		? await getDB().query<{ user_id: string }>(
				'SELECT user_id FROM billing_accounts WHERE customer_code=$1',
				[data.customer.customer_code]
			)
		: null;
	const userId = account?.user_id || recurring?.rows[0]?.user_id;
	if (
		!userId ||
		(owner && owner !== userId) ||
		(account &&
			(account.email.toLowerCase() !== data.customer.email.toLowerCase() ||
				account.plan_code !== plan))
	)
		error(403, 'This payment does not belong to this account.');
	const paidAt = data.paid_at || data.paidAt;
	if (!paidAt || new Date(paidAt).getTime() > Date.now() + 300000)
		error(422, 'Invalid payment date.');
	const client = await getDB().connect();
	try {
		await client.query('BEGIN');
		await client.query(
			'INSERT INTO billing_accounts(user_id,customer_code) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET customer_code=EXCLUDED.customer_code,updated_at=now()',
			[userId, data.customer.customer_code]
		);
		await client.query(
			'INSERT INTO billing_payments(reference,user_id,paid_at,period_end) VALUES ($1,$2,$3,$4) ON CONFLICT(reference) DO NOTHING',
			[reference, userId, paidAt, nextMonth(paidAt)]
		);
		await client.query('COMMIT');
	} catch (cause) {
		await client.query('ROLLBACK');
		throw cause;
	} finally {
		client.release();
	}
}
export async function syncSubscription(code: string) {
	const subscription = z
		.object({
			subscription_code: z.string(),
			status: z.string(),
			customer: z.object({ customer_code: z.string(), email: z.string() }),
			plan: z.object({ plan_code: z.string() })
		})
		.parse(await paystack(`/subscription/${encodeURIComponent(code)}`));
	if (
		subscription.plan.plan_code !== env.PAYSTACK_PLAN_CODE ||
		subscription.subscription_code !== code
	)
		return;
	const updated = await getDB().query(
		'UPDATE billing_accounts SET subscription_code=$1,status=$2,updated_at=now() WHERE customer_code=$3',
		[code, subscription.status, subscription.customer.customer_code]
	);
	if (!updated.rowCount) error(503, 'Waiting for the initial verified payment. Retry this event.');
}
