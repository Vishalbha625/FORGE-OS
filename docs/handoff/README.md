# Forge OS: handoff for the next developer or AI agent

Read this file first. It tells you what Forge OS is, why it exists, where it stands today, and which
file to open next. Everything here was checked against the code at commit `4af3560` on `main`
(16 Oct 2026), and against the live services on that day.

> If you are an AI agent picking this project up: read this whole file, then
> [01-purpose-and-rules.md](01-purpose-and-rules.md) before you change anything. The rules there
> are the owner's, they are non-negotiable, and several of them are easy to break by accident.

## In one paragraph

Forge OS is a mobile-first Progressive Web App for hybrid athletes (HYROX, running, strength). It
plans a 15-week training block, makes logging a run, gym session, HYROX circuit, meal, water,
sleep, steps, weight or recovery check-in a one- or two-tap job, analyses progress, and coaches
the athlete from their own logged data only, never invented numbers. All health data lives on the
athlete's phone (IndexedDB) and works offline. On top of that sits a small community (feed, posts
with photos, kudos, comments, follows, blocks, reports, an in-app notification centre, Web Push)
backed by Supabase, an optional AI coach and Strava import run through a small Node server, and a
strict privacy model enforced by Postgres row-level security.

## Who it is for

- **Owner:** Vishal Bhardwaj. The repository, the commits and every credit belong to him (see the
  ownership rule in [01](01-purpose-and-rules.md#ownership-and-commits)).
- **First user:** Vishal himself, 23, vegetarian, training for **HYROX Men Open on 24 January 2027**.
  Training started **12 October 2026**.
- **Then:** a community of about **200 to 300 hybrid athletes** who share sessions with each other.

## Where things are

| What | Where |
|---|---|
| Code | https://github.com/Vishalbha625/FORGE-OS, default branch `main` (the only branch) |
| Live app (PWA) | https://forge-os-black.vercel.app (Vercel project `forge-os`) |
| Server (coach, push, Strava) | https://forge-os-coach.onrender.com (Render service `forge-os-coach`) |
| Database, sign-in, photos | Supabase project "Forge OS", ref `mpppxfwoaduiyptdjsjn` |
| CI | GitHub Actions, `.github/workflows/ci.yml` (jobs `quality` and `database`) |

## Status at handoff (16 Oct 2026)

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

**Waiting on the owner** (details in [07-live-infrastructure.md](07-live-infrastructure.md#open-items)):

1. `SUPABASE_SERVICE_ROLE_KEY` is not on the Render service yet, so push notifications are off.
2. Render's health check path (`/api/health`) is not set.
3. Vercel's production branch was reported switched to `main` but hasn't been checked since.
4. The Supabase sign-in settings (email confirmation, URLs, Google) were reported done but aren't
   visible to the tools used so far.
5. Optional and not set: `ANTHROPIC_API_KEY` (AI coach) and the Strava keys. The app handles both
   being missing.

Things may have moved on since 16 Oct. Check the live state before you rely on this list.

## Read next

| File | What it covers |
|---|---|
| [01-purpose-and-rules.md](01-purpose-and-rules.md) | The owner's goals, the 17 project rules, design rules, ownership and commit rules |
| [02-architecture.md](02-architecture.md) | Tech stack, how the pieces talk, folder map, the important modules |
| [03-data-and-security.md](03-data-and-security.md) | On-device data model, Supabase tables, row-level security, privacy model |
| [04-server-api.md](04-server-api.md) | Every server endpoint, its rules and environment variables |
| [05-features.md](05-features.md) | Every feature, how it behaves, and what is partial or missing |
| [06-history-and-decisions.md](06-history-and-decisions.md) | What was built when, and why the non-obvious choices were made |
| [07-live-infrastructure.md](07-live-infrastructure.md) | Vercel, Render, Supabase as they stand, open items, tool quirks |
| [08-testing-and-quality.md](08-testing-and-quality.md) | Test suites, CI, how to run everything locally, what was lost |
| [09-next-steps.md](09-next-steps.md) | Prioritised backlog, known gaps and risks |

Other documents in the repo:

- [`DEPLOYMENT.md`](../../DEPLOYMENT.md): the step-by-step deployment guide (kept current).
- [`CHANGELOG.md`](../../CHANGELOG.md): release notes for 0.1.0, 1.0.0, 1.1.0 and 1.2.0.
- [`README.md`](../../README.md): the public project README.
- [`docs/PROJECT_BRIEF.md`](../PROJECT_BRIEF.md): the original brief from 10 Oct 2026. It is
  **historical**: many of its "not built" items have since been built. Use it for the original
  requirements and the athlete's details, not for current status.
- [`design/chaiui/SKILL.md`](../../design/chaiui/SKILL.md) and
  [`design/chaiui-review/SKILL.md`](../../design/chaiui-review/SKILL.md): the ChaiUI design system
  and its review checklist.

## Quick start

```bash
npm ci && npm ci --prefix server      # Node 22 or newer
npm run dev                           # app on http://localhost:5173 (proxies /api to :8787)
npm run server                        # server on http://localhost:8787 (second terminal)
npx tsc --noEmit && npx vitest run && npm run build   # what CI's quality job runs
```

The app runs fully without any environment variables: the community, push, AI coach and Strava
switch themselves off and say so. [08-testing-and-quality.md](08-testing-and-quality.md) explains
how to run the database tests and a full local stack.
