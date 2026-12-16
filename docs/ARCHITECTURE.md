# HUNTER SYSTEM — Architecture

## 1. Principles
- **Local-first.** The phone is the source of truth. Every core feature works offline, without an account.
- **Verified progress.** Quests complete only from logged data (a workout, pages, a passed quiz, a submitted project). The only manual quests require written evidence.
- **Idempotent XP.** Every XP grant is a ledger row whose primary key is a deterministic source key (`quest|d-train|2026-12-16`, `book|atomic-habits`, `boss|2026-12`…). The same achievement can never be credited twice, even with concurrent calls.
- **No punishment for circumstances.** Missed days break a habit's streak but never remove XP. Rest/vacation/sick/grace days are neutral.
- **No secrets in the frontend.** Phase 2 uses only a public anon key protected by row-level security.

## 2. Layers

```
UI (React pages, src/pages)  ── useLiveQuery ──▶  IndexedDB (Dexie, src/lib/db.ts)
        │                                              ▲
        ▼                                              │
Services (src/services)  ─── pure engine (src/engine) ─┘
  quests.ts    sync, verification, XP ledger, day status, streaks, tasks
  stats.ts     totals, level, attributes, rank snapshot
  progress.ts  bosses, achievements, rewards
  english.ts   vocabulary, SRS, tests
  learning.ts  books, weekly skills
  reports.ts   weekly/monthly reports, recommendations, planner
  backup.ts    export/import/validate, persistent storage
  friends.ts   offline "Hunter Card" exchange
  boot.ts      refresh loop, onboarding, demo seed
Content (src/data): quests, vocab (240 words), grammar (13 topics), readings (12),
  books (24, year path), skills (13), bosses (12), achievements (27), auras
```

The `Layout` watches a cheap "signature" of all log tables; any change triggers `refresh()` which verifies open quests, resolves bosses, unlocks achievements and rewards. On app start / return to foreground, `refresh(true)` also creates the day's quest instances (backfilling up to 31 missed days so they are recorded as failed or excused).

## 3. Database schema (IndexedDB `hunter-system`, Dexie v1)

| Table | Key | Indexes | Purpose |
|---|---|---|---|
| profile | id (`me`) | | age, height, weight, sex, activity, goal, CEFR, rest weekdays, title, aura |
| questTemplates | id | kind, area, active | quest definitions incl. verify rule & adaptive `scale` |
| questInstances | id = `template|period` | templateId, period, dueDate, status | one per period; unique id prevents duplicates |
| tasks | ++id | dueDate, done | special one-off quests, reschedulable |
| xpEvents | id = source key | date, source | immutable XP + attribute-points ledger |
| dayStatus | date | | rest / vacation / sick / grace |
| foods | ++id | name | user food library per 100 g (with source) |
| meals | ++id | date | meal entries (items with grams & macros) |
| mealTemplates | ++id | name | saved recurring meals |
| weights | date | | weight log |
| workouts | ++id | date | sessions: exercises → sets (reps × kg), minutes, notes |
| vocab | ++id | &word, due, level, learnedOn | personal dictionary + SM-2 state |
| englishLogs | ++id | date, kind | learn/review/sentences/grammar/reading/listening/speaking/weeklyTest |
| books | id | status | progress, summary, final test, application |
| readingLogs | ++id | date, bookId | pages & minutes per session |
| skills | id = ISO week | skillId | 7 day outputs, quiz, project, self-evaluation |
| notes | ++id | kind, category, date, *tags | notes, quotes, summaries, TIL, knowledge |
| bossRuns | id = month | status | monthly battle + report |
| achievements | id | | unlocked achievements |
| rewards | ++id | status | user real-life rewards with conditions & cost |
| settings | key | | lastSync, lastBackup, trainingPlan, nutritionClosed, seenLevel… |
| friends | id | | imported friend cards |

Demo mode uses a separate database `hunter-system-demo`; real data is never touched.

Data models are typed in `src/types.ts`.

## 4. Project structure
```
src/
  App.tsx, main.tsx, index.css
  components/  ui.tsx (design system), Layout, BootScreen, QuestList, Quiz, charts (SVG), ErrorBoundary
  pages/       Onboarding, Dashboard, Quests, Status, Nutrition, Training, English, Library,
               Skills, Notes, Bosses, Rewards, Reports, Friends, Settings, More
  engine/      rpg.ts, streak.ts, nutrition.ts, srs.ts (+ engine.test.ts)
  services/    see above (+ services.test.ts)
  data/        built-in content
  lib/         db.ts, dates.ts, hooks.ts, speech.ts
e2e/smoke.mjs  phone-size end-to-end test
public/        icons, favicon
```

## 5. User flow
1. First launch → registration (body data, goal, English level, rest days) or restore from backup, or demo mode.
2. Boot screen: `[SYSTEM INITIALIZED] / WELCOME BACK, HUNTER. / YOUR DAILY QUESTS ARE READY.`
3. Dashboard: level, XP, rank, daily quests with live progress, calories, training, reading, English, weekly skill, monthly boss, backup reminder, planner suggestions.
4. The user does real things and logs them in the module pages; quests complete automatically; XP flows to attributes; level-up / rank-up overlays appear.
5. Weekly: English test, skill project, weekly report. Monthly: boss battle report, monthly comparison and recommendations.

## 6. Roadmap
- **P1 (done):** local app, all modules, verification, XP/levels/ranks/attributes/streaks, reports, backup, offline PWA.
- **P2 (done):** bosses, achievements (incl. hidden), titles, auras, real rewards with budget guard, rule-based planner.
- **P3 (implemented in v1.1, activates once Supabase URL + anon key are set):** accounts, groups, invites, live leaderboard, challenges — `src/services/online.ts`, `src/pages/Online.tsx`, `supabase/schema.sql`. Offline Hunter Card still works.
- **P4:** larger vocabulary deck, more graded texts, notifications/reminders, charts per macro, optional encrypted cloud backup, i18n.

## 7. Phase 2: friends & sync (Supabase free tier) — implemented in v1.1
Not active. Requires the owner to create a free Supabase project (an external account), so it waits for approval.

- **Auth:** Supabase email magic link. The anon key is public by design; all access is enforced by Postgres row-level security (RLS). No service key ever ships to the client.
- **Tables:** `profiles(id, display_name, level, rank, week_xp, best_streak, updated_at)`, `friendships(user_id, friend_id, status)`, `groups(id, name, owner)`, `group_members(group_id, user_id)`, `challenges(id, group_id, title, quest_type, target, starts, ends)`, `challenge_days(challenge_id, user_id, date, done)`.
- **RLS:** users write only their own rows; read friends'/group members' public stats only.
- **Fairness rule:** a member's missed day sets only that member's `challenge_days` streak to 0 for that challenge; nobody's XP or other members' streaks change.
- **Sync model:** the app pushes a summary (never health data or notes) after `refresh()`; local IndexedDB stays authoritative; the server is optional.
- **Free-tier limits (check the pricing page before enabling):** about 500 MB database, 50,000 monthly active users, 2 active projects, and free projects pause after ~1 week without activity (resume manually). Cost stays $0 for personal use; only upgrading to Pro costs money.
