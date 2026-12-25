# 06. History and decisions

Everything below is on `main`, authored as Vishal Bhardwaj. `git log` has the full messages; they
are detailed and worth reading for any area you touch.

## Timeline

### 0.1.0: the personal app (10 Oct 2026)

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

### 1.0.0: the community, in 8 phases (15 to 16 Oct 2026)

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

### 1.1.0: push, notification centre, Strava (16 Oct 2026)

| Commit | What |
|---|---|
| `0ef465b` | **Push notifications.** Server split into modules; Supabase token check; `/api/push/*`; `web-push` as a server-only dependency; service worker handlers; Profile settings with 8 categories; soft ask; reminder pushes; social pushes. `push.sql`, RLS test 21. |
| `d00b9e5` | **Notification centre.** `notifications.sql` with `notification_allowed()`; notificationService; bell with unread count; `/notifications` page; RLS tests 22 and 23. |
| `347ae69` | **Strava import.** `server/strava.mjs`, `strava.sql` (RLS test 24), stravaService, StravaConnect, StravaCallback. |
| `5eab16f` | DEPLOYMENT.md, CHANGELOG.md, README; version 1.1.0. |
| `ddb04f6`, `0373f63` | **Database hardening** found while deploying to the real Supabase: revoke Supabase's default grants (signed-in users had a table-wide update right on `follows`, and anyone could probe blocks through `is_blocked_between`); the test shim now mirrors Supabase's defaults; RLS test 25; `touch_updated_at` search path pinned. Deployment notes. |
| `4af3560` | Strava panel asks `/api/health` and says Strava isn't switched on instead of offering a button that can only fail. |

### 1.2.0: Athletic OS and security hardening (25 Dec 2026)

The new design, a hardened server and database rules, a Content-Security-Policy, an accessibility pass
over every screen, and tests for all of it. The full list is in CHANGELOG.md. Existing Supabase projects
need `supabase/forge-os-supabase-security-migration.sql`.

### Deployment work (16 Oct 2026)

- Applied all 8 SQL files to the real Supabase project as migrations, then ran a rolled-back
  smoke test there (two temporary members, every rule checked, nothing left behind).
- Created the Render service `forge-os-coach` and set its environment.
- Found that Vercel's production branch was still the old pre-rewrite branch, so every `main`
  push had only produced previews and the live site was showing 10 Oct code. Set the app's
  environment variables on Vercel and deployed `main` to production by hand. The owner then
  switched the production branch to `main`, made `main` the GitHub default and deleted the old
  branch.

## Decisions worth knowing (and why)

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
  [03](03-data-and-security.md#the-default-grants-lesson)).
- The Content-Security-Policy (1.2) fixes which servers the app may contact: Supabase and
  `https://forge-os-coach.onrender.com`. Another coach URL typed into Profile works only after it is
  added to `connect-src` in `vercel.json`.

**Smaller choices**
- The notification centre and Strava callback reuse the community AuthGuard.
- The version shown in Profile → About comes from `package.json` (`__APP_VERSION__`); two tests
  check its text, so update them if you bump the version.

## Things that went wrong and how they were fixed (so you don't repeat them)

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
