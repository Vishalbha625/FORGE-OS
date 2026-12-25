# 08. Testing and quality

## What runs today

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

## How the tests are organised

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

## What was lost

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
task left. See [09](09-next-steps.md).

### How the full local stack was built (to recreate the end-to-end tests)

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

## Quality bars to keep

- No axe violations on any screen, dark and light.
- No sideways scroll at 390 px.
- No page errors in the console during a journey.
- Main bundle under 150 KB; every page lazy-loaded.
- ChaiUI review checks clean (`design/chaiui-review/SKILL.md`): no em dashes in `src`, one solid
  button per screen, no shadows, no orange fills.
