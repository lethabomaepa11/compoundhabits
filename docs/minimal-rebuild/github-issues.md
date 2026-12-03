# GitHub issue backlog

These are the implementation tasks for the [execution plan](execution-plan.md). CH identifiers remain stable across local planning and GitHub. Each section links to its published GitHub issue.

## CH-01 · Extract reviewed capture behind application services

[GitHub issue #1](https://github.com/lethabomaepa11/compoundhabits/issues/1)

**Dependencies** — Start here.

The process-flow and activity handlers currently own SQL, request validation and orchestration. Introduce the habits module, constructor-injected use cases, purpose-specific repository interfaces and a transaction-scoped Postgres implementation. Keep HTTP contracts and existing pending proposals readable.

**Acceptance checks**

- [ ] Existing, new-habit and system confirmations return the existing response shape.
- [ ] Clarification cannot be committed. Foreign IDs are rejected. Retrying a committed draft yields its original result.
- [ ] Run existing intent and capture coverage, including a database test for rollback and concurrent confirmation.

## CH-02 · Add versioned habit targets and storage for manual completions

[GitHub issue #2](https://github.com/lethabomaepa11/compoundhabits/issues/2)

**Dependencies** — CH-01.

Extend the numbered SQL migrations and repository adapters. Existing activities require an AI entry ID. Add a direct source, owner-scoped idempotency receipts, a reversal marker, aliases and target versions. Introduce a validated HabitTarget value object and map persisted rows to domain objects.

**Acceptance checks**

- [ ] Migrate a fixture containing historical activities, ungrouped habits and old pending proposals. Counts, ownership and original links reconcile.
- [ ] A manual occurrence saves without prose or a proposal. A failed habit-and-first-entry transaction leaves neither record.
- [ ] Targets require a positive whole number and weekly or monthly cadence. Existing users can confirm a missing target without rewriting history.

## CH-03 · Build Today and the free manual capture loop

[GitHub issue #3](https://github.com/lethabomaepa11/compoundhabits/issues/3)

**Dependencies** — CH-02.

Simplify the signed-in home and navigation. Preserve the public landing page, journal and deep links. Support standalone creation, name/alias matching, an editable unmatched-habit proposal, in-habit Add entry, Done and Undo. Provide a paginated chooser for large directories.

**Acceptance checks**

- [ ] With AI unavailable, create a targeted habit with zero completions, then record one occurrence in one tap.
- [ ] An ambiguous match is chosen explicitly. Cancel writes nothing. A new habit plus first entry saves together. Every save indicates the local date.
- [ ] Double taps and request retries record one occurrence. Add another permits a second genuine occurrence. Undo updates history and progress. Keyboard and mobile users receive save feedback.

## CH-04 · Calculate period progress, streaks and reversible rewards

[GitHub issue #4](https://github.com/lethabomaepa11/compoundhabits/issues/4)

**Dependencies** — CH-03.

Extend progress beyond activity totals. Group local dates using the target version effective on the activity date. Record entry, achieved-period and streak awards with unique event keys. Offer a user-approved next-period increase or Maintain.

**Acceptance checks**

- [ ] A twice-weekly target rewards two sessions regardless of the gap between them. An open period preserves the existing streak.
- [ ] Late entries, corrections and Undo reconcile dependent streak and target awards, including subsequent affected periods. Replays cannot double-award.
- [ ] Keep, raise and lower target options preserve prior period targets. Test a partial first period, Monday and month boundaries, and a cadence change.

## CH-05 · Introduce seven-day AI access and preserve paid subscriptions

[GitHub issue #5](https://github.com/lethabomaepa11/compoundhabits/issues/5)

**Dependencies** — CH-03.

Separate AI entitlement from Paystack status and the existing 30/300 capture meter. Grant seven days from first signup with no card. Authorize AI requests server-side using trial, earned and verified paid intervals. Keep the manual path free.

**Acceptance checks**

- [ ] A duplicate signup event does not extend the trial. Test the instant before expiry and at expiry.
- [ ] After expiry a reviewed draft can still be saved. New AI work requires access. Manual saves never consume an AI allowance.
- [ ] Reconcile paid-through dates, cancellation, voided payments and webhook retries against the existing billing tests. Confirm the legacy-free rollout policy before enabling it.

## CH-06 · Support individual and bulk system membership changes

[GitHub issue #6](https://github.com/lethabomaepa11/compoundhabits/issues/6)

**Dependencies** — CH-02.

Reuse the nullable system membership on habits. Add a ChangeMembership use case and searchable add/remove/transfer controls inside a system. Validate expected current membership before applying all selected moves in one transaction.

**Acceptance checks**

- [ ] Add, remove and transfer one or multiple owned habits. Removal makes a habit available as ungrouped.
- [ ] Show count, names and destination before saving. Reject a foreign or stale member and preserve every original membership on failure.
- [ ] The same habit keeps its ID, journal, target history, streaks and reminders. Users can track a habit without creating a system.

## CH-07 · Add AI-assisted habit design and opt-in system suggestions

[GitHub issue #7](https://github.com/lethabomaepa11/compoundhabits/issues/7)

**Dependencies** — CH-05 and CH-06.

Wrap the existing interpreter behind an interface and add a separate coaching service for suggestions. Convert a broad goal into an editable action, ask for the desired weekly or monthly count, and propose systems from owned habits. Preserve the strict interpretation of factual entries.

**Acceptance checks**

- [ ] For a confidence goal, offer a concrete action and a chosen frequency. An intention starts with zero logged activities.
- [ ] Show the reason for a grouping and each current membership. Accepting creates the system and moves exactly the checked habits atomically. Dismissal leaves records intact.
- [ ] An expired entitlement or unavailable provider leads to manual creation with the draft intact. The fact interpreter still asks for unknown dates and never invents quantities.

## CH-08 · Deliver opt-in reminders with rewarded completion

[GitHub issue #8](https://github.com/lethabomaepa11/compoundhabits/issues/8)

**Dependencies** — CH-03 and CH-04.

Store schedules, user time zone and unique due occurrences. Proposed first channel is web push with an in-app due list. Add a scheduled dispatcher, delivery interface and worker handling. Specify the scheduler and device support during implementation.

**Acceptance checks**

- [ ] Done records an activity and a single reminder bonus through the shared recording operation. Snooze reschedules the occurrence. Skip dismisses it.
- [ ] Suppress pending nudges for achieved targets. Handle time-zone changes, daylight-saving transitions, expired subscriptions and provider retries.
- [ ] Permission denial leaves Today usable. An offline action is acknowledged only after server confirmation. Exercise real-device delivery and repeat-action deduplication.

## CH-09 · Add weekly, monthly and yearly reflection with tier rewards

[GitHub issue #9](https://github.com/lethabomaepa11/compoundhabits/issues/9)

**Dependencies** — CH-04 and CH-05.

Add Review, period-based read queries, optional notes and one editable reflection per account, frequency and period. Link recap counts to activities across the whole interval. Grant benefits when a review is first saved.

**Acceptance checks**

- [ ] Check weekly, monthly, yearly and empty recaps against fixtures spanning more than 180 days. A missing entry does not imply failure.
- [ ] Free users get the configured earned AI days with a visible expiry. Paid users get a coaching recap with one editable experiment. Keep a failed recap generation retryable.
- [ ] Concurrent saves, edits, retries and later subscription changes preserve one benefit for that period. Historical reviews remain readable after expiry.

## CH-10 · Rehearse migration and verify the minimal rebuild for release

[GitHub issue #10](https://github.com/lethabomaepa11/compoundhabits/issues/10)

**Dependencies** — CH-01 through CH-09.

Rehearse on a staging copy, compare baseline records and paid access, and roll out compatible readers before new writers. Observe five first-time users completing the manual loop. Update customer-facing descriptions to match enabled features.

**Acceptance checks**

- [ ] Owner-scoped counts, dated journals, memberships and valid paid periods reconcile before and after migration, including after disabling new writes.
- [ ] Verify build, server, SSR, PWA, browser and relevant live integration checks. Run checkout in provider test mode and reminder delivery on a supported device.
- [ ] Proposed usability gate: at least four of five participants save their first entry unaided within one minute and find Done on their second visit. Record failures and address them before launching the corresponding flow.
