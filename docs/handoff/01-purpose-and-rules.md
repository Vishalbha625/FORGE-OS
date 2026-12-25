# 01. Purpose, goals and the rules you must keep

## Why Forge OS exists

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

### The athlete's details (from the original brief)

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

## The 17 project rules (R1 to R17)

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

### Data-honesty rules from the original brief (still apply)

- Never fabricate workouts, meals, sleep, steps, measurements, PBs or body fat.
- Missing is not zero.
- Sort history by the real **event date**, not creation time.
- Every edit and delete goes through a confirmation and the **audit log**.
- Show dates and times in the athlete's timezone (default `Asia/Kolkata`).
- Label the **source** of every record (`manual`, `imported`, `device`, `seed`, `coach`, `strava`).
- Weight changes are never labelled as fat or muscle. No diagnosis, no "train through pain".
- The coach recommends; it never edits the plan silently.

## Design rules: ChaiUI (R16 in full)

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

## Ownership and commits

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
  `claude-sonnet-4-6`, the `@anthropic-ai/sdk` package, the `ANTHROPIC_API_KEY` variable and the
  words "Anthropic's API" where the app tells the user where AI questions go.
- **Work on `main` and push to `main`.** It is the only branch. Don't open pull requests unless
  the owner asks.
- Write commit messages like the existing ones: a short imperative title, then a plain bullet
  list of what changed and why.
- Don't put secrets in the repo, the docs or commit messages. The anon key and VAPID public key
  are public by design, but even those are configured in the hosts, not committed.

## How the owner likes to work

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
