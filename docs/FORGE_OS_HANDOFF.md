# Forge OS: complete project handoff

One file with everything another developer or AI agent needs to understand Forge OS and carry on: the owner's purpose and rules, the architecture, data and security model, server API, features, history and decisions, live infrastructure, testing, next steps, and the deployment guide. It combines `docs/handoff/` (10 files) and `DEPLOYMENT.md`.

## Contents

- [Overview: start here](#overview-start-here)
- [01. Purpose, goals and the rules you must keep](#01-purpose-goals-and-the-rules-you-must-keep)
- [02. Architecture](#02-architecture)
- [03. Data model, security and privacy](#03-data-model-security-and-privacy)
- [04. Server API (`server/`)](#04-server-api-server)
- [05. Features: what exists and how it behaves](#05-features-what-exists-and-how-it-behaves)
- [06. History and decisions](#06-history-and-decisions)
- [07. Live infrastructure](#07-live-infrastructure)
- [08. Testing and quality](#08-testing-and-quality)
- [09. Next steps, gaps and risks](#09-next-steps-gaps-and-risks)
- [Appendix: deployment guide (DEPLOYMENT.md)](#appendix-deployment-guide-deploymentmd)

---

## Overview: start here

Read this section first. It tells you what Forge OS is, why it exists, where it stands today, and
which section to read next. Everything here was checked against the code at commit `4af3560` on `main`
(16 Oct 2026), and against the live services on that day.

> If you are an AI agent picking this project up: read this section, then
> [section 01](#01-purpose-goals-and-the-rules-you-must-keep) before you change anything. The rules there
> are the owner's, they are non-negotiable, and several of them are easy to break by accident.

### In one paragraph

Forge OS is a mobile-first Progressive Web App for hybrid athletes (HYROX, running, strength). It
plans a 15-week training block, makes logging a run, gym session, HYROX circuit, meal, water,
sleep, steps, weight or recovery check-in a one- or two-tap job, analyses progress, and coaches
the athlete from their own logged data only, never invented numbers. All health data lives on the
athlete's phone (IndexedDB) and works offline. On top of that sits a small community (feed, posts
with photos, kudos, comments, follows, blocks, reports, an in-app notification centre, Web Push)
backed by Supabase, an optional AI coach and Strava import run through a small Node server, and a
strict privacy model enforced by Postgres row-level security.

### Who it is for

- **Owner:** Vishal Bhardwaj. The repository, the commits and every credit belong to him (see the
  ownership rule in [01](#ownership-and-commits)).
- **First user:** Vishal himself, 23, vegetarian, training for **HYROX Men Open on 24 January 2027**.
  Training started **12 October 2026**.
- **Then:** a community of about **200 to 300 hybrid athletes** who share sessions with each other.

### Where things are

| What | Where |
|---|---|
| Code | https://github.com/Vishalbha625/FORGE-OS, default branch `main` (the only branch) |
| Live app (PWA) | https://forge-os-black.vercel.app (Vercel project `forge-os`) |
| Server (coach, push, Strava) | https://forge-os-coach.onrender.com (Render service `forge-os-coach`) |
| Database, sign-in, photos | Supabase project "Forge OS", ref `mpppxfwoaduiyptdjsjn` |
| CI | GitHub Actions, `.github/workflows/ci.yml` (jobs `quality` and `database`) |

### Status at handoff (16 Oct 2026)

**Built and tested:** everything in the single-user app, the whole community, push notifications,
the notification centre and Strava import. 275 unit and integration tests pass (14 more run only
against a real PostgREST), 25 row-level security tests pass, and CI is green on every commit.

**Deployed:** the app on Vercel and the server on Render are both live at `4af3560`. All 8 SQL
files are applied to the real Supabase database, and a rolled-back smoke test there passed every
check.

**Paused and restored on 25 Dec 2026:** the Supabase project was found `INACTIVE` (free projects
pause after a week without traffic) and was restored the same day. Schema, policies and the photo
bucket came back intact; there were 2 accounts and 1 community profile, no posts. It will pause
again after a week without traffic unless it moves to a paid plan.

**Waiting on the owner** (details in [section 07](#open-items)):

1. `SUPABASE_SERVICE_ROLE_KEY` is not on the Render service yet, so push notifications are off.
2. Render's health check path (`/api/health`) is not set.
3. Vercel's production branch was reported switched to `main` but hasn't been checked since.
4. The Supabase sign-in settings (email confirmation, URLs, Google) were reported done but aren't
   visible to the tools used so far.
5. Optional and not set: `ANTHROPIC_API_KEY` (AI coach) and the Strava keys. The app handles both
   being missing.

Things may have moved on since 16 Oct. Check the live state before you rely on this list.

### Read next

| Section | What it covers |
|---|---|
| [section 01](#01-purpose-goals-and-the-rules-you-must-keep) | The owner's goals, the 17 project rules, design rules, ownership and commit rules |
| [section 02](#02-architecture) | Tech stack, how the pieces talk, folder map, the important modules |
| [section 03](#03-data-model-security-and-privacy) | On-device data model, Supabase tables, row-level security, privacy model |
| [section 04](#04-server-api-server) | Every server endpoint, its rules and environment variables |
| [section 05](#05-features-what-exists-and-how-it-behaves) | Every feature, how it behaves, and what is partial or missing |
| [section 06](#06-history-and-decisions) | What was built when, and why the non-obvious choices were made |
| [section 07](#07-live-infrastructure) | Vercel, Render, Supabase as they stand, open items, tool quirks |
| [section 08](#08-testing-and-quality) | Test suites, CI, how to run everything locally, what was lost |
| [section 09](#09-next-steps-gaps-and-risks) | Prioritised backlog, known gaps and risks |

Other documents in the repo:

- [`DEPLOYMENT.md`](#appendix-deployment-guide-deploymentmd): the step-by-step deployment guide (kept current).
- [`CHANGELOG.md`](../CHANGELOG.md): release notes for 0.1.0, 1.0.0, 1.1.0 and 1.2.0.
- [`README.md`](../README.md): the public project README.
- [`docs/PROJECT_BRIEF.md`](PROJECT_BRIEF.md): the original brief from 10 Oct 2026. It is
  **historical**: many of its "not built" items have since been built. Use it for the original
  requirements and the athlete's details, not for current status.
- [`design/chaiui/SKILL.md`](../design/chaiui/SKILL.md) and
  [`design/chaiui-review/SKILL.md`](../design/chaiui-review/SKILL.md): the ChaiUI design system
  and its review checklist.

### Quick start

```bash
npm ci && npm ci --prefix server      # Node 22 or newer
npm run dev                           # app on http://localhost:5173 (proxies /api to :8787)
npm run server                        # server on http://localhost:8787 (second terminal)
npx tsc --noEmit && npx vitest run && npm run build   # what CI's quality job runs
```

The app runs fully without any environment variables: the community, push, AI coach and Strava
switch themselves off and say so. [section 08](#08-testing-and-quality) explains
how to run the database tests and a full local stack.

---

## 01. Purpose, goals and the rules you must keep

### Why Forge OS exists

Vishal Bhardwaj is an amateur hybrid athlete training for **HYROX Men Open on 24 January 2027**
(training block from **12 October 2026**). His training plan, runs, gym sessions, food, sleep and
body data were spread across four to six apps that don't talk to each other, none of which
understood HYROX (8 stations plus 8 km of running) or a mixed run-and-lift week. Most "AI" fitness
apps also guess or invent numbers.

Forge OS is his answer: **one app** that

1. builds a 15-week periodised plan (Base, Build, Specific, Taper) from his preferred weekly split;
2. makes logging every kind of session and health metric a one- or two-tap job;
3. keeps **planned and actual strictly separate** and never rewrites history;
4. analyses progress and coaches him **only from data he actually logged**, saying "missing" when
   data is missing;
5. keeps his **health data on his own phone**, working offline;
6. lets him share sessions with a community of roughly **200 to 300 hybrid athletes** (feed,
   photos, kudos, comments, follows), with privacy enforced by the database, not the app.

Secondary aims that came later: background push notifications, an in-app notification centre,
importing activities from Strava, and an optional AI coach that never sees raw health records.

#### The athlete's details (from the original brief)

Age 23, about 5 ft 11 in and 69 kg, vegetarian, running 30 to 40 km a week, about 6.5 h sleep,
about 6,000 steps, about 3 L of water a day. These were **drafts to confirm** in onboarding, never
assumed current. Supplements (creatine, mass gainer, BCAA, pre-workout) start unselected.

Weekly split the plan is built from:

| Day | Sessions |
|---|---|
| Mon | Legs + abs + easy run |
| Tue | Tempo + chest + triceps |
| Wed | Long run + back + biceps |
| Thu | Tempo or intervals (alternating) + delts |
| Fri | Easy run + abs + HYROX conditioning |
| Sat | Chest + triceps accessory + easy run |
| Sun | Easy aerobic run, or a mini simulation in the Specific phase |

Weekly km targets: 32, 35, 38, 27, 40, 42, 45, 32, 46, 48, 44, 46, 40, 30, 18. Deload weeks 4, 8,
14 and 15. Base weeks 1 to 5, Build 6 to 10, Specific 11 to 13, Taper and race 14 to 15.

### The 17 project rules (R1 to R17)

The owner set these as **inviolable** for all work since the community phases. Every change must
keep all of them. They are referred to by number in code comments and commit messages.

| # | Rule | What it means in practice |
|---|---|---|
| R1 | **Health data never leaves the device.** | Runs, sets, meals, sleep, steps, body, recovery live only in IndexedDB. Supabase holds only community data. The AI coach gets a *summary* (weekly totals, averages), never individual records, notes, injuries, allergies or photos. Pushes never contain health data: the server writes their text. Strava imports go server → phone → IndexedDB, never into Supabase. |
| R2 | **Missing data is `undefined`, never `0` or `null`.** | Blank form fields stay absent. Database `null`s are turned into `undefined` on read. Strava fields Strava didn't send are left out, not zeroed. Charts say "Not enough data yet". |
| R3 | **Planned and actual stay separate.** | `plannedWorkouts` is the plan; `runs`, `strength`, `hyrox` are what happened. A log may link to a plan (`linkedPlanId`) but never changes it. Rebuilding the plan keeps the athlete's edits and never touches logs. |
| R4 | **No API keys in the frontend.** | Anthropic key, Supabase service-role key, VAPID private key, Strava client secret and Strava tokens exist only on the Render server. The app only ever has the public Supabase anon key and the VAPID public key. |
| R5 | **Photos stay on the device.** | Progress and body photos are stored only in IndexedDB. The one deliberate exception is a photo the athlete chooses to attach to a community post or as an avatar: it is compressed (WebP) and uploaded to the private `post-photos` bucket. |
| R6 | **RLS enforces all authorisation.** | Every privacy and permission rule is a Postgres row-level security policy or a column grant. The app's checks are for UX only. The server uses the caller's own token for their writes; the service role only for the few reads that must cross users (delivering a push, Strava tokens). |
| R7 | **Offline-first.** | Everything personal works with no network. Community writes made offline go to an `offlineQueue` and replay in order when back online. The feed is cached. |
| R8 | **No Edge Functions.** | No Supabase Edge Functions. Server-side work lives in the Render Node server. |
| R9 | **No Realtime; SWR polling every 60 s.** | No Supabase Realtime subscriptions. The feed and the unread-notification count poll every 60 seconds (and refresh when the app comes back to the front). |
| R10 | **No backward-compatibility breaks.** | Schema changes are additive (`create ... if not exists`, new optional fields). Old backups, old settings records and an IndexedDB from an older version must keep working. The server must still start with none of the newer environment variables. |
| R11 | **Strict TypeScript, no `any`.** | `tsconfig` is strict with no unused locals or parameters. |
| R12 | **Every new `src/lib` file has tests.** | Pure logic lives in `src/lib` and gets a `src/__tests__/<name>.test.ts`. |
| R13 | **Every new policy has an RLS test.** | Any new table, policy, grant or security-definer function gets a numbered test in `supabase/tests/rls_test.sql`. |
| R14 | **The build must pass.** | `npx tsc --noEmit`, `npx vitest run`, `npm run build` (main bundle under 150 KB) and both CI jobs green before pushing. |
| R15 | **Function components, Tailwind, feature folders.** | React function components only, Tailwind classes, code under `src/features/<area>/`. |
| R16 | **ChaiUI design rules.** | No em dashes, sentence case, one solid button per screen, warm hairline borders, no shadows, no orange fills. Full list below. |
| R17 | **No frontend dependency upgrades.** | Don't upgrade or add packages in the root `package.json` without the owner's say-so. Server-only packages may be added in `server/package.json` (that is how `web-push` was added). |

#### Data-honesty rules from the original brief (still apply)

- Never fabricate workouts, meals, sleep, steps, measurements, PBs or body fat.
- Missing is not zero.
- Sort history by the real **event date**, not creation time.
- Every edit and delete goes through a confirmation and the **audit log**.
- Show dates and times in the athlete's timezone (default `Asia/Kolkata`).
- Label the **source** of every record (`manual`, `imported`, `device`, `seed`, `coach`, `strava`).
- Weight changes are never labelled as fat or muscle. No diagnosis, no "train through pain".
- The coach recommends; it never edits the plan silently.

### Design rules: ChaiUI (R16 in full)

The interface follows the ChaiUI design system (the chaicode.com look). The full system is in
`design/chaiui/SKILL.md`; run the checks in `design/chaiui-review/SKILL.md` before shipping UI.

- Dark by default (`#0a0a0a` background, near-white text, neutral greys); light mode behind a
  half-circle theme switch, saved under `chaiui-theme`.
- Fonts: Manrope for text, Montserrat for numbers, titles and the highlight phrase, Onest for the
  wordmark.
- One pale-cream **highlight phrase** per paragraph at most.
- **Orange only** in the logo, link hover and the badge glint. Never as a fill.
- Cards: warm hairline borders, **no shadows**.
- Buttons: **one solid (white) button per screen** with asymmetric corners; outline buttons with
  mirrored corners; `btn-soft` on cards. When in doubt, use soft or outline.
- Status shown as text plus a thin outline, never a filled pill. Progress, rings and charts are
  neutral. The notification badge is neutral (not red) for the same reason.
- Copy: **no em dashes**, sentence case, no all-caps except data labels, plain words.
- Icons from lucide-react. Respect `prefers-reduced-motion`, keyboard focus, ARIA labels.
- Must work at 390 px wide with no sideways scroll; centred `max-w-md` column on bigger screens.
- No axe (WCAG 2.1 AA) violations, in both themes.

### Ownership and commits

The owner asked, in his words: *"remove your name and clues from the github and the codebase
completely and the main owner of this repo is Vishal Bhardwaj not you so remove your name from
everywhere and the real owner name there."*

So, for every commit and file:

- **Author every commit as Vishal Bhardwaj**, with the same email as the existing history. Copy it
  from `git log -1 --format='%an <%ae>'` and commit with
  `git -c user.name="..." -c user.email="..." commit ...`.
- **No AI attribution anywhere**: no `Co-Authored-By` lines, no session links, no "generated by"
  footers, no assistant or vendor names in commit messages, code, comments or docs.
- The only allowed mentions of the AI vendor are **functional**: the model id
  `claude-sonnet-4-5`, the `@anthropic-ai/sdk` package, the `ANTHROPIC_API_KEY` variable and the
  words "Anthropic's API" where the app tells the user where AI questions go.
- **Work on `main` and push to `main`.** It is the only branch. Don't open pull requests unless
  the owner asks.
- Write commit messages like the existing ones: a short imperative title, then a plain bullet
  list of what changed and why.
- Don't put secrets in the repo, the docs or commit messages. The anon key and VAPID public key
  are public by design, but even those are configured in the hosts, not committed.

### How the owner likes to work

- He gives large specs ("phases" or a "mega prompt") and expects them built in order, **one commit
  per checkpoint**, each pushed and green on CI before the next.
- He is fine with sensible deviations from a spec ("if necessary or required you can update some
  code of this prompt"), but **every deviation must be reported with its reason** in the final
  report.
- A final report lists every file touched, test results by suite, issues found and fixed, and
  deviations. Be honest about anything not done or not verified.
- He owns the Vercel, Render and Supabase accounts behind the connectors and has said to use those
  connectors for deployment work.
- Keys he hasn't supplied (Anthropic, Strava) are optional. Strava API access needs a paid Strava
  plan, which he doesn't have, so Strava stays switched off for now.

---

## 02. Architecture

### The three parts

```
 Athlete's phone (PWA, React)                Render (Node 22)                 Supabase
 ┌──────────────────────────────┐     HTTPS  ┌──────────────────────┐        ┌──────────────────────┐
 │ IndexedDB "forge-os" v3      │ ─────────► │ server/coach-server  │ ─────► │ Postgres + RLS        │
 │  all health data (R1)        │  /api/*    │  /api/coach  (AI)    │ service│  community tables     │
 │ Service worker (offline,     │            │  /api/push/* (VAPID) │  role  │  push_subscriptions   │
 │  push handlers)              │            │  /api/strava/*       │        │  notifications        │
 │ Rule-based coach on device   │            └──────────┬───────────┘        │  strava_connections   │
 │                              │                       │ Anthropic API,     │ Auth (email, Google)  │
 │ supabase-js (anon key + the  │ ───────── PostgREST, Auth, Storage ──────► │ Storage: post-photos  │
 │  member's own JWT)           │                       Web Push, Strava API └──────────────────────┘
 └──────────────────────────────┘
        hosted on Vercel (static)
```

- **The app** (Vercel, static) does almost everything. Personal data never leaves IndexedDB. For
  the community it talks to Supabase directly with the public anon key and the member's own
  session token; row-level security decides what each member may read or write.
- **The server** (Render) exists only for things that need a secret: the AI coach (Anthropic
  key), Web Push (VAPID private key, and reading other members' push subscriptions with the
  service role), and Strava (client secret and tokens). It also serves `dist/` for `npm start`.
  Every feature on it is optional: it starts with no environment variables and logs what is off.
- **Supabase** holds community data only: profiles, posts, photos, kudos, comments, follows,
  blocks, reports, notifications, push subscriptions and Strava tokens. Never health data.

### Tech stack

| Area | Choice |
|---|---|
| Frontend | React 18.3, TypeScript 5 (strict), react-router-dom 6 (lazy routes) |
| Styling | Tailwind CSS 3.4 with ChaiUI tokens as CSS variables in `src/index.css`; components in `src/components/ui.tsx` |
| Icons, charts | lucide-react, Recharts (own chunk) |
| On-device data | IndexedDB via `idb` 8, database `forge-os`, version 3 |
| PWA | vite-plugin-pwa (Workbox); `public/push-handlers.js` added with `importScripts` |
| Community backend | Supabase (Postgres 17, Auth, Storage) via `@supabase/supabase-js` 2 (own chunk) |
| Server | Node 22 built-in `http`, no framework; `@anthropic-ai/sdk`, `@supabase/supabase-js`, `web-push` (server-only, in `server/package.json`) |
| AI model | `claude-sonnet-4-5` by default (`COACH_MODEL`); retired, change it before adding a key (see DEPLOYMENT.md) |
| Tests | Vitest 2 + fake-indexeddb; Postgres 16/17 for RLS tests; PostgREST 12 for integration tests |
| Build | Vite 5, `tsc --noEmit`; main bundle about 108 KB (CI limit 150 KB) |
| Hosting | Vercel (app), Render free plan (server), Supabase cloud |

`jose` is a root dependency used by tests and tooling for JWTs. The app itself uses no JWT
library.

### Folder map

```
FORGE-OS/
├── .github/workflows/ci.yml     quality job (types, tests, build, bundle size) + database job (RLS, PostgREST)
├── design/chaiui, chaiui-review ChaiUI design system and its review checklist
├── docs/
│   ├── PROJECT_BRIEF.md         original brief, 10 Oct 2026 (historical)
│   └── handoff/                 this handoff
├── public/                      icons, maskable icon, badge-72.png, push-handlers.js (service worker push + click)
├── server/                      Node server (see 04-server-api.md)
│   ├── coach-server.mjs         entry: reads env, wires features, listens
│   ├── app.mjs                  createApp: CORS, routing, security headers, static dist/ with SPA fallback
│   ├── http.mjs                 HttpError, sendJson, readBody/readJson (size limits), isUuid
│   ├── auth.mjs                 createTokenVerifier: checks a Supabase JWT via GET /auth/v1/user, 60 s cache
│   ├── coach.mjs                POST /api/coach handler and the coach system prompt
│   ├── push.mjs                 Web Push: subscribe, unsubscribe, send, schedule, in-memory reminder tick
│   ├── strava.mjs               Strava OAuth and activity import
│   └── package.json             server-only dependencies (web-push)
├── supabase/                    SQL, run in this order: schema, storage, photos, social, unblock, push, notifications, strava
│   └── tests/                   run.sh (RLS on throwaway Postgres), api.sh (PostgREST), supabase_shim.sql, rls_test.sql
├── src/
│   ├── main.tsx, App.tsx        entry, providers, lazy routes, AuthGuard on community routes
│   ├── index.css                ChaiUI tokens and component classes (btn, btn-outline, btn-soft, card, pill, field...)
│   ├── db/                      types.ts (the data model), database.ts (IndexedDB CRUD, export/import, wipe)
│   ├── store/                   AppContext (in-memory data + persistence + audit), appData, AuthContext, theme, toast, confirm
│   ├── hooks/                   useFeed (SWR feed), usePushApi, useUnreadCount
│   ├── lib/                     pure logic, every file unit-tested (R12)
│   ├── components/              ui kit, Layout (header, tab bar, quick-log +), charts, ErrorBoundary, Skeleton, ReminderRunner
│   ├── features/<area>/         onboarding, dashboard, training, nutrition, logging, health, analytics, coach,
│   │                            community, notifications, auth, settings (push, Strava), profile, notfound
│   └── __tests__/               unit tests; integration/ (journeys with a stateful fake backend); serverHarness.ts
├── vercel.json                  SPA rewrites, caching, security headers
├── render.yaml                  Render Blueprint for the server
├── DEPLOYMENT.md, CHANGELOG.md, README.md
```

### Routes

| Route | Screen | Notes |
|---|---|---|
| `/` | Dashboard, or Onboarding until onboarded | |
| `/training` | Plan calendar (week/month), Strength, HYROX, Runs tabs | |
| `/nutrition` | Food log, targets, hydration, supplements, nutrition coach | |
| `/analytics` | Progress: weekly review + run, lift, food, recover, HYROX charts | |
| `/coach` | My Athlete Coach (rule-based or AI) | |
| `/sleep`, `/steps`, `/body`, `/recovery`, `/hydration` | Health pages | |
| `/profile` | Profile and all settings (push, Strava, AI coach, reminders, backup...) | |
| `/community` | Feed | needs sign-in (AuthGuard) |
| `/community/post/:postId` | Post with comments | sign-in |
| `/community/search`, `/community/blocked` | Search members, blocked list | sign-in |
| `/community/profile/:userId`, `.../followers`, `.../following` | Member profile and lists | sign-in |
| `/notifications` | Notification centre | sign-in |
| `/settings/strava/callback` | Finishes Strava OAuth, then goes to `/profile` | sign-in |
| `/login`, `/signup`, `/forgot-password`, `/auth/callback`, `/auth/reset` | Auth pages, full screen | |
| `*` | Not found | |

The bottom tab bar has Home, Training, Nutrition, Community, Profile. The top bar has the logo,
the notification bell (signed in only), the theme switch and Coach. A floating + opens quick log
(hidden on Coach and community screens).

### Key modules and what they do

**State and data**
- `src/db/database.ts`: opens IndexedDB (v1 → v2 adds `audit`, v3 adds `socialCache` and
  `offlineQueue`, all additive), generic CRUD, `getByDateRange`, export/import (merge or
  replace, keeps one profile and settings record), `wipeAll`.
- `src/store/AppContext.tsx`: loads every store into memory, exposes `save`, `remove`,
  `saveSettings`, `reload`... `save` writes an audit entry when an existing record is edited.
- `src/store/AuthContext.tsx`: Supabase session for the community; health features never need it.

**Pure logic (`src/lib`)**
- `plan.ts`: the 15-week plan generator. `calc.ts`, `dates.ts`: pace, targets (Mifflin–St Jeor),
  timezone-aware dates. `dedupe.ts`, `audit.ts`: duplicate detection and audit summaries.
- `coach.ts`: the rule-based coach (about 13 intents, every answer tagged fact, calculation,
  estimate, suggestion or missing). `coachContext.ts`: the summary sent to the AI (no raw
  records, R1). `coachService.ts`: picks rule-based or AI, with timeout, circuit breaker, hourly
  limit and fallback.
- `analytics.ts`: weekly review and chart series. `reminders.ts`: reminder scheduling and the
  reminder-push plan.
- Community plumbing: `supabase.ts` (lazy client, `null` when not configured), `authService.ts`,
  `communityService.ts` (feed, posts, photos, kudos, comments, follows, blocks, reports,
  profiles; every call through `circuitBreaker` and `retry`), `feedCache.ts`, `offlineQueue.ts`
  and `offlineQueueProcessor.ts`, `imageCompressor.ts`, `sanitize.ts`, `rateLimiter.ts`,
  `deduplicatedMutation.ts`, `relativeTime.ts`, `simpleMarkdown.ts`.
- 1.1 features: `pushService.ts` (browser Push API, subscribe/unsubscribe, ask the server to send
  or schedule), `notificationService.ts` (inbox CRUD), `stravaService.ts` (connect, sync,
  mapping, de-duplication, disconnect).

**Cross-feature wiring worth knowing**
- `src/features/community/useSocialNotify.ts`: after a kudos, comment, follow request or accept
  succeeds, it inserts a `notifications` row (the database checks the event is real) and, only if
  that worked, asks the server to push. It never throws or blocks the action.
- `src/components/ReminderRunner.tsx`: in-app reminders every 60 s, and it keeps the server's
  scheduled reminder pushes in sync with the athlete's reminder times.
- `src/features/settings/PushRuntime.tsx`: listens for the service worker's navigate message
  after a notification tap, and re-checks the push subscription once a session.

### Request flows

**Kudos with a notification and a push**
1. The member taps kudos. `communityService.toggleKudos` inserts a `kudos` row with their JWT
   (RLS: they must be able to see the post).
2. `useSocialNotify` inserts a `notifications` row for the post's author. The insert policy calls
   `notification_allowed()`: the caller must be the actor, the kudos row must exist, neither side
   may have blocked the other, and no identical notification in the last 5 minutes.
3. Only if that insert worked, the app calls `POST /api/push/send {recipientId, type, postId}`.
   The server verifies the caller's token, checks again that the event happened and that they
   aren't blocked, applies a 5-minute de-duplication and a 30-a-minute rate limit, writes the
   text itself ("Vishal gave your post kudos"), skips the recipient's muted categories, and sends
   to each of their devices. Subscriptions that return 404 or 410 are deleted.
4. The recipient's bell picks the unread count up within 60 s; tapping the push opens the post.

**Strava import**
1. Profile asks `/api/health`; if `strava` is false it says Strava isn't switched on.
2. Connect: `GET /api/strava/auth-url` returns Strava's consent URL with a signed, 10-minute state
   tied to the member. Strava sends them back to `/settings/strava/callback`.
3. The callback posts `{code, state, scope}` to `/api/strava/exchange`; the server swaps the code
   using the client secret and stores the tokens in `strava_connections` (service role only).
4. Sync now: `GET /api/strava/activities?after=...` returns activities stripped to an allow-list
   (no maps, GPS or splits). The app maps them, skips duplicates and writes them to IndexedDB
   with `source: 'strava'`.

**AI coach question**
1. If AI is on, the app sends the question plus `coachContext` (a summary only) to
   `POST /api/coach` with the device's `COACH_ACCESS_TOKEN`.
2. On any failure (no server, no key, timeout, limit, circuit open) it answers with the
   rule-based coach and says why.

---

## 03. Data model, security and privacy

There are two databases with a hard wall between them:

- **IndexedDB on the athlete's phone** holds everything personal. It never syncs anywhere (R1).
- **Supabase Postgres** holds only community data, and every rule about who may see or change it
  is a row-level security policy or a column grant (R6).

### A. On-device: IndexedDB `forge-os`, version 3

Types are in `src/db/types.ts`; access goes through `src/db/database.ts` and `AppContext`.
Stores are keyed by `id` (UUID string). Dated stores have an `eventDate` index.

**Every record** has `id`, `createdAt`, `updatedAt` (ISO UTC), `source` and optional `notes`.
`source` is one of `manual`, `imported`, `device`, `seed` (generated plan), `coach` or `strava`.
Dated records add `eventDate: 'YYYY-MM-DD'`, the day the thing actually happened.

| Store | Main fields | Notes |
|---|---|---|
| `profile` (one record) | name, dob/age, height, weight, goal weight, country, timezone, units, goals, race division and date, training start, lifts, equipment, diet, allergies, supplements, sleep and step habits, water target, nutrition targets, `onboarded`, `supabaseUserId?` | `supabaseUserId` links the device to a community account after sign-in |
| `settings` (one record) | reminders, quiet hours, integrations list, water serving, theme, saved meals, `aiCoachEnabled?`, `coachUrl?`, `coachToken?`, `push?` `{enabled, categories?}`, `strava?` `{connected, athleteName?, lastSyncAt?}` | `push` and `strava` were added in 1.1; absent means off |
| `plannedWorkouts` | eventDate, phase, weekIndex, title, types, focus, warm-up, cool-down, runs[], exercises[], hyroxStations[], deload | `source: 'seed'` generated, `'manual'` edited by the athlete (kept on rebuild) |
| `runs` | kind (easy, tempo, long, interval, race, other), distanceKm, durationSec, avgPaceSecPerKm?, rpe?, elevationM?, route?, linkedPlanId?, `avgHr?`, `stravaActivityId?` | |
| `strength` | title, exercises[{name, group, sets[{reps?, weightKg?, rpe?, rir?, completed}]}], durationMin?, rpe?, linkedPlanId?, `stravaActivityId?` | |
| `hyrox` | title, mode (station, combo, simulation, race), stations[], runSegments?, totalTimeSec?, rpe?, linkedPlanId?, `stravaActivityId?` | `runSegments` has no form yet |
| `nutrition` | meal slot, name, time?, serving?, calories?, protein?, carbs?, fat?, fiber?, isSupplement? | blank stays `undefined` |
| `water` | amountMl | |
| `sleep` | eventDate = the day you woke up, bedtime, wakeTime, durationMin, quality?, restingHr?, hrv? | handles crossing midnight |
| `steps` | steps, distanceKm?, activeMinutes? | one manual record per day |
| `body` | weightKg?, measurements?, bodyFatPct? (measured only), photo? | photo stays on the device (R5) |
| `recovery` | fatigue, soreness, motivation, stress (1 to 5), pain? | one per day |
| `social` | the old on-device community posts from before 1.0 | kept for backward compatibility (R10) |
| `audit` | at, store, recordId, action (update, delete), summary, before, after | written on every edit and delete; photos stripped |
| `socialCache` (v3) | cached community feed posts | not health data, not in backups |
| `offlineQueue` (v3) | operation, payload, retryCount, maxRetries, lastError | community writes waiting to replay in order; dead letters after 5 tries |

Backups (`Profile → Data and backup`) export every health store as JSON. Import can **merge**
(no duplicates, newer `updatedAt` wins, keeps a single profile and settings) or **replace**.
`socialCache` and `offlineQueue` are not backed up. "Erase all data" clears everything, including
those two.

Small items kept in `localStorage` (not health data): the theme, push soft-ask dismissals, the
reminder pushes already sent today (per account), and a persistent-storage warning flag. The
app asks the browser for persistent storage on start (`navigator.storage.persist()`).

### B. Supabase: community data only

Apply the SQL in this order; each file is additive and safe to re-run:
`schema.sql` → `storage.sql` → `photos.sql` → `social.sql` → `unblock.sql` → `push.sql` →
`notifications.sql` → `strava.sql`.

| Table | Purpose | Key constraints |
|---|---|---|
| `profiles` | public community profile: display_name (1 to 60), bio (≤ 300), goals[], avatar_path | id = `auth.users.id`; created by the app on first signed-in visit |
| `follows` | follower → followee, `status` pending or accepted | PK (follower, followee); not yourself |
| `blocks` | blocker → blocked | PK; not yourself |
| `posts` | event_date, title, activity_type, caption, distance, duration, pace, elevation, station_detail, route_text, photo_path, is_pr, visibility (private, followers, public; default private) | `photo_path` must be inside the author's folder |
| `comments` | post_id, author_id, body (1 to 1000) | |
| `kudos` | post_id, user_id | one per member per post |
| `reports` | reporter_id, post_id?/comment_id?/user_id?, reason | at least one target; write-only for members |
| `push_subscriptions` | user_id, endpoint, p256dh, auth_key, device_tag (default, phone, desktop), muted[] | unique (user_id, endpoint); owner-only |
| `notifications` | user_id (recipient), actor_id, type (kudos_received, comment_received, follow_request, follow_accepted), post_id?, comment_id?, read | actor ≠ recipient; 3 indexes |
| `strava_connections` | user_id, strava_athlete_id, access and refresh tokens, expiry, athlete_name, scope, connected_at, last_sync_at | no access at all for app users |

Storage: one **private** bucket `post-photos`, 256 KB per file, WebP or JPEG only. Paths:
`<author>/<post>/thumb.webp` and `full.webp` for post photos, `<user>/avatar.webp` for avatars.
Photos are read through short-lived signed URLs.

#### The privacy model (enforced by RLS)

- **Posts:** `private` = author only; `followers` = author plus **accepted** followers;
  `public` = any signed-in member. Comments, kudos and photos follow the post's visibility.
- **Blocks** hide profiles, posts, comments, kudos, avatars and follow counts in both directions.
- **Anonymous visitors get nothing.** Every table and function is revoked from `anon`.
- Members can only write their own rows. A trigger stops anyone rewriting `author_id` or
  `created_at`. Only the followee can accept a follow, and only the `status` column is
  updatable on `follows`.
- **Reports** are write-only; moderators read them with the service role in the dashboard.
- **Notifications:** only the recipient reads them, and the only column they can change is
  `read`. An insert is accepted only when `notification_allowed()` agrees: the caller is the
  actor, the event really happened (the kudos row exists, the comment exists, the follow is
  pending or accepted), neither side has blocked the other, and the same notification wasn't
  created in the last 5 minutes.
- **Push subscriptions** are owner-only. The server reads other members' subscriptions with the
  service role, only to deliver a push.
- **Strava tokens**: the table has RLS on, a deny-all policy and no grants for `anon` or
  `authenticated`. Only the service role (the server) can touch it.

Security-definer helper functions (all with a pinned `search_path`, all revoked from `anon`):
`is_blocked_between` (answers only when the caller is one of the two people), `can_view_post`,
`can_view_post_id`, `profile_follow_counts`, `profile_follows` (accepted follows only),
`get_blocked_users` (blocker only), `notification_allowed`. Supabase's security advisor lists
these as "callable by signed-in users": that is intended, because the policies and the app need
them.

#### The default-grants lesson

Supabase grants every new table and function in `public` to `anon`, `authenticated` and
`service_role` by default. Revoking only from `anon` leaves signed-in users with full table
rights, which RLS policies alone don't always cover (column-level update limits, for one). So
every SQL file **revokes from both `anon` and `authenticated` first, then grants exactly what is
needed.** The test database (`supabase/tests/supabase_shim.sql`) applies Supabase's real default
grants, so the RLS tests catch a missing revoke. RLS test 25 checks this.

#### RLS tests (`supabase/tests/rls_test.sql`, 30 numbered scenarios)

1. author sees all own posts
2. stranger sees only public
3. a pending follow request grants nothing
4. follower cannot accept their own request
5. follower cannot insert an already-accepted follow
6. after the author accepts, follower sees followers-only but not private
7. nobody can write as someone else
8. comments and kudos follow post visibility
9. blocking hides everything both ways
10. anonymous visitors get nothing
11. reports are write-only for users
12. post photos follow post visibility; uploads stay in your own folder
13. authors cannot rewrite ownership or timestamps
14. thumb and full of a visible post are readable; a private post's are not
15. photo_path cannot point outside the author's own folder
16. the photo bucket only takes small WebP or JPEG files
17. avatars are readable by signed-in users, but not across a block
18. follow counts and lists show accepted follows only, to signed-in users
19. blocked users see no counts or lists for each other
20. only the blocker can list the people they blocked
21. push subscriptions are private to their owner
22. notifications: only the recipient reads them, and only flips "read"
23. notifications: only about something you really did, as yourself, once per 5 minutes
24. Strava tokens: no app user can read or write them
25. Supabase default grants are revoked: no hidden update rights, no block probing
26. kudos from someone on the other side of a block are hidden, both ways
27. the followee can accept a request, but cannot turn an accepted follow back to pending
28. `avatar_path` and `photo_path` refuse `..` and other people's folders
29. push endpoints must be https with no credentials, and the muted list is short
30. a stored photo cannot be moved into someone else's folder

`run.sh` runs all of them twice: on a new project, and on a 1.1 project upgraded with
`forge-os-supabase-security-migration.sql` (applied twice, to prove it can be repeated).

Any new table, policy, grant or function needs a new numbered test here (R13).

### C. What crosses the network, and what never does

| Data | Goes to | Never goes to |
|---|---|---|
| Runs, sets, HYROX, meals, water, sleep, steps, body, recovery, notes | nowhere (IndexedDB only) | Supabase, the server, Strava, pushes |
| Progress and body photos | nowhere | anywhere |
| A post the member chooses to share (only the fields shown on it) and its photo | Supabase (`posts`, `post-photos`) | |
| AI coach question | the server and Anthropic's API, with a **summary** (weekly totals, averages, latest check-in, plan position) | individual records, notes, injuries, allergies, photos |
| Push text | written by the server from fixed templates | any health data, any client-supplied text |
| Strava activities | Strava → server (stripped to an allow-list) → phone → IndexedDB | Supabase; maps, polylines, coordinates and splits are dropped on the server |
| Strava tokens | Strava ↔ server ↔ `strava_connections` | the app |

---

## 04. Server API (`server/`)

One Node 22 process, no framework. `server/coach-server.mjs` reads the environment and wires the
features; `server/app.mjs` does routing, CORS and security headers, and serves `dist/` for
everything that isn't `/api` (SPA fallback, `/assets/*` cached for a year, path traversal
blocked). Request bodies are capped at 200 KB.

Every feature is optional. With no environment variables the server still starts, serves the app
and answers `/api/health`; unconfigured routes return `503` with a plain explanation. The startup
log prints one line per feature, for example
`Push notifications: off (needs SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY)`.

Production: https://forge-os-coach.onrender.com (Render, free plan, Singapore, deploys `main`).

### Authentication

- **`/api/coach`**: optional shared secret. When `COACH_ACCESS_TOKEN` is set, the request needs
  `Authorization: Bearer <token>` (constant-time compare), else `401`. The athlete pastes the
  token into Profile → AI coach, stored only on their device.
- **`/api/push/*` (except `config`) and `/api/strava/*`**: the member's **Supabase session
  token** as `Authorization: Bearer <jwt>`. `auth.mjs` verifies it with `GET
  {SUPABASE_URL}/auth/v1/user`, caching results for 60 s. Missing or invalid → `401`.
- **CORS**: only origins listed in `ALLOWED_ORIGINS` get CORS headers (`GET, POST, OPTIONS`;
  `Content-Type, Authorization`); `OPTIONS` preflight returns `204`. Empty means same origin only.
- Security headers on every response: `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`.

### Endpoints

#### `GET /api/health`
`200 {"ok": true, "model": "claude-sonnet-4-5", "keyPresent": false, "authRequired": true, "push": false, "strava": false}`.
Public. The app uses `push` and `strava` to decide what to offer.

#### `POST /api/coach`
Body: `{ "question" (or "message"): string ≤ 2,000 chars, "context": object ≤ 120,000 chars serialised, "history"?: [{ "role": "user" | "assistant", "text": string }] (≤ 10) }`.
Response: `200 {"answer", "model", "tokensUsed"}`; a model refusal gives `200 {"answer", "refused": true, "tokensUsed"}`.
Errors: `400` (bad input), `401` (token), `413` (too large), `429` (API rate limit), `502` (API
rejected or unreachable), `503` (no Anthropic credentials). The system prompt in `coach.mjs`
forbids inventing data and requires saying when data is missing. The app sends only the summary
built by `src/lib/coachContext.ts` (R1). Server-side refusal fallback is enabled.

#### `GET /api/push/config`
Public. `{ "enabled": bool, "publicKey": "<VAPID public key>" }`. Lets the app work without a
build-time `VITE_VAPID_PUBLIC_KEY`.

#### `POST /api/push/subscribe`
`{ endpoint (https only), p256dh, authKey, deviceTag?: "default" | "phone" | "desktop", muted?: Category[] }` → `201 {"subscribed": true}`.
Upserts on (user, endpoint) **with the caller's own token** (RLS applies). `muted` holds the push
categories this device switched off; the server honours them because the sender's device can't
know them.

#### `POST /api/push/unsubscribe`
`{ endpoint }` → `200 {"unsubscribed": bool}`.

#### `POST /api/push/send`
`{ recipientId, type: "kudos_received" | "comment_received" | "follow_request" | "follow_accepted" (aliases "kudos", "comment"), postId? }`
→ `200 {"sent": bool, "deviceCount", "reason"?}` with reason `self`, `duplicate`, `rate_limited`,
`blocked`, `not_found` or `error`.
**The client never supplies text.** The server checks the event really happened (kudos row,
comment in the last 10 minutes, pending or accepted follow), that neither side blocked the other,
de-duplicates the same event for 5 minutes, limits each sender to 30 a minute, skips the
recipient's muted `social` category, and writes the message itself:

| Type | Text | Tap opens |
|---|---|---|
| kudos_received | "{name} gave your post kudos" | `/community/post/{postId}` |
| comment_received | "{name} commented on your post" | `/community/post/{postId}` |
| follow_request | "{name} wants to follow you" | `/community/profile/{recipient}/followers` |
| follow_accepted | "{name} accepted your follow request" | `/community/profile/{sender}` |

Subscriptions that answer `404` or `410` are deleted.

#### `POST /api/push/schedule`
`{ type: "reminder_workout" | "reminder_missing" | "reminder_meal_breakfast" | "reminder_meal_lunch" | "reminder_meal_dinner" | "reminder_water" | "reminder_bedtime" | "reminder_weigh" | "reminder_review" | "reminder_race", fireAt: ISO | null }`
→ `201 {"scheduled": true, "id"}` (or `{"scheduled": false}` when cancelled with `null`).
One pending push per (member, type), up to 8 days ahead, kept **in memory** and fired by a 60 s
tick. Fixed texts in `REMINDER_PUSHES` in `push.mjs`. Categories: `social`, `workout`, `meals`,
`water`, `sleep`, `weigh_in`, `weekly_review`, `race`.
Caveat: a restart forgets the schedule, and a sleeping free Render instance doesn't tick. The app
re-sends its schedule when it next opens; in-app reminders are unaffected.

#### `GET /api/strava/auth-url`
→ `{ "url" }`: Strava's consent screen for scope `activity:read`, with a state signed by HMAC
(client secret), tied to the member and valid for 10 minutes. Redirect URI:
`{APP_URL}/settings/strava/callback`.

#### `POST /api/strava/exchange`
`{ code, state, scope? }` → `{ "connected": true, "athleteName" }`. Refuses a forged, expired or
other member's state, or a scope without `activity:read` (`400`). Swaps the code with the client
secret and upserts the tokens into `strava_connections` with the service role. Tokens are never
returned.

#### `GET /api/strava/activities?after=ISO`
→ `{ "activities": [...], "count" }`. Defaults to the last sync, else 30 days. Refreshes an
expiring token; if Strava refuses the refresh, deletes the connection and returns
`401 {"reconnect": true}`. Up to 4 pages of 50. Each activity is stripped to `id, name, type,
sport_type, workout_type, distance, moving_time, elapsed_time, average_speed, max_speed,
average_heartrate, start_date, start_date_local, total_elevation_gain`: no map, polyline,
coordinates or splits. One sync per member every 2 minutes (`429` with `retryAfter`). Strava's
own `429` is passed on with the minutes until its window resets. Updates `last_sync_at`.

#### `POST /api/strava/disconnect`
→ `{ "disconnected": true }`. Revokes at Strava (`/oauth/deauthorize`) and deletes the row.
Activities already imported stay on the phone.

### Environment variables (server)

| Variable | For | Notes |
|---|---|---|
| `PORT`, `HOST` | all | defaults 8787 and 127.0.0.1; `0.0.0.0` automatically on Render |
| `ALLOWED_ORIGINS` | all | `https://forge-os-black.vercel.app` in production |
| `ANTHROPIC_API_KEY` | AI coach | optional; without it the coach is rule-based |
| `COACH_MODEL` | AI coach | default `claude-sonnet-4-5` (retired, see DEPLOYMENT.md). `COACH_EFFORT` is no longer used |
| `COACH_ACCESS_TOKEN` | AI coach | shared secret for `/api/coach` |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | push, Strava | token checks |
| `SUPABASE_SERVICE_ROLE_KEY` | push, Strava | secret; reading subscriptions to deliver, Strava tokens |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_EMAIL` | push | generate once with `cd server && npx web-push generate-vapid-keys`; changing them breaks every existing subscription |
| `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` | Strava | optional |
| `APP_URL` | Strava | where Strava sends members back; defaults to the first `ALLOWED_ORIGINS` entry |
| `STRAVA_OAUTH_BASE`, `STRAVA_API_BASE` | tests only | point at a stand-in Strava |

App build-time variables (Vercel): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (public by
design), `VITE_COACH_URL`, `VITE_VAPID_PUBLIC_KEY` (optional). They are baked in at build time,
so redeploy after changing them.

### Adding a server feature

Follow the pattern of `push.mjs` and `strava.mjs`: export a `createX(deps)` factory that takes its
clients (`admin`, `asUser`, `fetchImpl`, `now`, `log`) as arguments and returns route handlers
`(caller, body, url) => ({ status, body })`. Register it in `app.mjs` and wire it in
`coach-server.mjs` only when its environment is set. Test it through `src/__tests__/serverHarness.ts`,
which runs the real routing on a random port with the fake Supabase from
`src/__tests__/integration/fakeBackend.ts`.

---

## 05. Features: what exists and how it behaves

Status: **Done** = built, tested and live. **Partial** = works with a stated gap.
**Off** = built but switched off in production until a key is added. **Not built** = still to do.

### Personal athlete platform (on-device, works offline)

| Feature | Status | Behaviour and rules |
|---|---|---|
| Onboarding | Done | 9 steps: Welcome, Basics, Goals, Training, Nutrition, Lifestyle, Devices, Confirm, Join the community (optional, resumable). Previous values are drafts to confirm. "Create my dashboard" saves profile and settings and generates the plan. Gap: no inputs yet for profile photo, working weights, equipment, preferred days, cooking access, budget, stress, recovery days (the fields exist in the data model). |
| Dashboard | Done | Plan week and phase, status (On track, Needs attention, Recovery recommended, Missing data) with its reason, days to race, today's plan with Log buttons, rest-day state, logged today, step and water rings, sleep, weight, calories, protein, top priorities, weekly stats, quick-log grid. Status is rule-based from logged data only. |
| Quick log | Done | The + button: run, gym sets, HYROX, meal, water, body, sleep, steps, recovery. Pace = time / distance. Sleep is dated by wake day. Validation ranges. Duplicate detection asks first. Steps and recovery are one per day. Every entry can be edited and deleted (audited). |
| Training plan | Done | 15 weeks, 12 Oct 2026 to 24 Jan 2027, week and month views, day sheet (warm-up, runs with RPE, exercises with sets × reps, RPE, rest, cues, HYROX stations, cool-down), Log, Edit prescription, Move, Remove. Effort-based (RPE), no kg loads prescribed. Weekly km checked against target. Rebuild keeps manual edits. Missed = past planned day with no log. |
| Strength | Partial | Sets with reps, kg, RPE; previous best per exercise; volume; PRs. Gap: RIR and rest are in the data model but not in the form. |
| HYROX | Partial | 8 stations with Men Open defaults (flagged "confirm for your event"), modes station, combo, simulation, race; best time per station with its load and distance. Gap: no form for run segments between stations or transitions. |
| Running analytics | Done | Weekly and monthly km, pace trends, longest run, best 5 km effort. "Not enough data yet" instead of fake points. |
| Nutrition | Partial | Daily food log by slot with calories and macros, targets (estimated only when weight, height and age exist), 18 built-in vegetarian foods, custom foods, saved meals, backdating, "Ask My Nutrition Coach". Gap: no external food database, recipes or electrolytes. |
| Hydration | Done | One-tap amounts, custom, undo, ring, 7-day chart. |
| Sleep, recovery | Done | Bedtime, wake time, duration across midnight, quality, resting HR, HRV; fatigue, soreness, motivation, stress, pain. Rule-based easing-off guidance, never diagnosis. |
| Steps | Partial | Manual daily steps, distance, active minutes; source label. Gap: no device sync. |
| Body and photos | Done | Weight, measurements, measured body fat only, weekly-average trend, private on-device photo gallery. |
| My Athlete Coach | Done | Rule-based on device (about 13 intents plus "How was my week?", "Suggest tomorrow's workout", "What should I eat today?"), answers tagged fact, calculation, estimate, suggestion or missing. Optional AI mode (see below). Weekly report on demand. |
| Progress (analytics) | Done | Weekly review plus period charts for running, strength, HYROX, nutrition, recovery and sleep, each with a table view. |
| Reminders | Done | Workout, missing log, meals (3 a day), water (every 2 h until an hour before bed), bedtime, weekly weigh-in, weekly review, race countdown; quiet hours; next-reminder preview; test button. Fire while the app is open; with push on, also when closed. |
| Data and backup | Done | Event-date history, audit log for every edit and delete, export JSON, import merge or replace, erase all (with confirmation), persistent storage requested. |
| Settings and profile | Done | Profile, goals, race and plan dates, targets, supplements, water serving, theme, reminders, notifications, Strava, AI coach (URL, token, server check), device integrations list, edit history, About (version). |

### Community (Supabase, needs sign-in)

| Feature | Status | Behaviour and rules |
|---|---|---|
| Accounts | Done | Email sign-up and sign-in with confirmation, Google OAuth, forgot and reset password, PKCE. Signing out never touches health data. The `profiles` row is created on the first signed-in visit. |
| Feed | Done | Own posts, public posts and followers-only posts of people you follow; cached first, 60 s polling, refresh, infinite scroll, offline banner, empty and error states. |
| Posts | Done | Create from a recent run, gym or HYROX session on this device (only the shown fields are posted), photo (WebP thumb and full), PR flag, visibility (private by default). Edit and delete own. Offline posts are queued. |
| Kudos, comments | Done | Optimistic, queued offline, rolled back on error; delete own comments (the database also lets a post's author delete comments on it). |
| Profiles, follows | Done | Avatar upload, counts, follow state machine (request, pending, accepted), followers and following lists, pending requests on your own followers tab, search with debounce. |
| Block, report | Done | Block hides everything both ways and drops their posts from the cache at once; blocked list with unblock; report posts, comments or members (write-only). |
| Notification centre | Done | `/notifications`: kudos, comments, follow requests and accepted follows from the last 90 days, newest first, unread marker, tap opens and marks read, mark all read, pull to refresh, load more. Bell with unread count in the top bar (neutral badge), 60 s polling and refresh on focus. The database refuses fake, duplicate (5 min) and blocked notifications. |
| Push notifications | Off in production | Built and tested. Profile → Notifications: enable on this device, 8 category switches, disable all. In-app soft ask (never on first load, hidden 7 days after dismissing). Social pushes after kudos, comments, follow requests, accepts; reminder pushes scheduled from the device's plan. Needs `SUPABASE_SERVICE_ROLE_KEY` on Render to switch on. On iPhone, only for the installed (home screen) app. |
| Strava import | Off in production | Built and tested. Connect, Sync now, Disconnect in Profile. Runs, trail runs and virtual runs → runs; weight training → strength; Crossfit → hybrid (HYROX) sessions; walks, hikes, rides and other types skipped. Duplicates skipped (same Strava id, or same day within 0.1 km and 2 min of a hand-logged run). Each sync re-reads the last 7 days. Without Strava keys on the server, Profile says "Strava import isn't switched on for Forge OS yet" and shows no button. |
| AI coach | Off in production | Built and tested. Opt-in per device with a consent notice; 10 questions an hour; 30 s timeout; falls back to the rule-based answer with the reason. Needs `ANTHROPIC_API_KEY` on Render. |

### Not built

- Device integrations: Apple Health, Health Connect, Google Fit, Garmin, Fitbit (listed in Profile
  as "Not available"; need a native wrapper or partner APIs).
- Units other than km and kg (the profile stores a preference, the app ignores it).
- Route maps from GPS, shareable image cards.
- Scheduled delivery of the weekly report.
- Automatic Strava sync (manual only, by design, to protect Strava's app-wide rate limits).
- An in-repo end-to-end browser test suite (see [08](#what-was-lost)).

See [section 09](#09-next-steps-gaps-and-risks) for the prioritised backlog.

---

## 06. History and decisions

Everything below is on `main`, authored as Vishal Bhardwaj. `git log` has the full messages; they
are detailed and worth reading for any area you touch.

### Timeline

#### 0.1.0: the personal app (10 Oct 2026)

| Commit | What |
|---|---|
| `aa6df7d` | First build: local-first PWA with onboarding, dashboard, 15-week plan, logging for every record type, nutrition, health pages, rule-based coach, local community feed, analytics, IndexedDB with export and import. |
| `ccfdca0` | Edit any record with an audit history (IndexedDB v2), duplicate detection, month calendar, editable prescriptions, saved meals, private progress photos, foreground reminders, the AI coach server (`server/coach-server.mjs`), the first Supabase schema and RLS tests. 39 unit tests. |
| `5e18712`, `e8bfddf`, `3fc0b52` | The owner added the ChaiUI design skill; Vite bumped to 5.4.21; `skills-lock.json`. |
| `e1117ed` | Whole app restyled with ChaiUI (tokens, fonts, buttons, confirm dialog, copy rules). |
| `24288d7`, `0122cd0` | `docs/PROJECT_BRIEF.md` (now historical). |
| `ebd8788`, `be0ba9f`, `6edac85` | `vercel.json`; CORS and an access token on the coach server for a separately hosted app; `render.yaml`. |
| `454ddcc` | AI labels renamed, design guides moved to `design/`, owner added. |

After this, the owner asked for every trace of the AI assistant to be removed from the history and
the code, and for him to be the only author. The history was rewritten so every commit is his.

#### 1.0.0: the community, in 8 phases (15 to 16 Oct 2026)

| Commit | Phase |
|---|---|
| `afa7a5c` | **1. Foundation.** `@supabase/supabase-js` and `jose` added; lazy Supabase client; circuit breaker, retry with backoff, rate limiter, offline queue, sanitise, image compressor, deduplicated mutation; IndexedDB v3 (`socialCache`, `offlineQueue`); persistent storage request. 65 tests. |
| `5ef0419` | **2. Sign-in.** authService (email, Google, reset), AuthProvider, AuthGuard on `/community`, auth pages, onboarding step 8 "Join the community", sign out in Profile. 75 tests. |
| `06dfa67` | **3. Service layer.** communityService (cursor-paginated feed, posts, photos with signed-URL cache, kudos, comments, follows, blocks, reports, profiles), feed cache, offline queue processor, useFeed; `photos.sql`; PostgREST integration tests (`api.sh`). 93 tests. |
| `b234aa3` | **4. Feed UI.** FeedPage, PostCard (optimistic kudos), CreatePostSheet, EditPostSheet, PostDetailPage. 106 tests. |
| `96b693c` | **5. Profiles and safety.** Search, profile pages, follow state machine, followers lists, avatars, block and report; `social.sql`. 116 tests. |
| `57542ee` | **6. Coach integration.** coachService with fallback, summary-only AI context (R1), CoachPage, `unblock.sql` and BlockedUsersPage. 132 tests. |
| `609b590` | **7. Analytics and polish.** Progress page with six period charts and table views, more reminders, error boundaries, skeletons, 404, lazy-loaded pages. |
| `9d7df12` | **8. QA.** 22 journey integration tests, GitHub Actions CI, axe fixes (no violations on 26 screens in both themes), maskable icon, safer post-login redirect, security headers. |

#### 1.1.0: push, notification centre, Strava (16 Oct 2026)

| Commit | What |
|---|---|
| `0ef465b` | **Push notifications.** Server split into modules; Supabase token check; `/api/push/*`; `web-push` as a server-only dependency; service worker handlers; Profile settings with 8 categories; soft ask; reminder pushes; social pushes. `push.sql`, RLS test 21. |
| `d00b9e5` | **Notification centre.** `notifications.sql` with `notification_allowed()`; notificationService; bell with unread count; `/notifications` page; RLS tests 22 and 23. |
| `347ae69` | **Strava import.** `server/strava.mjs`, `strava.sql` (RLS test 24), stravaService, StravaConnect, StravaCallback. |
| `5eab16f` | DEPLOYMENT.md, CHANGELOG.md, README; version 1.1.0. |
| `ddb04f6`, `0373f63` | **Database hardening** found while deploying to the real Supabase: revoke Supabase's default grants (signed-in users had a table-wide update right on `follows`, and anyone could probe blocks through `is_blocked_between`); the test shim now mirrors Supabase's defaults; RLS test 25; `touch_updated_at` search path pinned. Deployment notes. |
| `4af3560` | Strava panel asks `/api/health` and says Strava isn't switched on instead of offering a button that can only fail. |

#### 1.2.0: Athletic OS and security hardening (25 Dec 2026)

The new design, a hardened server and database rules, a Content-Security-Policy, an accessibility pass
over every screen, and tests for all of it. The full list is in CHANGELOG.md. Existing Supabase projects
need `supabase/forge-os-supabase-security-migration.sql`.

#### Deployment work (16 Oct 2026)

- Applied all 8 SQL files to the real Supabase project as migrations, then ran a rolled-back
  smoke test there (two temporary members, every rule checked, nothing left behind).
- Created the Render service `forge-os-coach` and set its environment.
- Found that Vercel's production branch was still the old pre-rewrite branch, so every `main`
  push had only produced previews and the live site was showing 10 Oct code. Set the app's
  environment variables on Vercel and deployed `main` to production by hand. The owner then
  switched the production branch to `main`, made `main` the GitHub default and deleted the old
  branch.

### Decisions worth knowing (and why)

**Architecture**
- **Health data stays on the device** (R1). It is the core promise of the app. Any feature that
  seems to need health data on a server (AI, Strava, push) was designed around a summary, a
  server-written template, or a pass-through to the phone instead.
- **One small Node server instead of Edge Functions** (R8). It holds every secret and is easy to
  test with fakes (`serverHarness.ts`). It must start with no configuration.
- **Polling, not Realtime** (R9): 60 s SWR for the feed and the unread count keeps the free tier
  cheap and the code simple.
- **Server-only dependencies go in `server/package.json`** (R17 forbids touching the app's
  dependencies). Render installs both with `npm ci --omit=dev && npm ci --omit=dev --prefix server`.

**Push notifications** (deviations from the owner's spec, all reported to him at the time)
- `sendPushToUser` doesn't accept message text: the server writes it and first confirms the event
  in the database, so nobody can spam or put words in someone else's notification.
- `GET /api/push/config` publishes the VAPID public key, so `VITE_VAPID_PUBLIC_KEY` is optional.
- Push needs a community sign-in (subscriptions belong to an account).
- Muted categories are stored with the subscription on the server, because the sender's device
  can't know the recipient's choices.
- Taps open the app's real routes (`/training`, `/nutrition`...), not the `/log/*` paths in the spec.
- The notification bell lives in the top bar, not the bottom nav, and its badge is neutral (ChaiUI:
  no strong colour fills). Enable buttons are `btn-soft` (one solid button per screen).
- Notification de-duplication is enforced by the database policy, not just the app.

**Strava**
- No `VITE_STRAVA_CLIENT_ID`: the server builds the consent URL, so the app needs nothing.
- Walks, hikes and rides are **not** imported. Runs have no activity-type field, so they would be
  counted in every running chart and weekly km target. Adding them properly needs a new field
  and a filter in about 50 places.
- Manual sync only, with a 2-minute cooldown per member: Strava's rate limits are per
  application, so 200 members auto-syncing at once would hit them.
- New Strava apps connect only their owner ("Single Player Mode") until Strava reviews them, and
  the owner has said Strava API access needs a paid Strava plan. Strava is therefore off in
  production, and the app says so.

**Database**
- Every SQL file is additive and re-runnable (R10).
- Revoke from `anon` **and** `authenticated` before granting (see
  [03](#the-default-grants-lesson)).
- The Content-Security-Policy (1.2) fixes which servers the app may contact: Supabase and
  `https://forge-os-coach.onrender.com`. Another coach URL typed into Profile works only after it is
  added to `connect-src` in `vercel.json`.

**Smaller choices**
- The notification centre and Strava callback reuse the community AuthGuard.
- The version shown in Profile → About comes from `package.json` (`__APP_VERSION__`); two tests
  check its text, so update them if you bump the version.

### Things that went wrong and how they were fixed (so you don't repeat them)

- The app never read the bodies of push responses, which left requests hanging in some browsers.
  All push calls now drain the response.
- Every reload re-sent all 10 reminder schedules. The device now remembers what it sent per
  account and day.
- An RLS test passed without testing anything (the blocked user couldn't select the comment it
  needed). Tests now use fixed ids through `set_config`. Always check a new RLS test **fails**
  against the old SQL.
- web-push always uses HTTPS, so local push tests need a self-signed HTTPS stand-in trusted with
  `NODE_EXTRA_CA_CERTS`.
- The local test environment's service-role token was hard-coded with an expiry and silently
  broke every service-role test once it expired. Mint tokens fresh on every run.

---

## 07. Live infrastructure

All three services are on the owner's own accounts. He has asked for deployment work to be done
through the Vercel, Render and Supabase connectors where they allow it. **Never put secrets in the
repo or in docs**; they live only in the hosts' settings.

State below was last checked on **25 Dec 2026** unless marked otherwise.

### GitHub

- Repo `Vishalbha625/FORGE-OS`, public, default branch **`main`** (the only branch).
- CI: `.github/workflows/ci.yml` on every push and pull request to `main`. Green on every commit up
  to `4af3560`.

### Vercel (the app)

| Item | Value |
|---|---|
| Project | `forge-os`, id `prj_XoJ8Gk4GBSyQFdHrqodbMBdoZaCi`, team scope `pb574563-5864` (`team_sDNz9WaeLbdbK6epn8jtodZY`) |
| Production domain | https://forge-os-black.vercel.app |
| Framework | Vite; build `npm run build`, output `dist` (from `vercel.json` and project settings) |
| Production branch | the owner reports he set it to `main` (16 Oct); not verified through the API |
| Environment (production and preview) | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_COACH_URL` = `https://forge-os-coach.onrender.com`, `VITE_VAPID_PUBLIC_KEY`. There is also an old, empty `VITE_COACH_API_URL` that the app doesn't read; it can be deleted. |
| Last known production deploy | `dpl_6P3mSemXSr69jsBe3x6TwTK76zv8`, commit `4af3560` (16 Oct) |

`vercel.json` rewrites every path except `/assets/*` and `/api/*` to `index.html`, caches hashed
assets for a year, never caches `sw.js`, and sets `X-Content-Type-Options`, `Referrer-Policy`,
`X-Frame-Options`, `Permissions-Policy` and, from 1.2, a Content-Security-Policy.

### Render (the server)

| Item | Value |
|---|---|
| Workspace | "My Workspace", `tea-damf5qek1f9s738r1es0`. It also contains an unrelated service, `Google-Photos-Clone`: **don't touch it**. |
| Service | `forge-os-coach`, `srv-db91es0n74is73d603p0`, https://forge-os-coach.onrender.com |
| Plan, region | free, Singapore |
| Deploys | automatically on every push to `main` |
| Build, start | `npm ci --omit=dev && npm ci --omit=dev --prefix server`, then `npm run server` |
| Health check path | **not set** (should be `/api/health`; the connector can't set it) |
| Environment set (names only) | `NODE_VERSION`=22, `ALLOWED_ORIGINS`, `APP_URL`, `COACH_ACCESS_TOKEN`, `COACH_EFFORT`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_EMAIL` |
| Environment missing | `SUPABASE_SERVICE_ROLE_KEY` (so push is off; last checked 16 Oct), `ANTHROPIC_API_KEY` (AI coach off, by choice for now), `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET` (Strava off; needs a paid Strava plan) |

The `COACH_ACCESS_TOKEN` and VAPID keys were generated on 16 Oct and exist only in Render's
environment. The VAPID public key is also on Vercel as `VITE_VAPID_PUBLIC_KEY`; the two must
match. Changing the VAPID pair invalidates every push subscription.

Free-plan behaviour: the instance sleeps after about 15 minutes idle and takes up to a minute to
wake. The app handles this (coach falls back, Strava waits); scheduled reminder pushes held in
memory don't fire while asleep and are lost on restart.

### Supabase (community database, auth, photos)

| Item | Value |
|---|---|
| Project | "Forge OS", ref **`mpppxfwoaduiyptdjsjn`**, region `ap-northeast-2` (Seoul), Postgres 17 |
| API URL | `https://mpppxfwoaduiyptdjsjn.supabase.co` |
| Status | Found **`INACTIVE` (paused)** on 25 Dec 2026 and **restored the same day** (`ACTIVE_HEALTHY`; schema, policies and bucket intact). Free projects pause after a week without traffic; while paused, sign-in, the feed, notifications and photos don't work, though the personal app still does. Restore from the dashboard or the connector's `restore_project`. |
| Schema | all 8 SQL files applied on 16 Oct as migrations `01a_schema_types` … `08_strava`, plus `09_touch_search_path`. The repo's `schema.sql` matches what is live. |
| Data | 25 Dec: 2 accounts in `auth.users`, 1 community profile, no posts. (Empty on 16 Oct; the rolled-back smoke test left nothing behind.) |
| Security advisor | only the expected "security definer function callable by signed-in users" notes for the 7 helper functions |
| Auth settings | the owner reports he turned on email confirmation, set the Site URL and redirect URLs, and added Google sign-in (16 Oct). Not visible to the connector, so not verified. Expected values are in [`DEPLOYMENT.md`](#appendix-deployment-guide-deploymentmd) section 1. |
| Photo bucket | `post-photos`, private, 256 KB limit, WebP and JPEG only |

### Open items

| # | Item | Who | How |
|---|---|---|---|
| 1 | **Keep Supabase awake** (restored 25 Dec after pausing) | owner | Decide on a paid plan or regular traffic; otherwise it pauses after a week idle and must be restored again. |
| 2 | Add `SUPABASE_SERVICE_ROLE_KEY` to Render (turns push on) | owner | Supabase → Project settings → API → service_role; Render → forge-os-coach → Environment. Must be the `forge-os-coach` service, exact name. |
| 3 | Set Render health check path to `/api/health` | owner | Render → forge-os-coach → Settings → Health Checks |
| 4 | Confirm Vercel's production branch is `main` | owner or agent | Push any commit to `main` and check the deployment's target is production |
| 5 | Re-authorise the Vercel connector for team `pb574563-5864` | owner | The connector now returns 403 for project and deployment reads; its error asks for `authorize_team_access` |
| 6 | Run the live checklist | owner | Sign up, confirm email, onboard, post with photo, kudos and comment from a second account, search, coach, install the PWA, offline mode (see [`DEPLOYMENT.md`](#appendix-deployment-guide-deploymentmd) section 5) |
| 7 | Optional: `ANTHROPIC_API_KEY` | owner | console.anthropic.com → API keys; set a spend limit |
| 8 | Optional: Strava | owner | needs a paid Strava plan, a Strava API app with callback domain `forge-os-black.vercel.app`, and Strava's review to go beyond one athlete |

### Tool quirks seen so far

- **Vercel connector:** calls that pass `teamId` were refused (403) on 16 Oct while the same calls
  without it worked; by 25 Dec even those were refused and the error asked for
  `authorize_team_access`. It can't change the production branch, and reading deployment logs or
  fetching the live site through it was refused.
- **Supabase connector:** `apply_migration` with any `drop ... if exists` statement hangs until it
  times out (it seems to wait for a confirmation that never arrives). On a fresh database the drops
  are no-ops, so leave them out there; keep them in the repo files for re-runs. Check the database
  state after any timeout before retrying. It can't read or change Auth settings or secret keys.
- **Render connector:** creating services and setting environment variables works; it can't set
  the health check path; log queries are sometimes unavailable.
- **Cloud sandboxes** may block `*.vercel.app` and `*.supabase.co` over plain HTTPS, so live checks
  may only be possible through the connectors.

---

## 08. Testing and quality

### What runs today

| Suite | Count | Command | Needs |
|---|---|---|---|
| Unit and integration (Vitest) | **275 pass**, 14 skipped | `npx vitest run` | nothing (fake-indexeddb, fake Supabase) |
| Community service against a real PostgREST | 14 (the skipped ones above) | `POSTGREST=/path/to/postgrest bash supabase/tests/api.sh` | Postgres server binaries, PostgREST v12 |
| Row-level security on real Postgres | **30 scenarios**, on a new and an upgraded database | `bash supabase/tests/run.sh` | Postgres server binaries (`initdb`, `pg_ctl`) |
| Typecheck | | `npx tsc --noEmit` | |
| Build and bundle size | main bundle about 108 KB, limit 150 KB | `npm run build` | |

All of these were re-run on 25 Dec 2026 in a fresh environment (Vitest and RLS) and pass.

**CI** (`.github/workflows/ci.yml`, Node 22) runs on every push and pull request to `main`:
- `quality`: `npm ci`, `tsc --noEmit`, `vitest run`, `npm run build`, main bundle ≤ 150 KB,
  `node --check server/coach-server.mjs`.
- `database`: installs PostgREST v12.2.3, runs `run.sh` and `api.sh`.

Before every push: typecheck, unit tests, build, and the RLS tests if you touched SQL (R14).

### How the tests are organised

- `src/__tests__/<module>.test.ts`: one file per `src/lib` module (R12), plus component tests
  (`postCard.test.tsx`, `notificationBell.test.ts`, `errorBoundary.test.ts`, `skeleton.test.ts`).
- `src/__tests__/integration/`: journey tests that drive the real screens and services with a
  real IndexedDB (fake-indexeddb) and `fakeBackend.ts`, a **stateful Supabase stand-in that
  applies the same rules as the SQL policies** (visibility, blocks, follows, notification checks,
  owner-only tables, upsert conflicts, column limits). When you add a table or a policy, model it
  in `fakeBackend.ts` too, or journey tests will disagree with the real database.
  - `newUserJourney`, `communityJourney`, `socialJourney`, `coachJourney`, `dataIntegrity`.
  - `appHarness.tsx` renders the app with its providers; `journeyFixtures.ts` holds sample data.
- `src/__tests__/serverHarness.ts`: starts the real server routing (`createApp`) on a random port
  with the fake backend behind it; used by `pushServer.test.ts` and `stravaServer.test.ts`.
- `src/__tests__/community.integration.test.ts`: the community service against a real PostgREST;
  skipped unless `api.sh` provides `API`.
- `supabase/tests/rls_test.sql`: numbered scenarios, run as `authenticated` or `anon` with
  `request.jwt.claim.sub` set. `supabase_shim.sql` creates the Supabase roles, `auth.uid()`, a
  minimal `storage` schema, and **Supabase's real default grants**.

Writing a new RLS test: make it fail first against the old SQL (otherwise it may be passing
without testing anything), and use fixed ids through `set_config` when a later step can't
`select` the row it needs.

### What was lost

During 1.0 and 1.1, more than **300 end-to-end browser checks** (plus the accessibility scans) ran with Playwright against a full
local stack. **Those scripts were never committed: they lived in a temporary workspace that no
longer exists.** The suites covered:

| Suite | Checks | Covered |
|---|---|---|
| core app | 38 | onboarding, logging, plan, analytics, backup, offline |
| auth | 30 | sign-up, sign-in, reset, guard, sign-out keeps health data |
| community | 37 | feed, posts with photos, kudos, comments, offline queue |
| social | 33 | profiles, follows, search, block, report |
| unblock | 5 | blocked list |
| coach | 22 | rule-based and AI (with a stand-in Anthropic API) |
| phase 7 | 50 | progress charts, reminders, settings, About |
| PWA | 14 | install manifest, service worker, offline reload |
| push API | 15 | subscribe, send, encrypted delivery (RFC 8291 decrypt) |
| push UI | 25 | settings, soft ask, permission states, taps |
| notifications | 18 | bell, inbox, mark read, blocks hide items |
| Strava | 29 | OAuth, sync, de-duplication, nothing sensitive reaches the device, disconnect |
| Strava off | 3 | no Connect button without server keys |
| accessibility | 29 screens × 2 themes | axe WCAG 2.1 AA, no violations |

Rebuilding them **inside the repo** (for example `e2e/` with `@playwright/test`, which would need
the owner's agreement because it is a new dev dependency under R17) is the most valuable testing
task left. See [09](#09-next-steps-gaps-and-risks).

#### How the full local stack was built (to recreate the end-to-end tests)

1. **Postgres** on a spare port, loaded with `supabase/tests/supabase_shim.sql` and then the 8 SQL
   files in order (the same as `api.sh` does).
2. **PostgREST v12** in front of it with a known `jwt-secret`, roles `anon`, `authenticated`,
   `service_role` granted to `authenticator` (see `api.sh`).
3. A **small Node proxy** standing in for the Supabase URL: `/rest/v1/*` → PostgREST, and
   `/auth/v1/user` → verify the HS256 JWT with `jose` and return `{ id }` (the server's
   `auth.mjs` calls this).
4. **Tokens minted fresh on every run** with `jose` (HS256, same secret): `anon`, `service_role`
   and one per test member (`sub` = their uuid). Never hard-code them: they expire.
5. **The app** built with `VITE_SUPABASE_URL` = the proxy and `VITE_SUPABASE_ANON_KEY` = the anon
   token, and a signed-in session injected into `localStorage` (`sb-<host>-auth-token`).
6. **The server** (`node server/coach-server.mjs`) with `SUPABASE_*` pointing at the proxy, a test
   VAPID pair, and for Strava `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`, `APP_URL`,
   `STRAVA_OAUTH_BASE` and `STRAVA_API_BASE` pointing at a stand-in.
7. **Stand-ins over HTTPS** with a self-signed certificate (`web-push` only sends over HTTPS):
   a push service that records and decrypts deliveries, a Strava that approves OAuth instantly
   and returns activities with maps and GPS (to prove they get stripped). Trust the certificate
   with `NODE_EXTRA_CA_CERTS`; launch the browser with `ignoreHTTPSErrors`.
8. **Push in a headless browser**: an init script fakes `Notification` and `PushManager` and
   returns a subscription pointing at the stand-in push service.
9. A stand-in **Anthropic API** that records the request, to check the coach never sends raw
   records (R1).

### Quality bars to keep

- No axe violations on any screen, dark and light.
- No sideways scroll at 390 px.
- No page errors in the console during a journey.
- Main bundle under 150 KB; every page lazy-loaded.
- ChaiUI review checks clean (`design/chaiui-review/SKILL.md`): no em dashes in `src`, one solid
  button per screen, no shadows, no orange fills.

---

## 09. Next steps, gaps and risks

The race is on **24 January 2027**. Anything that helps the owner train and log reliably until then
comes before new community features. Confirm priorities with him before large work; he likes a
spec, then one commit per checkpoint, then a report.

### Now: get production fully working (mostly the owner's clicks)

1. **Keep Supabase awake.** It paused after a week idle and was restored on 25 Dec; it will pause
   again unless it moves to a paid plan or gets regular traffic.
2. Add `SUPABASE_SERVICE_ROLE_KEY` on Render to switch push on; set the health check path.
3. Confirm Vercel builds `main` as production; re-authorise the Vercel connector.
4. Run the live checklist end to end on a phone, with two accounts.
5. Optional: `ANTHROPIC_API_KEY` (with a spend limit) for the AI coach.

### Next: protect what exists

1. **Rebuild the end-to-end browser suite in the repo** (Playwright) and run it in CI, using the
   recipe in [08](#how-the-full-local-stack-was-built-to-recreate-the-end-to-end-tests).
   Needs the owner's OK for a new dev dependency (R17).
2. **Reminder pushes on the free plan are unreliable** (in-memory schedule, sleeping instance).
   Options: a paid Render instance; or persist the schedule in a Supabase table and have a Render
   cron job send due pushes (no Edge Functions, R8). Needs an RLS-tested table (R13).
3. **Coach model**: `claude-sonnet-4-5` is retired. Pick a current model before adding an API key
   (DEPLOYMENT.md, "The coach model").
4. **Notification housekeeping**: a scheduled job for
   `delete from public.notifications where created_at < now() - interval '90 days'`.
5. Remove the unused `VITE_COACH_API_URL` variable on Vercel.

### Then: close the single-user gaps (from the original brief, still open)

- Onboarding inputs for profile photo, working weights for main lifts, equipment, preferred
  training days, cooking access, budget, stress, recovery days (the fields exist in the model).
- RIR and rest in the strength form.
- HYROX run segments and transitions (form plus analytics; `runSegments` already in the model).
- Electrolytes in nutrition; an external food database (USDA, Open Food Facts or an Indian food
  database: ask the owner) and recipes.
- Unify the timezone helpers: most dates use the profile timezone, a few screens still use a
  fixed IST helper.
- Unit switching (mi, lb): the profile stores the choice, the app ignores it.
- Scheduled delivery of the weekly report (would reuse push).

### Later: bigger features (each needs the owner's decision)

- **Strava**, once the owner has a paid Strava plan: create the Strava app, add the keys, apply
  for more than one athlete. Then consider walks and rides (needs an activity-type field on runs
  and filtering in every running chart) and auto-sync (only when the last sync is over 6 hours old,
  with random delay, to stay inside Strava's app-wide limits).
- **Device data**: Apple Health and Health Connect need a native wrapper (Capacitor); Garmin and
  Fitbit need partner API access.
- Route maps, shareable image cards for posts, moderation tools for reports (today moderators
  read the `reports` table with the service role).
- Optional owner-only cloud backup of health data. This would change R1 and must be the owner's
  explicit decision.

### Known risks

- **IndexedDB can be cleared** by the browser or the user; export backups regularly. Persistent
  storage is requested but not guaranteed.
- **iPhone push** works only for the installed (home screen) app.
- **Supabase free plan** pauses after a week idle; **Render free plan** sleeps after 15 minutes.
- **Strava terms** limit how Strava data may be shown and shared; imported activities stay on the
  athlete's own device, which fits.
- **AI cost and privacy**: each AI question sends a weekly summary to Anthropic's API. It is
  opt-in per device, capped at 10 an hour.
- **HYROX standards** change by event and season; station loads are defaults to confirm.

### Checklist for any change

1. Re-read the rules in [01](#01-purpose-goals-and-the-rules-you-must-keep). Check R1, R2, R4, R6, R10 especially.
2. Pure logic in `src/lib` with tests; UI in `src/features/<area>`; ChaiUI copy and buttons.
3. New SQL: additive, revoke then grant, an RLS test that fails on the old SQL, mirror it in
   `fakeBackend.ts`, apply to Supabase in order, and update `DEPLOYMENT.md`.
4. New server feature: a `createX(deps)` factory, off unless configured, tested through
   `serverHarness.ts`, documented in `04-server-api.md` and `DEPLOYMENT.md`.
5. `npx tsc --noEmit && npx vitest run && npm run build`, plus `bash supabase/tests/run.sh` for SQL.
6. Update `CHANGELOG.md` and these handoff docs if behaviour or infrastructure changed.
7. Commit as Vishal Bhardwaj, no AI attribution, push to `main`, check CI, then report to the owner:
   files changed, tests by suite, issues found, deviations and why, anything not verified.

---

## Appendix: deployment guide (DEPLOYMENT.md)

Forge OS has three parts. The app works offline on its own; each extra part switches on more.

| Part | Where | What it adds |
|---|---|---|
| The app (PWA) | Vercel | Everything personal: plan, logging, analytics, rule-based coach, backups. Health data stays on the device. |
| Supabase | supabase.com | Community accounts, feed, follows, the notification centre. Never holds health data. |
| Coach server (`server/`) | Render | AI coach, push notifications, Strava import. Holds every secret. |

The server starts with none of its optional settings and logs what is on and off. `GET /api/health`
answers the same: `{ ok, model, keyPresent, authRequired, push, strava }`.

---

### 1. Supabase

1. Create a project.
2. In the SQL editor, run these files **in this order**. Each one is additive and safe to run again:

   | Order | File | Adds |
   |---|---|---|
   | 1 | `supabase/schema.sql` | profiles, posts, kudos, comments, follows, blocks, reports, RLS |
   | 2 | `supabase/storage.sql` | the private `post-photos` bucket and its policies |
   | 3 | `supabase/photos.sql` | thumbnail and full-size photo variants |
   | 4 | `supabase/social.sql` | follower counts and lists (accepted follows only) |
   | 5 | `supabase/unblock.sql` | the list of people you blocked, to unblock them |
   | 6 | `supabase/push.sql` | `push_subscriptions` (owner-only) |
   | 7 | `supabase/notifications.sql` | `notifications`, with an insert check that the event really happened |
   | 8 | `supabase/strava.sql` | `strava_connections` (no app access at all; the server only) |

   If you apply them through a tool that stops to confirm destructive statements (the Supabase MCP
   connector does), the `drop policy if exists` and `drop trigger if exists` lines are no-ops on a new
   project and can be left out. Keep them when re-running on a project that already has the schema.
   Afterwards, Advisors → Security should list only "SECURITY DEFINER function executable by signed-in
   users" for the helper functions: that is intended, the policies and the app call them, and each
   answers only about the caller.
3. Authentication → URL configuration: Site URL `https://forge-os-black.vercel.app`; redirect URLs
   `https://forge-os-black.vercel.app/auth/callback` and `https://forge-os-black.vercel.app/auth/reset`.
4. Project settings → API: copy the **Project URL**, the **anon** key (public by design) and the
   **service_role** key (secret: it bypasses row-level security, so it goes on Render only, never in
   Vercel or the app).

Housekeeping: the inbox shows 90 days. Once a quarter, run
`delete from public.notifications where created_at < now() - interval '90 days';`

---

### 2. Coach server on Render

`render.yaml` is a Blueprint: Render → New → **Blueprint** → this repo. It deploys `main`, runs
`npm ci --omit=dev && npm ci --omit=dev --prefix server` (the second installs `web-push`, a server-only
dependency), starts `npm run server` and checks `/api/health`. It never builds the frontend: `vite build`
needs more memory than the free plan gives.

#### Environment variables

| Variable | Needed for | Value |
|---|---|---|
| `ALLOWED_ORIGINS` | all | `https://forge-os-black.vercel.app` (comma-separate several) |
| `ANTHROPIC_API_KEY` | AI coach | your key |
| `COACH_ACCESS_TOKEN` | AI coach | generated by the Blueprint; paste it into Profile → AI coach |
| `COACH_MODEL` | AI coach | default `claude-sonnet-4-5` (retired, see DEPLOYMENT.md). `COACH_EFFORT` is no longer used |
| `SUPABASE_URL` | push, Strava | the Project URL |
| `SUPABASE_ANON_KEY` | push, Strava | the anon key (used to check who is signed in) |
| `SUPABASE_SERVICE_ROLE_KEY` | push, Strava | the service_role key |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | push | see below |
| `VAPID_EMAIL` | push | a contact address for push services, e.g. `mailto:vishal@forge-os.app` |
| `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` | Strava | from your Strava API application |
| `APP_URL` | Strava | `https://forge-os-black.vercel.app`; Strava sends members back to `APP_URL/settings/strava/callback`. Defaults to the first `ALLOWED_ORIGINS` entry |

Variables marked `sync: false` in `render.yaml` are typed into the Render dashboard and never committed.

#### VAPID keys (push notifications)

Generate once, and keep them: changing them invalidates every existing subscription.

```bash
cd server && npm ci && npx web-push generate-vapid-keys
```

Put both keys on Render. The app fetches the public key from `GET /api/push/config`, so Vercel needs
nothing. (`VITE_VAPID_PUBLIC_KEY` on Vercel is optional and only skips that request.)

#### The free plan sleeps

Render's free instances sleep after about 15 minutes without traffic and can take up to a minute to wake.

- **AI coach and Strava sync:** the first request after a sleep is slow. The coach falls back to the
  rule-based answer if it times out.
- **Social pushes** (kudos, comments, follows) are sent while handling the request that caused them,
  so they arrive, just late after a sleep.
- **Scheduled reminder pushes are not reliable on the free plan.** They are held in the server's
  memory: a sleeping instance doesn't fire them, and a restart or redeploy forgets them until each
  member next opens the app. The in-app reminders (shown while the app is open) are unaffected.
  For dependable reminder pushes, move the service to a paid instance that doesn't sleep.

---

### 3. Strava

Optional. Without `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET` the server reports `"strava": false`
and Profile says "Strava import isn't switched on for Forge OS yet" instead of offering to connect.
Everything else works; runs are logged by hand. The same goes for `ANTHROPIC_API_KEY`: without it the
coach gives its rule-based answers on the device.

1. Create an application at <https://www.strava.com/settings/api>.
   - **Authorization Callback Domain:** `forge-os-black.vercel.app` (the domain only, no `https://`).
   - Copy the **Client ID** and **Client Secret** to Render as `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET`.
2. Redeploy. The server log says `Strava import: on (redirect https://forge-os-black.vercel.app/settings/strava/callback)`.

**Single Player Mode.** A new Strava application can connect only one athlete, its owner, until Strava
reviews it. Before inviting the community (200 to 300 members), apply through Strava's developer
program to raise the athlete limit. Until then everyone else sees an error from Strava when connecting.

**Rate limits** apply to the whole application, not per member (see your application's page for the
current numbers). The server spaces out syncs (one every 2 minutes per member, up to 200 activities a
sync) and passes Strava's 429 on as "Strava is busy. Try again in N minutes". Sync is manual for now.
A future auto-sync should run only when the last sync is over 6 hours old, with 0 to 5 minutes of
random delay, so 200 members opening the app at 7 am don't all hit Strava at once.

What crosses the wire: the server asks for `activity:read` only and returns id, name, type, workout type,
distance, times, speeds, average heart rate, start dates and elevation gain. Maps, polylines,
coordinates and splits are dropped on the server. The tokens never leave the server; imported
activities are stored on the member's device only.

---

### 4. The app on Vercel

Framework preset **Vite**, build `npm run build`, output `dist`. Environment (baked in at build time,
so redeploy after changing):

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | the Project URL |
| `VITE_SUPABASE_ANON_KEY` | the anon key |
| `VITE_COACH_URL` | `https://<your-service>.onrender.com` (can also be set in Profile) |
| `VITE_VAPID_PUBLIC_KEY` | optional, see above |

No Strava variable is needed in Vercel: the client id and secret stay on the server.

`vercel.json` rewrites deep links (including `/settings/strava/callback` and `/notifications`) to
`index.html`, never caches `sw.js` and sets `X-Content-Type-Options`, `Referrer-Policy`,
`X-Frame-Options`, `Permissions-Policy` and a Content-Security-Policy (a coach URL other than the
default must be added to `connect-src`).

---

### 5. Check it

1. `https://<your-service>.onrender.com/api/health` shows `"push": true` and `"strava": true`.
2. `https://forge-os-black.vercel.app/sw.js` returns JavaScript, not HTML.
3. On a phone (on iPhone, add Forge OS to the home screen first): sign in to the community, Profile →
   **Enable notifications**. From a second account, give one of your posts kudos: a push arrives and the
   bell shows 1.
4. Profile → **Connect Strava** → approve → **Sync now**: the toast says what was imported, and the runs
   appear under Training → Runs.

### Local checks

```bash
npx tsc --noEmit && npx vitest run && npm run build
bash supabase/tests/run.sh                                  # RLS, needs Postgres server binaries
POSTGREST=/path/to/postgrest bash supabase/tests/api.sh     # needs PostgREST v12
```

CI runs the same on every push to `main` (`.github/workflows/ci.yml`).
