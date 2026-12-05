import { APIError } from 'better-auth/api';
import { env } from './env.js';

export function authMethods() {
	return {
		email: !!(env.AUTH_EMAIL_FROM && env.BREVO_API_KEY),
		google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
		phone:
			env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_VERIFY_SERVICE_SID
				? env.AUTH_PHONE_CHANNEL === 'whatsapp'
					? ('whatsapp' as const)
					: ('sms' as const)
				: null
	};
}

export async function deliverAuthEmail(email: string, subject: string, text: string) {
	try {
		const response = await fetch('https://api.brevo.com/v3/smtp/email', {
			method: 'POST',
			headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json' },
			body: JSON.stringify({
				sender: { email: env.AUTH_EMAIL_FROM, name: 'CompoundHabits' },
				to: [{ email }],
				subject,
				textContent: text
			}),
			signal: AbortSignal.timeout(8000)
		});
		if (response.ok) return;
	} catch {
		// Keep provider responses and sign-in tokens out of authentication errors.
	}
	throw new APIError('SERVICE_UNAVAILABLE', {
		message: 'Could not send an email. Try again shortly.'
	});
}

export async function verifyPhoneRequest(
	action: 'Verifications' | 'VerificationCheck',
	params: Record<string, string>
) {
	try {
		const service = encodeURIComponent(env.TWILIO_VERIFY_SERVICE_SID);
		return await fetch(`https://verify.twilio.com/v2/Services/${service}/${action}`, {
			method: 'POST',
			headers: {
				Authorization:
					'Basic ' +
					Buffer.from(env.TWILIO_ACCOUNT_SID + ':' + env.TWILIO_AUTH_TOKEN).toString('base64'),
				'Content-Type': 'application/x-www-form-urlencoded'
			},
			body: new URLSearchParams(params),
			signal: AbortSignal.timeout(8000)
		});
	} catch {
		throw new APIError('SERVICE_UNAVAILABLE', {
			message: 'Phone verification is temporarily unavailable.'
		});
	}
}
