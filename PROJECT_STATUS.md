# PROJECT_STATUS — HUNTER SYSTEM

Last update: 2026-12-16

## Done (v1.0, working and tested)
- PWA: installable, offline (Workbox precache), persistent storage request, local fonts, icons, Arabic RTL UI with English HUD.
- Onboarding, boot screen ("SYSTEM INITIALIZED / WELCOME BACK, HUNTER."), dashboard with every requested widget.
- Quests: 10 daily, 4 weekly, 2 monthly built-in, custom habits (evidence), special tasks with reschedule; automatic verification from logged data; no double counting.
- RPG: XP ledger, levels, 7 attributes with visible formulas, ranks E→SS with real conditions, per-habit streaks, rest/vacation/sick/grace days, level/rank-up overlay, 27 achievements (5 hidden), titles, rank auras.
- Boss battles: 12 monthly bosses with entry level, objectives measured from data, rewards, end report.
- Rewards: user rewards with conditions, monthly budget guard.
- Nutrition: BMR/TDEE/targets/macros, food library per 100 g (user-sourced values only), grams, manual entry, saved meals, day close, weight log + chart, 7/30-day history.
- Training: sessions with exercises/sets/reps/kg, notes, history, weekly count chart, 1RM progress chart, weekly plan, rest days.
- English: 240-word built-in deck + personal dictionary, learn-then-quiz, SM-2 review, sentence writing check, 13 grammar topics, 12 graded texts + own-text summaries, listening dictation (device TTS), speaking self-recording, weekly test, CEFR progress estimate.
- Library: 24-book graded year path with reasons, concepts, review questions, final tests, applications, legal links; page logging, statuses, final-test gate, summaries.
- Weekly skill: 13 skills rotating weekly; 7-day plan with written outputs, free resources, quiz, project, final self-evaluation.
- Notes: CRUD, categories, tags, search, links to book/skill/workout, quotes, summaries, TIL, Knowledge Base view.
- Reports: weekly and monthly (with previous-month comparison, best/worst habits, data-driven recommendations); planner (adaptive targets, overdue redistribution, 7-day schedule).
- Friends (offline): Hunter Card code exchange + weekly leaderboard.
- Backup: JSON export/import with validation and atomic rollback; demo mode in a separate database; delete-all with double confirmation.
- Tests: 31 unit/integration + 32 end-to-end checks, all passing (docs/TEST_RESULTS.md).

## Not done / waiting
- **Public hosting:** needs the owner's choice of host/account (see thread). `hunter-system-dist.zip` is ready to upload to any static host.
- **Phase 2 friends/sync (accounts, invites, groups, live challenges):** designed in docs/ARCHITECTURE.md §7; needs approval to create a free Supabase project.
- Not tested on a physical iPhone/Android (needs the hosted URL).
- Content can grow: more vocabulary (A2→B1 goal is 250 words, built-in deck has 240; users add their own), more graded texts.
- Reminders/push notifications not implemented (iOS web push needs an installed app + server).

## Known limitations
- Week starts Monday (ISO). Streak "today" never breaks before midnight.
- `window.confirm/prompt` used for destructive actions (works in installed PWA; not inside sandboxed previews).
- Deleting a workout or log does not remove XP already granted (by design: XP is never taken away).

## Files
- Code: `src/` (see docs/ARCHITECTURE.md §4). Tests: `src/**/*.test.ts`, `e2e/smoke.mjs`.
- Durable copy: `/mnt/project-files/hunter-system/` (source, docs, dist zip).

## Exact next steps
1. Host `dist/` (GitHub Pages public repo, Cloudflare Pages or Netlify) → open on phone → install → run through docs/USER_GUIDE.md.
2. If approved: create Supabase project, add `src/services/sync.ts` + tables/RLS from ARCHITECTURE §7, keep it optional.
3. Expand vocab deck (B1/B2 words) and readings; add reminders.

## How to continue without redoing work
```bash
cp -r /mnt/project-files/hunter-system ~/hunter-system && cd ~/hunter-system
npm install && npm test && npm run build && npm run preview
node e2e/smoke.mjs http://localhost:4173/ /tmp/shots
```
