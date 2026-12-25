# 09. Next steps, gaps and risks

The race is on **24 January 2027**. Anything that helps the owner train and log reliably until then
comes before new community features. Confirm priorities with him before large work; he likes a
spec, then one commit per checkpoint, then a report.

## Now: get production fully working (mostly the owner's clicks)

1. **Restore the paused Supabase project** and decide how to keep it awake (paid plan, or regular
   traffic). Until then the community is down. ([07](07-live-infrastructure.md#open-items))
2. Add `SUPABASE_SERVICE_ROLE_KEY` on Render to switch push on; set the health check path.
3. Confirm Vercel builds `main` as production; re-authorise the Vercel connector.
4. Run the live checklist end to end on a phone, with two accounts.
5. Optional: `ANTHROPIC_API_KEY` (with a spend limit) for the AI coach.

## Next: protect what exists

1. **Rebuild the end-to-end browser suite in the repo** (Playwright) and run it in CI, using the
   recipe in [08](08-testing-and-quality.md#how-the-full-local-stack-was-built-to-recreate-the-end-to-end-tests).
   Needs the owner's OK for a new dev dependency (R17).
2. **Reminder pushes on the free plan are unreliable** (in-memory schedule, sleeping instance).
   Options: a paid Render instance; or persist the schedule in a Supabase table and have a Render
   cron job send due pushes (no Edge Functions, R8). Needs an RLS-tested table (R13).
3. **Content-Security-Policy**: decide whether the coach URL can be fixed, then add a CSP to
   `vercel.json` and the server.
4. **Notification housekeeping**: a scheduled job for
   `delete from public.notifications where created_at < now() - interval '90 days'`.
5. Remove the unused `VITE_COACH_API_URL` variable on Vercel.

## Then: close the single-user gaps (from the original brief, still open)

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

## Later: bigger features (each needs the owner's decision)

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

## Known risks

- **IndexedDB can be cleared** by the browser or the user; export backups regularly. Persistent
  storage is requested but not guaranteed.
- **iPhone push** works only for the installed (home screen) app.
- **Supabase free plan** pauses after a week idle; **Render free plan** sleeps after 15 minutes.
- **Strava terms** limit how Strava data may be shown and shared; imported activities stay on the
  athlete's own device, which fits.
- **AI cost and privacy**: each AI question sends a weekly summary to Anthropic's API. It is
  opt-in per device, capped at 10 an hour.
- **HYROX standards** change by event and season; station loads are defaults to confirm.

## Checklist for any change

1. Re-read the rules in [01](01-purpose-and-rules.md). Check R1, R2, R4, R6, R10 especially.
2. Pure logic in `src/lib` with tests; UI in `src/features/<area>`; ChaiUI copy and buttons.
3. New SQL: additive, revoke then grant, an RLS test that fails on the old SQL, mirror it in
   `fakeBackend.ts`, apply to Supabase in order, and update `DEPLOYMENT.md`.
4. New server feature: a `createX(deps)` factory, off unless configured, tested through
   `serverHarness.ts`, documented in `04-server-api.md` and `DEPLOYMENT.md`.
5. `npx tsc --noEmit && npx vitest run && npm run build`, plus `bash supabase/tests/run.sh` for SQL.
6. Update `CHANGELOG.md` and these handoff docs if behaviour or infrastructure changed.
7. Commit as Vishal Bhardwaj, no AI attribution, push to `main`, check CI, then report to the owner:
   files changed, tests by suite, issues found, deviations and why, anything not verified.
