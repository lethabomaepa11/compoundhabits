# CompoundHabits

Build habits and record small actions in your own words.

Describe a broad area such as fitness to create a **system**, a repeated intention to create a **habit**, or something you did to log an **activity**. Review the interpretation before saving. If an activity has no clear match, choose an existing habit or name a new one without retyping the activity.

## Minimal rebuild

The next version centers on one daily action. Write what you did or tap Done on a habit, then see progress against your weekly or monthly target. Manual tracking is planned to stay free and ad-free. Premium AI will help design habits, interpret entries and suggest optional systems, starting with seven days of access at signup.

- [Product specification](docs/minimal-rebuild/product-spec.md) covers the intended experience, rewards, reflections and AI access.
- [Source audit and execution plan](docs/minimal-rebuild/execution-plan.md) maps existing routes, components and tables to changes, dependencies and release checks.
- [Implementation backlog](docs/minimal-rebuild/github-issues.md) contains the ten issue descriptions and acceptance checks. [GitHub Issues](https://github.com/lethabomaepa11/compoundhabits/issues) tracks published work.

The rebuild will stay in one SvelteKit application. Its first slice extracts the existing transactional save behind a use-case class and owner-scoped repository interfaces. Domain objects will own target and progress rules, Postgres adapters will own SQL, and routes will handle authentication, input validation and HTTP responses. Each subsequent slice adds a usable feature and its tests.

Feature state lives in `src/lib/states/*.state.svelte.ts`. Each view creates its own state instance and passes a reactive accessor for route data or props. State modules own form state, browser side effects, requests, and derived feature data. Views render data and invoke state actions. Name each state module for the workflow or resource it manages. The manual-entry module, for example, owns the input and submission workflow.

### Staging the rebuild

Run `pnpm db:migrate` on the staging database before routing signed-in traffic to the new code. Migrations 006–013 retain reviewed activity links and add manual completions, targets, earned access, reflections, reminders and read functions. Type checking and server tests run with `pnpm check` and `pnpm test:server`. The embedded Postgres regression test exercises migration of an older entry, replay, ownership, target counts and undo.

For device reminders, set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` and `CRON_SECRET` in the deployment. Generate a VAPID keypair with `pnpm exec web-push generate-vapid-keys` and use a contact URL or mail address for the subject. Set the matching GitHub Actions secret `CRON_SECRET` and enable the repository variable `PUSH_REMINDERS_ENABLED=true` when the deployment is ready. The reminder workflow requests dispatch every five minutes. GitHub may delay scheduled runs. Verify opt-in, delivery and notification clicks on a supported staging device before advertising device reminders.

## Stack and approach

- Svelte 5.57, SvelteKit 3.1, Vite 8.3, and Tailwind CSS 4.3 for the application.
- TypeScript 6.0 (the latest compiler API supported by SvelteKit and svelte-check), ESLint 10, and Vitest 5.
- Neon Postgres for application data, accounts, and sessions.
- Better Auth for email/password authentication, password hashing, session cookies, and auth rate limits.
- Groq for a single structured interpretation per entry, using `openai/gpt-oss-20b` by default.

No Supabase, Hugging Face, embeddings, or vector database is required. The server ranks up to 100 of the user's habits with Postgres full-text search and supplies a compact directory to Groq. The model can match synonyms within this directory; it cannot execute SQL or choose records outside it. The server validates the response schema and IDs and stores a pending proposal with the original text. Only a confirmed, server-stored proposal can write a habit, system, or activity.

Saving is transactional and idempotent per entry. Ownership is checked in queries and reinforced by composite foreign keys. Exact habit and system names are unique per account, ignoring case. Uncertain matches require a user choice. Dates are interpreted in the browser's timezone and shown for review. Home metrics count actual activities and distinct activity dates; no streak is inferred from arbitrary prose. Each account is limited to 10 new interpretation attempts per minute, including failed attempts.

The current context limit is 100 habits and 100 systems per interpretation. For larger accounts, matching and the selector should gain dedicated search/pagination. Multiple independent actions in one entry ask for clarification. Pending proposals have no expiry or resume screen yet. This is a new database setup; existing Supabase records are not automatically migrated.

## Local setup

1. Install with `pnpm install`.
2. Copy `.env.example` to `.env` and set a dedicated Neon `DATABASE_URL`, a random `BETTER_AUTH_SECRET` of at least 32 characters, `BETTER_AUTH_URL`, and `GROQ_API_KEY`. Keep `.env` out of Git.
3. Run `pnpm db:migrate` to create Better Auth tables and apply numbered SQL migrations from `db/`.
4. Run `pnpm dev --host 127.0.0.1 --strictPort` and visit `http://127.0.0.1:5173`.

`BETTER_AUTH_URL` must match the origin used in the browser. Production uses `https://compoundhabits.mosaictalent.co.za`. The app is configured with the Vercel adapter and Node.js 24 runtime.

## Production deployment

Deploy the source to Vercel with `vercel --prod`. The checked-in configuration installs the frozen pnpm lockfile and builds the SvelteKit server, static assets, and PWA. Use Vercel's Linux build: local packaging on Windows can require symlink permissions.

Configure production `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GROQ_API_KEY`, and `GROQ_MODEL` in Vercel environment settings. Keep secret values out of Git and command arguments. The production auth URL must be `https://compoundhabits.mosaictalent.co.za`; local `.env` continues to use localhost. Run `pnpm db:migrate` against the intended database before deployment. The migration runner accepts environment variables without requiring a local `.env` file.

Attach `compoundhabits.mosaictalent.co.za` to the project, verify DNS and HTTPS, then check `/api/health`, signup/login, capture review/save, and PWA assets on that origin. The marketing banner is served at `/marketing/compoundhabits-ad-banner.png` and used in social link previews. `.vercelignore` excludes local secrets and development artifacts from source uploads.

If explicitly authorized to reuse a Neon instance from another local project, `node scripts/bootstrap-neon.mjs <source-env-file>` creates a separate database named `compoundhabits` and writes this project's `.env`. It reuses the source connection's database role, but never accesses the source application's tables. A separate Neon project/role can be configured instead through `DATABASE_URL`.

The unused email helper reads optional `MJ_APIKEY_PUBLIC` and `MJ_APIKEY_PRIVATE` only when sending mail. Email verification and password recovery are not configured in this prototype.

## Subscriptions

The plan page is `/billing`: Free (30 new captures/month) and Pro (R49/month, 300 new captures). Replies do not consume extra captures. Checkout and quotas remain disabled until Paystack is configured. See [billing setup](docs/billing-setup.md) for merchant registration, test credentials, signed webhooks, activation, and required sandbox tests. Never turn on live billing before completing those steps.

Product research and priorities are documented in [product direction](docs/product-direction.md). Release notes are available in the app at `/whats-new`.

## Verification commands

```sh
pnpm check
pnpm test:server
pnpm build
```

`pnpm test:live` tests the backend in-process against real Neon and Groq services. It creates disposable test accounts, checks authentication and interpretation/confirmation flows, and removes only accounts created by that run. It refuses databases whose name is not `compoundhabits`. It incurs Groq requests and requires network access. It does not launch a browser.

After building, `pnpm test:ssr` dispatches requests to the production server in memory. It verifies public pages, authentication through the real router, database health, and signed-in dashboard/habit rendering with disposable fixtures that are removed afterward. It does not open a browser.

`pnpm test` includes browser component tests and requires Playwright Chromium. Browser UI verification is separate from the backend tests.

## Design and app experience

The interface uses locally bundled DM Sans and Newsreader variable fonts, a warm paper palette, forest green navigation, and a responsive dashboard. The entry box has example prompts, keyboard submission (Command/Ctrl+Enter), a confirmation preview, and account-scoped drafts on the current device. Habit cards show actual lifetime activity counts; the seven-day chart uses the device timezone and real activity dates. Empty states, form errors, loading feedback, dark appearance, a mobile navigation bar, and reduced-motion preferences are supported.

## Installable PWA

The app includes a web manifest, 192px and 512px app icons, a separate maskable icon, an Apple touch icon, a home-screen entry shortcut, and an installation guide. Supporting browsers expose a native install prompt. On iOS, use Safari's Share menu and Add to Home Screen.

The SvelteKit service worker runs in the production build. To test it locally, stop the dev server, run `pnpm build`, then `pnpm preview --host 127.0.0.1 --port 5173 --strictPort`. Production installation requires HTTPS; localhost is allowed for development. The URL must match `BETTER_AUTH_URL`.

The worker precaches app code, bundled fonts, icons, and a generic offline page. It never caches authenticated pages, activity data, or API responses. Navigating while offline shows the offline page; entries need connectivity for interpretation and saving. Draft text is kept separately in local storage per account when browser storage is available, and is cleared on logout. This is not background synchronization or a complete offline journal. Updates wait for the user to refresh, so an in-progress entry is not interrupted.

Run `pnpm test:pwa` after a build to verify the manifest and PNG dimensions and exercise the built worker's cache, offline fallback, private API exclusions, and update behavior in a simulated worker environment. `pnpm icons` regenerates the checked-in PNGs from the brand mark. Full device installation and visual verification still require a browser.

`GET /api/health` returns 503 when the database or migration table is unavailable. Personalized responses and API responses use `Cache-Control: private, no-store`.

See [QA staging setup](docs/staging.md) for the separate database, deployment, and Paystack sandbox.
