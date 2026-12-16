# XP, levels, attributes, ranks and streaks

All formulas live in `src/engine/rpg.ts` and `src/engine/streak.ts` and are covered by `src/engine/engine.test.ts`.

## Quest XP
```
XP = base(difficulty) × duration × importance × quality
base: easy 10 · medium 20 · hard 40 · epic 80
duration = 1 + min(minutes, 120) / 120          (1.0 … 2.0)
importance: 1 → 1.0 · 2 → 1.25 · 3 → 1.5
quality (result) clamped to 0.5 … 1.25
```
Quality comes from the data: e.g. calories within ±5% of target → 1.25, within ±10% → 1.0; pages read / target (max 1.25); workout minutes / 45 (0.75–1.25); grammar/test score ≥ 90% → 1.25.

Other grants: book finished = 200 + 0.5 × pages; weekly skill completed = 400; boss = its reward (600–1500); achievement = its listed XP.

## No double counting
Every grant is written to `xpEvents` with a deterministic id (`quest|<template>|<period>`, `book|<id>`, `skill|<week>`, `boss|<month>`, `ach|<id>`, `task|<id>`). An existing id is never written again. Instances also have unique ids per period.

## Attributes
Each quest has attribute weights (training STR 3 : END 1; reading INT 2 : WIS 2; English words INT 1 : COM 2; nutrition DIS 2 : END 1; skill project CRE 3 : INT 1 …). The quest's XP is split across them proportionally and stored as attribute points.
```
attribute value = 10 + ⌊√points⌋
```

## Levels
```
XP to go from level L to L+1 = round(40 × L^1.2 + 60)
```
Level 10 ≈ 3.5k XP (≈ 2 weeks of full days), level 60 ≈ 150k XP (≈ 1.5 years of strong daily work).

## Ranks (all conditions, in order)
| Rank | Level | Active days | Bosses | Books | Tests passed | Skills | English |
|---|---|---|---|---|---|---|---|
| E | 1 | 0 | 0 | 0 | 0 | 0 | |
| D | 5 | 7 | 0 | 0 | 0 | 0 | |
| C | 12 | 30 | 1 | 0 | 1 | 1 | |
| B | 22 | 75 | 2 | 2 | 4 | 3 | |
| A | 35 | 150 | 4 | 5 | 10 | 8 | B1 |
| S | 48 | 250 | 7 | 10 | 20 | 16 | B2 |
| SS | 60 | 365 | 10 | 15 | 30 | 26 | C1 |

Tests passed = weekly English tests ≥ 70% + books finished with the final test + skill quizzes ≥ 70%. Active day = a day with any XP.

## Verification rules (daily quests)
| Quest | Completes when |
|---|---|
| Training | a workout is logged that day (rest weekdays are not scheduled) |
| Nutrition | the day is closed (button or midnight) and calories are within ±10% of target |
| Reading | pages logged that day ≥ 20 × scale |
| 10 English words | 10 new words answered correctly in the learn quiz that day |
| Review | at least one review done and no due cards left (a day with nothing due is neutral) |
| Sentences | 5 sentences of ≥ 4 words, each using one of your learned words |
| Grammar | exercise score ≥ 70% |
| English text | graded-text quiz ≥ 66%, or own text summarised in ≥ 40 words |
| TIL | a "What did I learn today" entry |
| Skill task | that day's skill task submitted with ≥ 30 words |
Weekly: 4 workouts, 120 pages, weekly test ≥ 70%, skill project (≥ 60 words). Monthly: 16 workouts, 500 pages. Custom habits need ≥ 15 characters of evidence.

## Streaks
Per habit, computed from the habit's start date:
- completed scheduled day → +1
- unscheduled day or excused day (rest / vacation / sick / grace) → neutral
- missed scheduled day → streak resets to 0 (XP is never removed)
- today is pending until it ends
Grace days: 2 per calendar month. Day status can be set for the last 7 days or planned ahead; setting it converts that day's failed quests to excused.

## Planner (local rules, no AI)
- habit completion < 50% over 14 days (≥ 7 scheduled) → suggest reducing its target by 25% (min 50%)
- ≥ 90% over 14 days (≥ 10 scheduled) → suggest +10% (max 150%)
- overdue special tasks → redistribute, max 2 per day, skipping rest/vacation days
Suggestions are applied only when the user taps "apply".
