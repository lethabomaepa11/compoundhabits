import { defineEnvVars } from '@sveltejs/kit/env';
const optional = { schema: (value: string | undefined) => value || '' };
export const variables = defineEnvVars({
	DATABASE_URL: optional,
	BETTER_AUTH_SECRET: optional,
	BETTER_AUTH_URL: optional,
	GROQ_API_KEY: optional,
	GEMINI_API_KEY: optional,
	GEMINI_MODEL: optional,
	GROQ_MODEL: optional,
	PAYSTACK_SECRET_KEY: optional,
	PAYSTACK_WEBHOOK_SECRET: optional,
	PAYSTACK_PLAN_CODE: optional,
	BILLING_ENABLED: optional,
	WAITLIST_OWNER_USER_ID: optional,
	MJ_APIKEY_PUBLIC: optional,
	AUTH_EMAIL_FROM: optional,
	GOOGLE_CLIENT_ID: optional,
	GOOGLE_CLIENT_SECRET: optional,
	AUTH_PHONE_CHANNEL: optional,
	TWILIO_ACCOUNT_SID: optional,
	TWILIO_AUTH_TOKEN: optional,
	TWILIO_VERIFY_SERVICE_SID: optional,
	MJ_APIKEY_PRIVATE: optional,
	CRON_SECRET: optional,
	VAPID_PUBLIC_KEY: optional,
	VAPID_PRIVATE_KEY: optional,
	VAPID_SUBJECT: optional
});
