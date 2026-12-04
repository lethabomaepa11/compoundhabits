import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyTestWebhook(raw: Uint8Array, signature: string, secret: string) {
	if (!secret.startsWith('sk_test_') || !/^[a-f0-9]{128}$/.test(signature)) return false;
	const expected = createHmac('sha512', secret).update(raw).digest();
	return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

export function verifyWebhook(raw: Uint8Array, header: string, secret: string, now = Date.now()) {
	if (!secret.startsWith('whsec_')) return false;
	const parts = header.split(',').map((part) => part.trim());
	const timestamp = parts.find((part) => part.startsWith('t='))?.slice(2) || '';
	if (!/^\d+$/.test(timestamp) || Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
	const expected = createHmac('sha512', secret).update(`${timestamp}.`).update(raw).digest();
	return parts
		.filter((part) => part.startsWith('v1='))
		.some((part) => {
			const [key, signature] = part.slice(3).split(':');
			return (
				key?.startsWith('whk_') &&
				/^[a-f0-9]{128}$/.test(signature || '') &&
				timingSafeEqual(expected, Buffer.from(signature, 'hex'))
			);
		});
}

export function nextMonth(paidAt: string) {
	const date = new Date(paidAt);
	if (!Number.isFinite(date.getTime())) throw new Error('Invalid payment date');
	const day = date.getUTCDate();
	date.setUTCDate(1);
	date.setUTCMonth(date.getUTCMonth() + 1);
	const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
	date.setUTCDate(Math.min(day, lastDay));
	return date;
}
