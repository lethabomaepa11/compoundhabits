# CompoundHabits: a habit journal that helps you keep going

Research reviewed 5 November 2026. These are qualitative, self-selected discussions, not a representative survey or evidence that a feature improves adherence. Some replies promote competing products; use the original experiences as discovery signals and validate with our own users.

## Problems worth solving

| Observed difficulty                                      | Product response                                                                                                    | Status                                                      |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Logging itself becomes another habit to maintain         | Natural language capture, short follow-up answers, preserve drafts; next, repeat a recent activity without retyping | Conversational capture implemented; repeat logging proposed |
| Breaking a streak makes weeks of effort feel erased      | Keep lifetime actions and recent activity visible; never infer a missed habit from an empty log                     | Existing progress design; strengthen in user testing        |
| A carefully planned routine breaks when life changes     | Offer optional weekly intentions and a smaller version of a habit, chosen by the user                               | Proposed, not implemented                                   |
| Users need help returning, not a list of failures        | A voluntary weekly reflection: what worked, what got in the way, what feels realistic next week                     | Proposed, not implemented                                   |
| Ambiguous natural language can become inaccurate records | Ask a focused question, preserve earlier facts, show the final interpretation and require confirmation              | Implemented                                                 |

Sources:

- [Logging friction: Why habit apps fail](https://www.reddit.com/r/Habits/comments/1wcfq5v/why_habit_apps_fail_like_the_reason/): the original poster and replies describe forgetting to record completed habits and tracking becoming extra work.
- [Broken streaks and erased progress](https://www.reddit.com/r/getdisciplined/comments/1s0um3d/habit_trackers_always_work_for_me_until_i_miss/): the original poster contrasts a broken streak with having completed an activity on most recent days.
- [Changing routines and app fatigue](https://www.reddit.com/r/getdisciplined/comments/1x7u0yg/am_i_the_only_one_who_finds_habittracking_apps/): the original poster describes schedule changes, fragmented tools, and maintaining a tracker becoming another task.

## Product promise

Tell us what happened. We help you make sense of it, keep a trustworthy record, and find a manageable way to continue. The app should ask only questions needed for an accurate record; optional measurements should stay optional. A missing log means unknown, not failure.

Example: “I walked for 20 minutes.” → “When did you take that walk?” → “Yesterday.” → review the walk, date and habit → explicit Save. No activity is created during the conversation. Unclear units, dates, intent or multiple actions need clarification, not invented details. Missing habit matches use an explicit habit selector. Low-confidence proposals cannot be saved as activities.

## Next experiments, in order

1. Test conversational capture with five people using their own messy entries. Observe question relevance, repeated questions, incorrect assumptions and abandoned drafts. Include corrections, short replies, missed activities and time-zone boundaries.
2. Add a repeat-last-activity action with editable date and amount. Compare time to a confirmed log and correction rate with prose entry; do not measure success by message count.
3. Pilot optional weekly intentions and a user-defined smaller version of each habit. Show logged days, not a completion percentage unless a target was explicitly chosen.
4. Test an opt-in weekly reflection with evidence-linked summaries and a user-selected next step. Do not infer motivation, health status, or why a person missed logging.

Avoid expanding into a general chatbot, adding guilt-based reminders, inventing motivational statistics, or promising adherence benefits before testing. Multi-action batch logging and editing/deleting saved records remain follow-up work; the current flow asks for one action at a time.
