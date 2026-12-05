import { APIError } from 'better-auth/api';
import { env } from './env.js';
import { sendAuthEmail } from '#lib/services/MailService.js';

export function authMethods() {
	return {
		email: !!(env.AUTH_EMAIL_FROM && env.MJ_APIKEY_PUBLIC && env.MJ_APIKEY_PRIVATE),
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
		await sendAuthEmail(email, subject, text);
	} catch {
		throw new APIError('SERVICE_UNAVAILABLE', {
			message: 'Could not send an email. Try again shortly.'
		});
	}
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
