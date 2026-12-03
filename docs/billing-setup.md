# Subscription setup

Owner choice: personal South African merchant account; Free + Pro at R49/month. Free allows 30 new captures per UTC calendar month; Pro allows 300. Replies do not consume additional captures. Existing journal history remains readable. Limits are disabled until checkout is configured.

## Merchant-owned steps

1. Register your own account at https://paystack.com/signup using South Africa and the appropriate sole-proprietor business type. Display business name: CompoundHabits. Website: https://compoundhabits.mosaictalent.co.za. The account holder must supply their own legal name, email, identity, banking and required verification details and accept Paystack's agreement.
2. Start in test mode. Create a monthly plan called CompoundHabits Pro, currency ZAR, amount R49 (4900 minor units). Do not configure a trial or a different price without updating checkout validation.
3. Configure webhook URL `https://compoundhabits.mosaictalent.co.za/api/billing/webhook` and generate a `whsec_` webhook signing secret in Developers > API configuration. This integration requires the timestamped `Paystack-Signature` header; legacy-only signatures are rejected.
4. Set server environment variables `PAYSTACK_SECRET_KEY`, `PAYSTACK_WEBHOOK_SECRET`, `PAYSTACK_PLAN_CODE` and `BILLING_ENABLED=true` in Vercel. Use test credentials first. Never paste keys into chat or Git. Without all four settings, the plan page says Coming soon and checkout returns 503.
5. Test hosted checkout, callback verification, webhook retries, renewal invoices, cancellation, failed payments, refund and dispute events. Confirm a R49 charge is recorded once and maps to the right signed-in account; test-mode payments must not coexist with live subscriptions. Clear disposable test billing data before switching modes.
6. Complete merchant activation and review customer-facing support/refund terms before changing to live credentials. Live activation is not complete just because this code is deployed.

## Integration behavior

Checkout requires login and same-origin POST. The server verifies the configured Paystack plan is exactly ZAR 4900 monthly. Pending checkout links are reused for 24 hours. Only a server-verified successful payment with the right amount, currency, plan, mode and account activates access; a browser redirect alone does not.

Initial payments map through server-created checkout references. Renewals map through the verified customer code. Payment references are unique so callback/webhook retries cannot extend access twice. Paid access ends one calendar month after the verified paid timestamp. Cancellation changes renewal status and preserves the paid period; failed renewals do not extend it. Subscription events fetch current provider state to reduce out-of-order event problems. Refund/dispute notifications void the corresponding local payment. Hosted management lets the owner update their card or cancel. Card data never enters this app.

Provider sandbox tests remain required once the merchant account and keys exist. Unit tests cover signature validation, timestamp replay, trusted redirect hosts, payment mismatches, ownership and month boundaries. These do not substitute for provider integration testing.

Official references: https://paystack.com/docs/payments/subscriptions/ ; https://paystack.com/docs/payments/webhooks/ ; https://paystack.com/docs/api/transaction/ ; https://support.paystack.com/en/articles/2125634

## Pro waitlist

Signed-in users can join or leave from `/billing`. One row per user records interest at R49/month; joining does not start a subscription or send an email. Account deletion removes the row. Set `WAITLIST_OWNER_USER_ID` to the existing owner's account ID in Vercel to show current total and last-seven-day counts on the same page, only for that account. Counts measure stated interest, not conversion or subscribers. No member email list is exposed.
