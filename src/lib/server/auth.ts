import { betterAuth } from 'better-auth';
import { APIError, getAuthoritativeSessionFromCtx } from 'better-auth/api';
import { emailOTP, magicLink, phoneNumber } from 'better-auth/plugins';
import { env } from '#lib/server/env.js';
import { getDB } from './db';
import { authMethods, deliverAuthEmail, verifyPhoneRequest } from './auth-delivery.js';

function createAuth() {
	if (!env.BETTER_AUTH_SECRET || !env.BETTER_AUTH_URL) {
		throw new Error('BETTER_AUTH_SECRET and BETTER_AUTH_URL must be configured');
	}
	const methods = authMethods();
	return betterAuth({
		appName: 'CompoundHabits',
		baseURL: env.BETTER_AUTH_URL,
		secret: env.BETTER_AUTH_SECRET,
		advanced: { ipAddress: { ipAddressHeaders: ['x-compound-client-ip'] } },
		database: getDB(),
		emailAndPassword: { enabled: false },
		disabledPaths: [
			'/sign-in/email',
			'/sign-up/email',
			'/sign-in/phone-number',
			'/set-password',
			'/change-password',
			'/request-password-reset',
			'/reset-password',
			'/email-otp/request-password-reset',
			'/email-otp/reset-password',
			'/forget-password/email-otp',
			'/phone-number/request-password-reset',
			'/phone-number/reset-password'
		],
		socialProviders: methods.google
			? {
					google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET }
				}
			: {},
		plugins: [
			...(methods.email
				? [
						magicLink({
							expiresIn: 600,
							storeToken: 'hashed',
							async sendMagicLink({ email, url }) {
								await deliverAuthEmail(
									email,
									'Your CompoundHabits sign-in link',
									`Sign in to CompoundHabits: ${url}\n\nThis link expires in 10 minutes.`
								);
							}
						}),
						emailOTP({
							storeOTP: 'hashed',
							async sendVerificationOTP({ email, otp, type }) {
								if (type !== 'sign-in')
									throw new APIError('BAD_REQUEST', { message: 'Use a sign-in code.' });
								await deliverAuthEmail(
									email,
									'Your CompoundHabits sign-in code',
									`Your sign-in code is ${otp}. It expires in five minutes.`
								);
							}
						})
					]
				: []),
			...(methods.phone
				? [
						phoneNumber({
							phoneNumberValidator: (number) => /^\+[1-9]\d{7,14}$/.test(number),
							async sendOTP({ phoneNumber }, context) {
								const session = context && (await getAuthoritativeSessionFromCtx(context));
								if (!session) {
									const linked = await getDB().query(
										'SELECT 1 FROM "user" WHERE "phoneNumber" = $1 AND "phoneNumberVerified"',
										[phoneNumber]
									);
									if (!linked.rowCount) return;
								}
								const response = await verifyPhoneRequest('Verifications', {
									To: phoneNumber,
									Channel: methods.phone!
								});
								if (!response.ok)
									throw new APIError('SERVICE_UNAVAILABLE', {
										message: 'Could not send a phone code. Try again shortly.'
									});
							},
							async verifyOTP({ phoneNumber, code }) {
								const response = await verifyPhoneRequest('VerificationCheck', {
									To: phoneNumber,
									Code: code
								});
								return response.ok && (await response.json()).status === 'approved';
							}
						})
					]
				: [])
		],
		rateLimit: {
			enabled: true,
			storage: 'database',
			customRules: {
				'/sign-in/magic-link': { window: 60, max: 3 },
				'/email-otp/send-verification-otp': { window: 60, max: 3 },
				'/phone-number/send-otp': { window: 60, max: 3 },
				'/phone-number/verify': { window: 60, max: 5 }
			}
		}
	});
}
let instance: ReturnType<typeof createAuth> | undefined;
export function getAuth() {
	return (instance ??= createAuth());
}
