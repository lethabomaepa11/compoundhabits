# Daily reflection backlog

## In the QA release

- Break a multi-topic paragraph into reviewable actions, setbacks, recurring habit ideas, and future plans.
- Preserve the original draft and remaining review items on the same device after individual saves and refreshes.
- Save all and optional auto-save record clearly matched activities and setbacks. Clear habit ideas and repeatable activities with no matching habit can create a new habit with a starter target of once a week. Items needing input and future plans stay in the list.
- Skip a single review item or discard the remaining draft after confirmation. Previously saved entries stay in the journal.
- Keep future plans visible in the review list with no completion credit. The planner will persist them in a future release.
- Prefer Gemini for paragraph breakdown when configured and Groq for individual interpretation. Attempt the alternate provider in the same request when the first fails. Rate-limit, credit and temporary availability responses open a short per-instance cooldown. Provider names and errors stay out of the user interface.

## Follow-up work

- Verify Gemini and real provider failover on QA after installing `GEMINI_API_KEY` and `GEMINI_MODEL` in the QA project. Use a QA-only key and a model available to that account.
- Reuse provider routing for AI system suggestions and paid reflection recaps. Measure routing latency and evaluate a larger synthetic fixture set for missing or fabricated actions.
- Add a persistent planner for one-off tasks with dates, deadlines and review before creation. A missed habit or future task grants no completion credit.

## QA fixture

> Today was honestly a bit all over the place—I managed to wake up at 6:30 AM and chugged 750ml of water right away, which fits right into my Morning Routine system, though I totally skipped my 15-minute meditation because I got sucked into replying to work emails. By lunch, I went for a brisk 4km walk outside without my phone to reset my brain (definitely want to make "phone-free walks" a regular thing for my Mental Clarity system), and I also finally finished reading chapter four of *Atomic Habits*, logging 25 pages toward my Continuous Learning goal. Dinner was a win too—I cooked a high-protein meal at home instead of ordering takeout, saving money and sticking to my Nutrition & Fitness plan, even though I failed to hit my 10,000-step target by about 1,200 steps. Tomorrow, I need to make sure I review my weekly budget for 10 minutes before noon and actually do my 20-minute mobility stretch before bed since my lower back is stiff.

Expected breakdown is five completed actions, two setbacks, one recurring habit idea, and two future plans. The walk and the intention to make phone-free walking a habit are distinct. The budget review and mobility stretch remain future plans.
