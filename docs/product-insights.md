# Review feedback and activation

Review asks whether the draft understood the reflection. A member can send a rating, select a reason, and choose to add a note. Settings accepts general feedback. If a reviewed save fails, the member can report what they were trying to do without clearing the draft. Feedback is optional and the app only includes text entered into the feedback form.

Run the private aggregate report against the intended database:

```sh
node --env-file=.env.qa.local scripts/product-insights.mjs
```

The report shows the last 30 days of signups, AI capture submissions, visible reviews, first saves within 24 hours (including manual first saves), and early activators who recorded another entry on a different activity date within seven days of signup. An account enters each time-based denominator after the full observation window. The two activation milestones are collected from this release onward. Signup and save timestamps come from existing tables. The report excludes the reserved `example.com` domain used by the QA fixtures. It does not output notes, account identifiers, emails, habit names, or journal entries.

Review the counts weekly. Start with the most frequent reason that blocks a save and check the next cohort after fixing it. For voluntary notes, authorized owners can review the `product_feedback` table through the database console.

Campaign-to-activation attribution and a sampled follow-up prompt are separate rollout work. Public reviews should be requested separately from private feedback.
