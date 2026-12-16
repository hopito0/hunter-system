# HUNTER SYSTEM — Hussein Hamid

A local-first **PWA** that turns real-life personal development into an RPG: fitness & nutrition, English (A2 → B2 → C1), a one-year reading path, weekly skills, notes & knowledge base, with XP, levels, E→SS ranks, seven attributes, streaks, boss battles, achievements and real-life rewards.

> Everything runs on the phone. No account, no server, no subscription, no paid API. Data lives in IndexedDB on the device; export/import JSON backups.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit + integration tests (Vitest, fake-indexeddb)
npm run build      # production PWA in dist/
npm run preview    # serve dist/ on http://localhost:4173
node e2e/smoke.mjs http://localhost:4173/ /tmp/shots   # phone-size end-to-end test (needs Chrome)
SINGLE=1 npx vite build   # one-file build (dist-single/index.html) for previews
```

Deploy: upload the contents of `dist/` to any static host (GitHub Pages, Cloudflare Pages, Netlify). All paths are relative and routing uses the URL hash, so no server config is needed.

## Documentation

| File | What |
|---|---|
| `PROJECT_STATUS.md` | What is done, what is not, next steps |
| `docs/ARCHITECTURE.md` | Architecture, database schema, data models, structure, user flow, roadmap, phase-2 friends/sync design |
| `docs/XP_SYSTEM.md` | Exact XP, level, attribute, rank, streak and verification rules |
| `docs/USER_GUIDE.md` | Arabic guide: install on iPhone/Android, daily use, backups |
| `docs/TEST_RESULTS.md` | Latest automated test results |

## Stack
React 19 · TypeScript · Vite · Tailwind CSS v4 · Dexie (IndexedDB) · vite-plugin-pwa (Workbox) · Vitest · Playwright (e2e). Fonts (Cairo, Orbitron) are bundled locally for offline use.
