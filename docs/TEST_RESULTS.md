# Test results

Run: 2026-12-16T02:18Z · Node v22.23.5 · Chrome headless, iPhone-size viewport 390×844

v1.1 adds: cardio plan/progress tests (3), online config + challenge streak tests (3); e2e: cardio timer countdown, skip-to-complete, save advances to W1S2, online setup form, secret-key rejection.

## Unit & integration (Vitest) — 37/37 passed
```
✓ src/engine/engine.test.ts > XP formula > base × duration × importance × quality 2ms
✓ src/engine/engine.test.ts > XP formula > splits attribute points by weight 1ms
✓ src/engine/engine.test.ts > levels > starts at level 1 and is monotonic 5ms
✓ src/engine/engine.test.ts > levels > totalXpForLevel matches levelFromXp 0ms
✓ src/engine/engine.test.ts > levels > level 60 needs roughly 150k XP (≈ 1.5 years of strong daily work) 0ms
✓ src/engine/engine.test.ts > levels > attribute value = 10 + floor(sqrt(points)) 0ms
✓ src/engine/engine.test.ts > ranks > E by default, D at level 5 + 7 days 0ms
✓ src/engine/engine.test.ts > ranks > requires every condition and earlier ranks 0ms
✓ src/engine/engine.test.ts > streaks > counts consecutive done days; today pending does not break 1ms
✓ src/engine/engine.test.ts > streaks > a missed day breaks the streak but keeps best 0ms
✓ src/engine/engine.test.ts > streaks > excused (sick/vacation/grace) days are neutral 0ms
✓ src/engine/engine.test.ts > streaks > rest weekdays are neutral 0ms
✓ src/engine/engine.test.ts > nutrition > Mifflin–St Jeor 0ms
✓ src/engine/engine.test.ts > nutrition > targets respect a safe floor and macros add up 0ms
✓ src/engine/engine.test.ts > nutrition > adherence 0ms
✓ src/engine/engine.test.ts > nutrition > scales per-100g values 0ms
✓ src/engine/engine.test.ts > nutrition > Epley 1RM 0ms
✓ src/engine/engine.test.ts > spaced repetition (SM-2) > intervals grow 1 → 6 → ×ease; failure resets 0ms
✓ src/engine/engine.test.ts > dates > ISO week keys and month ends 0ms
✓ src/services/services.test.ts > quests & XP > creates today instances and auto-completes the workout quest from logged data 49ms
✓ src/services/services.test.ts > quests & XP > never credits the same quest twice 13ms
✓ src/services/services.test.ts > quests & XP > missed days fail, streak breaks, XP is kept; excused days do not break 41ms
✓ src/services/services.test.ts > quests & XP > rest weekdays do not schedule the training quest 18ms
✓ src/services/services.test.ts > quests & XP > limits grace days per month 15ms
✓ src/services/services.test.ts > quests & XP > meals quest needs a closed day within ±10% of target 21ms
✓ src/services/services.test.ts > quests & XP > tasks need evidence, can be rescheduled and redistributed 14ms
✓ src/services/services.test.ts > english, books, skills > words count only after passing the quiz 10ms
✓ src/services/services.test.ts > english, books, skills > sentence check 9ms
✓ src/services/services.test.ts > english, books, skills > a book cannot be finished without pages, summary and test 15ms
✓ src/services/services.test.ts > english, books, skills > skill day needs written output, one per day 14ms
✓ src/services/services.test.ts > backup > round-trips all data and rejects bad files 21ms
```

## End-to-end on a phone viewport (e2e/smoke.mjs against the production build) — 37/37 passed
```
PASS dashboard shows daily quests 
PASS training quest auto-completed from workout log 
PASS 10 study words shown 10
PASS vocab quest completed after passing quiz 
PASS TIL quest completed 
PASS page /status renders 
PASS page /nutrition renders 
PASS page /training renders 
PASS page /english renders 
PASS page /english?tab=grammar renders 
PASS page /english?tab=read renders 
PASS page /english?tab=review renders 
PASS page /english?tab=test renders 
PASS page /library renders 
PASS page /skills renders 
PASS page /notes renders 
PASS page /bosses renders 
PASS page /rewards renders 
PASS page /reports renders 
PASS page /reports?tab=month renders 
PASS page /reports?tab=planner renders 
PASS page /friends renders 
PASS page /settings renders 
PASS page /more renders 
PASS reading quest completed after logging 25 pages 
PASS meal logged with scaled kcal (311) 
PASS xp ledger has entries 6
PASS backup contains workouts and vocab 
PASS data persists after reload 
PASS app loads offline (service worker) 
PASS level-up overlay appeared 
PASS no runtime errors 
```

Covered: onboarding, boot screen, auto-verification of quests from real logs (training, reading, vocab quiz, TIL), no double XP, missed-day streak break without XP loss, excused days, rest weekdays, grace limit, meals ±10% after day close, tasks evidence/reschedule/redistribution, word learning only after correct answer, book completion gates, skill day gates, backup round-trip + atomic import rollback, every page renders, food scaling, XP ledger, backup download, persistence after reload, offline load via service worker, level-up overlay, zero runtime errors.

Not automated: real iOS Safari / Android install (needs the hosted URL on a real device), microphone recording, text-to-speech voices.
