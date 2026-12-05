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

## App reminders

QA uses its own VAPID credentials and dispatch secret. Enable device notifications and choose **Send daily app reminders** in Settings. The defaults are 09:00, 12:00, and 21:00 in the subscribed device's time zone. The GitHub scheduler uses QA_CRON_SECRET and QA_PUSH_REMINDERS_ENABLED after the workflow reaches main.
