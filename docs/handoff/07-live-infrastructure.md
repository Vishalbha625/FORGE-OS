# 07. Live infrastructure

All three services are on the owner's own accounts. He has asked for deployment work to be done
through the Vercel, Render and Supabase connectors where they allow it. **Never put secrets in the
repo or in docs**; they live only in the hosts' settings.

State below was last checked on **25 Dec 2026** unless marked otherwise.

## GitHub

- Repo `Vishalbha625/FORGE-OS`, public, default branch **`main`** (the only branch).
- CI: `.github/workflows/ci.yml` on every push and pull request to `main`. Green on every commit up
  to `4af3560`.

## Vercel (the app)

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
`X-Frame-Options` and `Permissions-Policy`. There is no Content-Security-Policy (see
[06](06-history-and-decisions.md#decisions-worth-knowing-and-why)).

## Render (the server)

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

## Supabase (community database, auth, photos)

| Item | Value |
|---|---|
| Project | "Forge OS", ref **`mpppxfwoaduiyptdjsjn`**, region `ap-northeast-2` (Seoul), Postgres 17 |
| API URL | `https://mpppxfwoaduiyptdjsjn.supabase.co` |
| Status | Found **`INACTIVE` (paused)** on 25 Dec 2026 and **restored the same day** (`ACTIVE_HEALTHY`; schema, policies and bucket intact). Free projects pause after a week without traffic; while paused, sign-in, the feed, notifications and photos don't work, though the personal app still does. Restore from the dashboard or the connector's `restore_project`. |
| Schema | all 8 SQL files applied on 16 Oct as migrations `01a_schema_types` … `08_strava`, plus `09_touch_search_path`. The repo's `schema.sql` matches what is live. |
| Data | 25 Dec: 2 accounts in `auth.users`, 1 community profile, no posts. (Empty on 16 Oct; the rolled-back smoke test left nothing behind.) |
| Security advisor | only the expected "security definer function callable by signed-in users" notes for the 7 helper functions |
| Auth settings | the owner reports he turned on email confirmation, set the Site URL and redirect URLs, and added Google sign-in (16 Oct). Not visible to the connector, so not verified. Expected values are in [`DEPLOYMENT.md`](../../DEPLOYMENT.md) section 1. |
| Photo bucket | `post-photos`, private, 256 KB limit, WebP and JPEG only |

## Open items

| # | Item | Who | How |
|---|---|---|---|
| 1 | **Keep Supabase awake** (restored 25 Dec after pausing) | owner | Decide on a paid plan or regular traffic; otherwise it pauses after a week idle and must be restored again. |
| 2 | Add `SUPABASE_SERVICE_ROLE_KEY` to Render (turns push on) | owner | Supabase → Project settings → API → service_role; Render → forge-os-coach → Environment. Must be the `forge-os-coach` service, exact name. |
| 3 | Set Render health check path to `/api/health` | owner | Render → forge-os-coach → Settings → Health Checks |
| 4 | Confirm Vercel's production branch is `main` | owner or agent | Push any commit to `main` and check the deployment's target is production |
| 5 | Re-authorise the Vercel connector for team `pb574563-5864` | owner | The connector now returns 403 for project and deployment reads; its error asks for `authorize_team_access` |
| 6 | Run the live checklist | owner | Sign up, confirm email, onboard, post with photo, kudos and comment from a second account, search, coach, install the PWA, offline mode (see [`DEPLOYMENT.md`](../../DEPLOYMENT.md) section 5) |
| 7 | Optional: `ANTHROPIC_API_KEY` | owner | console.anthropic.com → API keys; set a spend limit |
| 8 | Optional: Strava | owner | needs a paid Strava plan, a Strava API app with callback domain `forge-os-black.vercel.app`, and Strava's review to go beyond one athlete |

## Tool quirks seen so far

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
