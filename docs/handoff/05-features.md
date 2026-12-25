# 05. Features: what exists and how it behaves

Status: **Done** = built, tested and live. **Partial** = works with a stated gap.
**Off** = built but switched off in production until a key is added. **Not built** = still to do.

## Personal athlete platform (on-device, works offline)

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

## Community (Supabase, needs sign-in)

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

## Not built

- Device integrations: Apple Health, Health Connect, Google Fit, Garmin, Fitbit (listed in Profile
  as "Not available"; need a native wrapper or partner APIs).
- Units other than km and kg (the profile stores a preference, the app ignores it).
- Route maps from GPS, shareable image cards.
- Scheduled delivery of the weekly report.
- Automatic Strava sync (manual only, by design, to protect Strava's app-wide rate limits).
- A Content-Security-Policy header.
- An in-repo end-to-end browser test suite (see [08](08-testing-and-quality.md#what-was-lost)).

See [09-next-steps.md](09-next-steps.md) for the prioritised backlog.
