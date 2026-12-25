# 04. Server API (`server/`)

One Node 22 process, no framework. `server/coach-server.mjs` reads the environment and wires the
features; `server/app.mjs` does routing, CORS and security headers, and serves `dist/` for
everything that isn't `/api` (SPA fallback, `/assets/*` cached for a year, path traversal
blocked). Request bodies are capped at 200 KB.

Every feature is optional. With no environment variables the server still starts, serves the app
and answers `/api/health`; unconfigured routes return `503` with a plain explanation. The startup
log prints one line per feature, for example
`Push notifications: off (needs SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY)`.

Production: https://forge-os-coach.onrender.com (Render, free plan, Singapore, deploys `main`).

## Authentication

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

## Endpoints

### `GET /api/health`
`200 {"ok": true, "model": "claude-sonnet-4-5", "keyPresent": false, "authRequired": true, "push": false, "strava": false}`.
Public. The app uses `push` and `strava` to decide what to offer.

### `POST /api/coach`
Body: `{ "question" (or "message"): string ≤ 2,000 chars, "context": object ≤ 120,000 chars serialised, "history"?: [{ "role": "user" | "assistant", "text": string }] (≤ 10) }`.
Response: `200 {"answer", "model", "tokensUsed"}`; a model refusal gives `200 {"answer", "refused": true, "tokensUsed"}`.
Errors: `400` (bad input), `401` (token), `413` (too large), `429` (API rate limit), `502` (API
rejected or unreachable), `503` (no Anthropic credentials). The system prompt in `coach.mjs`
forbids inventing data and requires saying when data is missing. The app sends only the summary
built by `src/lib/coachContext.ts` (R1). Server-side refusal fallback is enabled.

### `GET /api/push/config`
Public. `{ "enabled": bool, "publicKey": "<VAPID public key>" }`. Lets the app work without a
build-time `VITE_VAPID_PUBLIC_KEY`.

### `POST /api/push/subscribe`
`{ endpoint (https only), p256dh, authKey, deviceTag?: "default" | "phone" | "desktop", muted?: Category[] }` → `201 {"subscribed": true}`.
Upserts on (user, endpoint) **with the caller's own token** (RLS applies). `muted` holds the push
categories this device switched off; the server honours them because the sender's device can't
know them.

### `POST /api/push/unsubscribe`
`{ endpoint }` → `200 {"unsubscribed": bool}`.

### `POST /api/push/send`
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

### `POST /api/push/schedule`
`{ type: "reminder_workout" | "reminder_missing" | "reminder_meal_breakfast" | "reminder_meal_lunch" | "reminder_meal_dinner" | "reminder_water" | "reminder_bedtime" | "reminder_weigh" | "reminder_review" | "reminder_race", fireAt: ISO | null }`
→ `201 {"scheduled": true, "id"}` (or `{"scheduled": false}` when cancelled with `null`).
One pending push per (member, type), up to 8 days ahead, kept **in memory** and fired by a 60 s
tick. Fixed texts in `REMINDER_PUSHES` in `push.mjs`. Categories: `social`, `workout`, `meals`,
`water`, `sleep`, `weigh_in`, `weekly_review`, `race`.
Caveat: a restart forgets the schedule, and a sleeping free Render instance doesn't tick. The app
re-sends its schedule when it next opens; in-app reminders are unaffected.

### `GET /api/strava/auth-url`
→ `{ "url" }`: Strava's consent screen for scope `activity:read`, with a state signed by HMAC
(client secret), tied to the member and valid for 10 minutes. Redirect URI:
`{APP_URL}/settings/strava/callback`.

### `POST /api/strava/exchange`
`{ code, state, scope? }` → `{ "connected": true, "athleteName" }`. Refuses a forged, expired or
other member's state, or a scope without `activity:read` (`400`). Swaps the code with the client
secret and upserts the tokens into `strava_connections` with the service role. Tokens are never
returned.

### `GET /api/strava/activities?after=ISO`
→ `{ "activities": [...], "count" }`. Defaults to the last sync, else 30 days. Refreshes an
expiring token; if Strava refuses the refresh, deletes the connection and returns
`401 {"reconnect": true}`. Up to 4 pages of 50. Each activity is stripped to `id, name, type,
sport_type, workout_type, distance, moving_time, elapsed_time, average_speed, max_speed,
average_heartrate, start_date, start_date_local, total_elevation_gain`: no map, polyline,
coordinates or splits. One sync per member every 2 minutes (`429` with `retryAfter`). Strava's
own `429` is passed on with the minutes until its window resets. Updates `last_sync_at`.

### `POST /api/strava/disconnect`
→ `{ "disconnected": true }`. Revokes at Strava (`/oauth/deauthorize`) and deletes the row.
Activities already imported stay on the phone.

## Environment variables (server)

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

## Adding a server feature

Follow the pattern of `push.mjs` and `strava.mjs`: export a `createX(deps)` factory that takes its
clients (`admin`, `asUser`, `fetchImpl`, `now`, `log`) as arguments and returns route handlers
`(caller, body, url) => ({ status, body })`. Register it in `app.mjs` and wire it in
`coach-server.mjs` only when its environment is set. Test it through `src/__tests__/serverHarness.ts`,
which runs the real routing on a random port with the fake Supabase from
`src/__tests__/integration/fakeBackend.ts`.
