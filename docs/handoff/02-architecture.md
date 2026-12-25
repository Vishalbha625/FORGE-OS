# 02. Architecture

## The three parts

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

## Tech stack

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

## Folder map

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

## Routes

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

## Key modules and what they do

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

## Request flows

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
