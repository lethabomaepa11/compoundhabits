# CompoundHabits · Minimal rebuild

This is the target product. The [source audit and execution plan](execution-plan.md) identifies the existing behavior, the proposed architecture and the work needed for each release.

## Starting point

Today the app interprets a sentence, asks for missing facts, lets the user choose or create a habit and saves the reviewed result. It already records dates and quantities, groups habits into optional systems and counts activity over the last seven days. Preserve that history and confirmation flow. The first rebuild milestone is a returning user recording a genuine completion with one tap while AI is unavailable.

## The first minute

Someone with one reading session logged this week closes a book after two more pages. They open Today and type “Read two pages at lunch today.” The app shows **Read after lunch · Today · 1 session**. Save records the entry. The same line now reads **2 of 3 sessions this week** and offers Undo. Tomorrow they can tap Done beside the habit. A brand-new account instead sees a proposed habit and confirms its target before the first save.

First sign-up opens Today with “What did you do?” and a quieter **Create a habit** action. Display the end date of the seven-day AI trial. Use the first real entry to demonstrate automation. Ask for notification permission when someone sets a reminder. Every plan is ad-free.

| Place | Primary action | Detail on demand |
|---|---|---|
| Today | Add an entry or tap Done beside a due habit | Updated count and one brief reward receipt |
| Habits | Open or create a habit | Target, dated entries, reminders and optional systems |
| Review | Open the latest reflection | Week, Month, Year and past reflections |

Keep billing in account settings. Use visible keyboard focus, text labels, accessible completion announcements and reduced-motion feedback.

## From words to a record

- An entry records one completed action at a local date and time. A habit defines a repeatable action and a positive whole-number target per week or month. Count occurrences by default. Reading two pages counts as one reading session. Duration and quantity are optional details.
- Free capture searches existing names and aliases. One clear match preselects the habit. Several matches show a chooser. No match opens an editable new-habit draft with action, count and period. Always offer “Choose an existing habit”. Saving creates the habit and first entry together. Cancelling creates neither.
- AI interprets ordinary language, proposes matches and drafts realistic targets. Ask one focused question if meaning or date changes the record. Confirm before saving. An AI error preserves the text and opens the manual form. Intentions create habit drafts with zero completed entries.
- For “I want to talk confidently”, suggest “Ask one question in a conversation”. Ask “How many conversations would feel doable this week?” If they pick two, preview **Ask one question · twice a week**. Let them edit before saving. “Make it easier” can suggest “Ask someone how their day went”.
- Manual creation asks for an action and a target. Inside a habit, Add entry accepts an optional note, amount and date. Done records one occurrence today and becomes a saved state with Undo. Add another records a second genuine occurrence. Double taps and retries produce one entry.

## Systems when a goal needs several habits

A habit can stand alone or belong to one system. From a system, **Add habits** opens a searchable list showing current membership. Choose one or many and confirm. Within a system, Select exposes **Move to…** and **Remove from system**. Preview names, count and destination. Removing membership returns habits to the ungrouped list. Moves preserve entries, targets, reminders, rewards and streaks.

AI may suggest “Prepare for my first talk” after spotting related habits such as rehearsing an opening and asking a question. Show why each habit fits, its current system and selection checkboxes. On approval, create the system and move the approved habits in one transaction. Dismiss hides the suggestion until the underlying habits change. Manual grouping is free.

## Progress, reminders and rewards

Use local calendar months and Monday-start weeks. Display occurrences against the target and keep lifetime totals visible inside the habit. A streak counts consecutive target periods achieved. A twice-weekly habit can have a four-week streak despite gaps between sessions. An unfinished current period preserves the streak until the period closes.

| Event | Example feedback | Proposed award |
|---|---|---|
| Entry saved | Logged · 2 of 3 this week | One point per distinct entry |
| Target reached | Weekly target reached | Five extra points once per habit and period |
| Streak sustained | Three weeks running | Three extra points for each consecutive achieved period after the first |
| Reminder acted on | Reminder complete | One extra point when Done records an entry from that reminder, once per occurrence |
| Reflection saved | Period recap and reward receipt | One benefit per account, period and review frequency |

Set reminder times and weekdays per habit. Offer Done, Snooze and Skip. Snooze reschedules the same occurrence. Skip dismisses it. Suppress pending reminders for a finished period. Undo and corrections recalculate affected totals and awards. Combine simultaneous awards into one receipt.

After a target is met, offer a modest increase for the next period. For 10 sessions this month, offer **Keep 10**, **Try 12** and **Edit**. Later, 15 may feel realistic. Allow lower targets and a Maintain choice that stops increase prompts. Preserve the target used for each historical period.

## Reflection and access

Weekly review shows actions and asks “What made it easier to show up?” Monthly shows achieved targets and asks “What would you keep or adjust?” Yearly shows active months and asks “Which habit do you want to carry forward?” Ground counts in entries. An empty period shows “No entries recorded” and an invitation to start again. Save one editable reflection per period. Notes are optional.

Free includes manual tracking, name matching, systems, reminders, streaks and all reviews. AI accelerates entry, habit design and grouping. Start one seven-day entitlement at first sign-up without a card. At expiry return to free. Explicit purchase activates Pro. Preserve history and drafts. Carry forward the existing South African R49/month price as the launch candidate. Replace the previous free capture cap with unlimited manual logging and meter AI separately.

Proposed reflection rewards: free members earn 1, 2 or 3 AI days for weekly, monthly or yearly reviews respectively. Extend existing trial or earned access. Subscribers unlock a personal coaching recap with one pattern from their entries and one editable experiment. Reopening a review or retrying a request cannot grant another reward.

## Rebuild and release checks

Use the account time zone, initially suggested from the device. An editable date field defaults to Today on manual forms. Clarify ambiguous dates in prose. Preserve the local date of older activities when someone travels. A target begins on confirmation. Show progress immediately and allow a partial first period to earn an achievement. Changes of cadence start a new streak series at the next agreed boundary. Previously earned achievements remain visible.

When a trial expires during review, allow the user to save the already prepared proposal. Further AI requests require active access. For existing free accounts, a separate one-time introductory offer at rollout is a proposal requiring a launch decision. Paid members retain their verified paid-through dates. Determine the reflection benefit once at first save and show the new expiry or coaching recap on the receipt.

1. Preserve existing journal records, habit identifiers, memberships and paid-through dates. Ask legacy users to choose missing targets at next use. Start scoring after confirmation.
2. Ship the manual loop first. Test create-and-log, intent-only creation, ambiguous matches, quick completion and undo. Proposed gate: four of five new users save a first entry unaided in a minute and find Done on their second visit.
3. Enforce AI entitlements server-side. Test trial expiry, earned days, paid cancellation and AI failure during capture. Manual entry remains available throughout.
4. Exercise single and bulk add, remove and transfer across populated systems. Simulate a failed move and verify no partial reassignment. Decline an AI system and verify memberships.
5. Verify month boundaries, late entries, reminder retries, target changes and each review frequency against the underlying entries. Confirm exactly one grant per eligible event.
