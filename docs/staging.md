# CompoundHabits QA

The staging URL is [compoundhabits-qa.vercel.app](https://compoundhabits-qa.vercel.app). Use a dedicated Vercel project named `compoundhabits-qa`, with `qa` as its production branch. The Vercel production environment within that project serves QA.

Open feature pull requests against `qa`. After verifying the QA deployment, open a promotion pull request from `qa` into `main`. GitHub requires the **Promote from QA** check on `main`.

## Local settings

Copy `.env.example` to the ignored file `.env.qa.local`. Set `DATABASE_URL` to the QA database, generate a separate `BETTER_AUTH_SECRET`, and set `BETTER_AUTH_URL=https://compoundhabits-qa.vercel.app` for the deployed app. Use `http://127.0.0.1:5173` as the auth origin when testing through the local dev server.

Run migrations from the revision being deployed:

```sh
node --env-file=.env.qa.local scripts/migrate.mjs
```

Copy the QA variables into **Settings → Environment Variables** in the QA Vercel project. Select its **Production** environment and deploy the `qa` branch. Keep `.env.qa.local` out of Git. Verify `/api/health` and sign in with a disposable QA account.

Run the built-router checks against QA with `pnpm test:ssr .env.qa.local` and the service-worker checks with `pnpm test:pwa`. For live AI tests, set `LIVE_ENV_FILE` to the QA environment file with a Groq test credential and run `pnpm test:live`. These checks create and remove their own fixture accounts.

Set `GEMINI_API_KEY` and `GEMINI_MODEL` in the QA project to exercise live fallback. The unit suite also tests fallback using provider stubs.

## Paystack sandbox

Use an `sk_test_` key and an R49 monthly test plan. Set `BILLING_ENABLED=true` after both are configured. The callback is `https://compoundhabits-qa.vercel.app/billing` and the webhook is `https://compoundhabits-qa.vercel.app/api/billing/webhook`. If Paystack supplies a test webhook signing secret, store it in `PAYSTACK_WEBHOOK_SECRET`. The test-key fallback is included in PR #21.

## Passwordless sign-in

Register a Google OAuth web client with the QA redirect URI `https://compoundhabits-qa.vercel.app/api/auth/callback/google`. For local testing use `http://127.0.0.1:5173/api/auth/callback/google`. Store the credentials as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

Set `MJ_APIKEY_PUBLIC`, `MJ_APIKEY_PRIVATE` and `AUTH_EMAIL_FROM` for magic links and one-time email codes. The sender must be verified in Mailjet. Configure email delivery before promoting the passwordless release. Test a first sign-in and an existing account using its original email address.

For phone sign-in, apply migration 017 and configure `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_VERIFY_SERVICE_SID`. Set `AUTH_PHONE_CHANNEL=whatsapp` for WhatsApp or `AUTH_PHONE_CHANNEL=sms` for SMS. Enable that channel in the Verify service first. Users sign in with email or Google, link a phone in Settings, then can use that phone for later sign-ins. Verify enrollment, wrong-code rejection and sign-in to the original account on QA before enabling the phone option in production.

## App reminders

QA uses its own VAPID credentials and dispatch secret. Enable device notifications and choose **Send daily app reminders** in Settings. The defaults are 09:00, 12:00, and 21:00 in the subscribed device's time zone. The GitHub scheduler uses QA_CRON_SECRET and QA_PUSH_REMINDERS_ENABLED after the workflow reaches main.
