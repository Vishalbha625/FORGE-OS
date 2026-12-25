# 03. Data model, security and privacy

There are two databases with a hard wall between them:

- **IndexedDB on the athlete's phone** holds everything personal. It never syncs anywhere (R1).
- **Supabase Postgres** holds only community data, and every rule about who may see or change it
  is a row-level security policy or a column grant (R6).

## A. On-device: IndexedDB `forge-os`, version 3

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

## B. Supabase: community data only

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

### The privacy model (enforced by RLS)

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

### The default-grants lesson

Supabase grants every new table and function in `public` to `anon`, `authenticated` and
`service_role` by default. Revoking only from `anon` leaves signed-in users with full table
rights, which RLS policies alone don't always cover (column-level update limits, for one). So
every SQL file **revokes from both `anon` and `authenticated` first, then grants exactly what is
needed.** The test database (`supabase/tests/supabase_shim.sql`) applies Supabase's real default
grants, so the RLS tests catch a missing revoke. RLS test 25 checks this.

### RLS tests (`supabase/tests/rls_test.sql`, 30 numbered scenarios)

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

## C. What crosses the network, and what never does

| Data | Goes to | Never goes to |
|---|---|---|
| Runs, sets, HYROX, meals, water, sleep, steps, body, recovery, notes | nowhere (IndexedDB only) | Supabase, the server, Strava, pushes |
| Progress and body photos | nowhere | anywhere |
| A post the member chooses to share (only the fields shown on it) and its photo | Supabase (`posts`, `post-photos`) | |
| AI coach question | the server and Anthropic's API, with a **summary** (weekly totals, averages, latest check-in, plan position) | individual records, notes, injuries, allergies, photos |
| Push text | written by the server from fixed templates | any health data, any client-supplied text |
| Strava activities | Strava → server (stripped to an allow-list) → phone → IndexedDB | Supabase; maps, polylines, coordinates and splits are dropped on the server |
| Strava tokens | Strava ↔ server ↔ `strava_connections` | the app |
