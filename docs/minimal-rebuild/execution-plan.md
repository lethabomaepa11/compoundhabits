# Minimal rebuild · Source audit and execution plan

Audited the working tree on 4 December 2026. This is an implementation plan for the [product specification](product-spec.md). Each work item below has a standalone body and acceptance checks in the [issue backlog](github-issues.md).

## Where the code changes

Paths are relative to the repository root.

| Area | Current implementation | Change |
|---|---|---|
| Home and navigation | `src/routes/(app)/+page.svelte` contains the public landing page and signed-in overview. `+layout.svelte` owns navigation. The authenticated page combines capture, cards, journal, charts and systems. | Preserve the public route. Make the authenticated home Today with one input and due actions. Keep Habits and Review in primary navigation. Keep journal history reachable and preserve old deep links. |
| Capture | `src/lib/components/custom/HabitInputText.svelte` handles account-scoped drafts, network requests, replies, review and save. `src/routes/api/process-flow/+server.ts` owns lookup, quota, interpretation and pending-entry writes. | Keep draft recovery, one-question clarification and explicit confirmation. Extract orchestration into use cases. Add a free search/manual path independent of the interpreter. Search all owned habits with pagination when the AI directory of up to 100 is insufficient. |
| Confirmation | `src/routes/api/activity/+server.ts` locks the owned draft, commits a habit, system or activity in a transaction and returns the stored result on replay. | Preserve the endpoint contract for existing clients. Introduce a common activity-recording operation for confirmed prose, manual forms, Done and reminder completion. Only a completed action creates an activity. |
| Storage | `db/001-initial.sql` requires a unique, non-null entry reference on every activity. Entry text has a four-character minimum. Habits have an optional system and a case-insensitive per-owner unique name. | Allow direct manual records without synthetic prose. Retain historical links and ownership constraints. Add target history, aliases and explicit command identity before enabling the new writer. |
| Habit detail and systems | `src/routes/(app)/habit/[slug]/+page.svelte` reuses the generic capture component. `systems/[systemId]/+page.svelte` displays members and links to capture. | Bind manual entry and Done to the open habit. Add one membership command for add, remove and transfer, accepting one or many IDs. The system remains optional. |
| Progress and history | `src/lib/progress.ts` builds a day series. Home reads 30 recent entries and up to 180 days of grouped counts. Habit detail reads up to 100 activities. Journal paginates in 30-row pages. | Keep existing history views. Compute target periods, streaks, reflection totals and yearly recaps over the full applicable date range. Filters for undone activities apply to every read path. |
| AI and billing | `src/lib/server/interpret.ts` calls Groq and explicitly forbids invented targets and advice. `intent.ts` validates returned IDs and proposals. `billing.ts` handles Paystack, payment state and capture limits. | Separate factual interpretation from optional, editable coaching suggestions. Introduce an AI access policy for trial, earned and paid time. Keep existing payment verification, waitlist and paid-through calculations. Meter only AI calls. |
| Reminders | `src/service-worker/index.ts` handles static caching, updates and offline fallback. `src/lib/services/MailService.ts` is a mail helper. Neither implements scheduled habit delivery. | Add an opt-in schedule, persisted occurrences, a scheduled dispatcher and a delivery adapter. Extend the worker for web push if selected. Preserve private-data cache exclusions. |
| Domain types | `src/lib/types/habits.ts` exposes page and proposal shapes. `src/lib/types/models.ts` contains earlier classes with different fields. The mail helper imports its mail classes. | Keep serializable page contracts at the boundary. Model new invariants once in the domain and map database rows explicitly. Verify all callers before retiring obsolete classes. |
| Safety net | `src/lib/server/habits.live.spec.ts`, intent, billing, waitlist and progress tests exercise existing rules. `scripts/check-ssr.mjs` and `check-pwa.mjs` verify rendered routes and worker behavior. | Characterize existing behavior before extracting it. Add focused domain tests for new rules and Postgres contract tests for constraints, isolation, retries and transactions. |

## Architecture

Keep a modular SvelteKit application with one Postgres database. Begin with the habit-recording slice. Add a module when the first use case needs it.

| Location to introduce | Responsibility | First concrete examples |
|---|---|---|
| `src/lib/server/modules/habits/domain/` | Entities own identity and behavior. Immutable value objects validate rule-bearing values. | `Habit` changes its target through a method. `HabitTarget` requires a positive integer, cadence and effective date. `TargetPeriod` computes local start and exclusive end. |
| `…/habits/application/` | Use-case classes authorize the operation, coordinate domain rules and define the small interfaces they consume. | `RecordActivity`, `ChangeMembership`, `HabitRepository`, `ActivityRepository` and a transaction boundary. |
| `…/habits/infrastructure/` | Implement repository interfaces, map SQL rows, scope queries by owner and enforce atomic writes. | Postgres habit and activity repositories using a transaction-bound client. A separate read query returns Today or journal DTOs directly. |
| `src/lib/server/modules/access/` and sibling modules | Follow the same layout as needed for AI access, reminders and reflection. | A paid-access reader wraps existing billing verification. The Groq adapter implements the interpretation interface. A dispatcher consumes a delivery interface. |
| `src/lib/server/composition.ts` | Construct production dependencies at the server boundary. | Inject a pool-backed unit of work and a clock into a use case. Construct transaction-scoped repositories inside the callback. |
| `src/routes/` and `src/lib/components/` | Authenticate, validate HTTP shape, call a use case, map expected failures to HTTP and render DTOs. | Continue using `requireUser`, `requireSameOrigin` and Zod. Account identity comes from the session. |

**Dependency rule.** Routes depend on application services. Application services depend on the domain and their own interfaces. Infrastructure implements those interfaces. Domain objects run in plain TypeScript without SvelteKit, Postgres or vendor clients. Keep request-specific state out of shared instances.

**How SOLID applies.** Single responsibility separates interpretation, confirmation and persistence. Open/closed lets another delivery provider implement the existing delivery contract. Liskov substitution requires a test repository and the Postgres repository to honor the same ownership, missing-record and replay semantics. Interface segregation gives a journal screen a read query and a recording use case only the operations needed for its write. Dependency inversion lets tests inject a fixed clock and a deterministic interpreter through constructors. Use classes for behavior and dependency ownership, plain records for serializable data and pure functions for calculations such as calendar arithmetic.

### One vertical slice

These proposed TypeScript signatures illustrate the manual write boundary. The command carries the authenticated owner, a request ID, a local date and either an existing habit ID or an explicitly approved new habit and target.

```ts
interface HabitRepository {
  resolveForRecording(ownerId: string, choice: ConfirmedHabitChoice): Promise<Habit>;
}

interface ActivityRepository {
  append(activity: Activity): Promise<ActivityId>;
}

interface RecordingTransaction {
  habits: HabitRepository;
  activities: ActivityRepository;
  receipts: CommandReceiptRepository;
}

interface RecordingStore {
  transaction<T>(work: (tx: RecordingTransaction) => Promise<T>): Promise<T>;
}

class RecordActivity {
  constructor(private readonly store: RecordingStore) {}

  execute(command: ConfirmedActivity): Promise<RecordingReceipt> {
    return this.store.transaction(async (tx) => {
      const claim = await tx.receipts.claim(command.ownerId, command.requestId, command.fingerprint);
      if (claim.kind === 'replay') return claim.receipt;
      const habit = await tx.habits.resolveForRecording(command.ownerId, command.choice);
      const activity = habit.recordOccurrence(command.localDate, command.details);
      const id = await tx.activities.append(activity);
      return tx.receipts.complete(claim, id);
    });
  }
}
```

The server computes the fingerprint from normalized input. Claim reserves an owner/request pair under a database uniqueness constraint. Concurrent retries wait for the winner. A changed payload with the same key yields a conflict. Rollback releases the claim along with other changes. A colliding new-habit name resolves to the existing owned habit and preserves its established target. Return an actionable conflict if the user needs to review a materially different target. Route-level authentication, owner-scoped queries and composite foreign keys remain independent checks.

Keep the existing proposal lock for AI saves. Call the same recording operation within its existing transaction and store its result there. Extract the transaction-scoped operation as a method shared by direct and reviewed commands so each write has exactly one outer transaction. Run Groq, Paystack and notification delivery outside database transactions. Add reward updates to the transaction when the rewards slice ships.

## Data migration and release

1. Add numbered migrations after `005` with the existing runner. Capture a pre-change baseline of owned habit, system and activity counts, journal date ranges and verified payment references in a staging copy.
2. Introduce a source discriminator on activities, default existing writers to reviewed capture, and allow a nullable proposal reference only for direct sources. Keep the existing unique reference for reviewed activities. Add owner-scoped command receipts and an explicit reversal marker for Undo. Deploy compatible readers before enabling direct writes. Historical activity dates are authoritative when precise event times are unknown.
3. Add versioned targets keyed by habit and effective date, with owner scope and non-overlapping effective ranges. Populate a target only after confirmation. Preserve old pending JSON proposals and reply chains through a version-aware decoder. Legacy save payloads still work. A newly created legacy untargeted habit is prompted on next use.
4. Introduce grant, reward, reminder-occurrence and reflection storage with their respective slices. Enforce uniqueness in the database at the business-event level. Backfill historical totals from activities, with scoring beginning at the first confirmed target. Avoid retroactive AI grants and reward windfalls.
5. Enable each slice for a test cohort, reconcile counts and monitor save failures, duplicate receipts, notification retries and grant duplication. Log event identifiers and outcomes without journal text. To roll back, disable the new writer or dispatcher and keep compatible readers deployed. Preserve manual records, verified payments and grants across rollback. Remove superseded columns or endpoints only after all active readers and clients support the new shape.

## Execution order

| Work | Depends on | Demonstrable exit |
|---|---|---|
| CH-01 · Extract reviewed capture | Existing tests | Same API payloads, ownership and replay behavior through injected services |
| CH-02 · Targets and manual activity storage | CH-01 | Existing data and new manual records coexist in Postgres |
| CH-03 · Today and free manual tracking | CH-02 | A first-time user can create, complete and undo a habit with AI offline |
| CH-04 · Progress, streaks and rewards | CH-03 | Period achievements and reversals reconcile against entries |
| CH-05 · AI entitlements and trial | CH-03 | Trial expiry affects new AI calls while manual saves still succeed |
| CH-06 · Optional systems and membership | CH-02 | A bulk move succeeds entirely or leaves every original membership intact |
| CH-07 · AI habit design and grouping | CH-05, CH-06 | The user can accept, edit or dismiss a suggestion before anything changes |
| CH-08 · Reminder delivery and completion | CH-03, CH-04 | A delivered reminder can record one rewarded completion |
| CH-09 · Reflections and access rewards | CH-04, CH-05 | Each eligible review grants exactly one tier-appropriate benefit |
| CH-10 · Migration rehearsal and release | CH-01 through CH-09 | Historical reconciliation, end-to-end checks and first-use observation pass |

Release manual tracking after CH-03 behind its own rollout switch. CH-04, CH-05 and CH-06 can progress independently once their prerequisites land. Keep existing AI capture usable during migration. The launch trial and paid conversion become public together after entitlement and checkout checks pass.

## Verification

Run `pnpm check`, `pnpm test:server` and `pnpm build` for changed application code. Use the existing browser project for keyboard, mobile and onboarding flows. Run `pnpm test:pwa` on the built worker and `pnpm test:ssr` on a dedicated test database. Use `pnpm test:live` with disposable Neon and Groq fixtures when verifying interpretation. Exercise Paystack in test mode before enabling paid conversion. The reminder slice also needs a real-device permission, delivery and offline-action check.

Before public launch, resolve the proposed reflection award amounts, treatment of existing free members, the first reminder delivery channel and paid price. The product spec records the current pricing and reward candidates. These decisions can proceed alongside the manual release.
