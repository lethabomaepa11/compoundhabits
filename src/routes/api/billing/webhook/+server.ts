import update_billing_payments from './sql/server/update_billing_payments.sql?raw';
import { error, json } from '@sveltejs/kit';
import { z } from 'zod';
import { env } from '#lib/server/env.js';
import { verifyTestWebhook, verifyWebhook } from '#lib/server/payment-validation.js';
import { billingReady, verifyPayment, syncSubscription, paystack } from '#lib/server/billing.js';
import { getDB } from '#lib/server/db.js';
import type { RequestHandler } from './$types';
export const POST: RequestHandler = async ({ request }) => {
	if (!billingReady()) error(503, 'Billing is not configured.');
	const raw = new Uint8Array(await request.arrayBuffer());
	if (raw.byteLength > 1000000) error(413, 'Payload too large.');
	const verified = env.PAYSTACK_WEBHOOK_SECRET
		? verifyWebhook(
			raw,
			request.headers.get('paystack-signature') || '',
			env.PAYSTACK_WEBHOOK_SECRET
		)
		: verifyTestWebhook(
			raw,
			request.headers.get('x-paystack-signature') || '',
			env.PAYSTACK_SECRET_KEY
		);
	if (!verified) error(401, 'Invalid signature.');
	const payload = z
		.object({ event: z.string(), data: z.record(z.string(), z.unknown()) })
		.parse(JSON.parse(new TextDecoder().decode(raw)));
	if (payload.event === 'charge.success')
		await verifyPayment(z.string().parse(payload.data.reference));
	if (
		['subscription.create', 'subscription.not_renew', 'subscription.disable'].includes(
			payload.event
		)
	)
		await syncSubscription(z.string().parse(payload.data.subscription_code));
	if (payload.event === 'invoice.update' || payload.event === 'invoice.payment_failed') {
		const subscription = z
			.object({ subscription_code: z.string() })
			.parse(payload.data.subscription);
		await syncSubscription(subscription.subscription_code);
		if (payload.event === 'invoice.update' && payload.data.status === 'success') {
			const transaction = z.object({ reference: z.string() }).parse(payload.data.transaction);
			await verifyPayment(transaction.reference);
		}
	}
	if (payload.event === 'refund.processed' || payload.event === 'charge.dispute.create') {
		const transaction = z
			.union([z.number(), z.object({ id: z.number() })])
			.parse(payload.data.transaction);
		const id = typeof transaction === 'number' ? transaction : transaction.id;
		const verified = z
			.object({ reference: z.string() })
			.parse(await paystack(`/transaction/${id}`));
		await getDB().query(update_billing_payments, [verified.reference]);
	}
	return json({ received: true });
};
