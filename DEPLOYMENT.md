# Finish the existing Cloudflare deployment

The application is a static Next.js export with Cloudflare Pages Functions and a Supabase backend. Apply only migrations that are missing from the target database, and verify the deployed branch and production URL before making changes.

1. Review and merge this branch into `main`. The included GitHub workflow checks lint, types, AI endpoint behavior, and the static build with Node 24.
2. Apply unapplied Supabase migrations in timestamp order. For an existing database, check the migration history first; do not re-run the initial schema over existing tables. The cyber/AI migration creates three owner-protected tables; the final migration adds private planning constraints to profiles.
3. In the existing Cloudflare Pages project `life-os`, connect `beakal7/life-os`, production branch `main`, root `web`, build `npm run build`, output `out`, Node version `24`.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to the existing project's public URL and publishable key. These must be available at both build time and Pages Function runtime.
5. Add `GEMINI_API_KEY` as an encrypted Cloudflare secret, never as a `NEXT_PUBLIC_` variable. `GEMINI_MODEL` is optional. Free API access and quotas depend on Google's current account/region rules. ChatGPT Plus and Claude subscriptions work through the handoff buttons without an API key.
6. Deploy with the Pages Functions directory included (`web/functions`). A drag-and-drop upload of `out` alone does not deploy the AI endpoint. For a CLI deployment, run `npx wrangler@4 pages deploy out --project-name life-os` **from `web`**, after building and signing in to Cloudflare.
7. In Supabase Auth, use `https://life-os-3dp.pages.dev` as Site URL and allow its redirect URL. Sign in with your existing account. Keep public signups disabled if this is a personal dashboard.

## Verify after deployment

- Sign in, create a task, reload, and verify it remains. Sign out and verify the dashboard hides.
- Open Cyber, update a skill and record a lab, then reload.
- Open AI Coach, save your work shifts/commute/sleep constraints, reload, then plan the day. Verify the schedule respects your commitments before using it.
- Test task breakdown and adding subtasks to the inbox.
- Open ChatGPT and Claude. The full prompt is copied; paste it if the app does not prefill. Avoid sharing confidential employer information.
- Without a Gemini key, the coach should show a configuration message and the handoff buttons should remain usable.
- The local automated AI endpoint tests mock Supabase and Gemini. They do not prove production credentials, database policies, or provider billing configuration.

## Local validation

Use Node 24, `cd web`, `npm ci`, `npm run lint`, `npm run type-check`, `npm test`, `npm run build`.
`npm run dev` serves the dashboard but not the Pages Function. For the full local stack, build and run `npx wrangler@4 pages dev out` from `web`, with secrets in a gitignored `.dev.vars` file.

## Motivational home and Google Calendar

The `motivational_home` migration adds the `home_settings` JSON field to profiles, using the existing owner-only policies. It stores the weekly workout plan, gym target, and six-day church study progress/reflections. Workout completions use the existing workouts table. Recovery sessions are labeled separately and do not count toward gym goals. The gym streak counts consecutive weeks meeting the selected target, including the current week once its goal is met. Religious course details are private profile data, not source defaults.

For Google Calendar:

1. Enable the Google Calendar API in a Google Cloud project.
2. Configure an OAuth consent screen and add your Google account as a test user if the app is in testing.
3. Create an OAuth client of type Web application. Add `https://life-os-3dp.pages.dev` (and the exact custom/preview origins you use) to Authorized JavaScript origins. Add `http://localhost:3000` for local testing.
4. On the LifeOS home page, expand **How to connect Google Calendar**, paste the public OAuth Client ID, and save. It is stored in your private profile; no deployment is needed. `NEXT_PUBLIC_GOOGLE_CLIENT_ID` remains an optional build-time fallback. Never paste a client secret. No client secret is needed for this browser popup flow.
5. In the home calendar, click Connect Google Calendar and approve read-only event access. Events from your primary Google calendar appear as blue dots and in the selected date's agenda.

The Google access token stays in memory, is never saved to Supabase/localStorage, and is cleared when the home widget unmounts or the user disconnects. Reconnect after reloading or after token expiry. Refresh explicitly after changing events in Google. Paginated, recurring, all-day, and multiday events are supported. Secondary calendars and background server synchronization are not included. The chat's Google Calendar connection cannot be reused as the website's OAuth credentials.

The application does not create or edit Google events. Without Google configuration, gym/habit calendar tracking remains available and the page explains the missing setup.


## Daily checklist

Apply the `daily_checkins` migration before deploying the simplified home. This table has one owner-protected row per user and local date for prayer, push-ups, manual steps, and completed calendar event IDs. Steps have no default goal; blank means not logged. Gym/recovery completion continues to use the existing workout log, and planned recovery does not inflate gym streaks. Checklist writes are serialized so quick edits cannot arrive out of order; failed saves offer a retry.


## Knowledge, small wins and achievements

Apply the `knowledge_and_small_wins` migration before deploying. It adds dated study/review, learning notes, a specific daily small action, and that action’s completion flag to the existing owner-protected check-ins. Course progress remains in the private profile. Achievements are derived from actual logs rather than stored points: partial days, three-day rhythm, seven cumulative active days, accumulated reps, dated study, course completion, and returning after a gap. Future-dated logs are excluded. Earlier progress survives missed days; correcting logs also corrects the derived badges. The activity strip covers the last 14 days and does not imply measured percentage improvement.

## Private daily financial briefing

Apply the private_finance_briefings migration before deployment. The Finance tab reads an authenticated user's daily summary from the owner-only finance_briefings table; anonymous access and client writes are denied. A separately authorized daily job writes only normalized summary metrics, with dates, data-coverage notes and goals, not raw bank data, credentials, transaction identifiers or personal conversation logs. Never seed actual financial information in this repository. Missing fields must be represented as null, not zero. The amortization calculator is a hypothetical fixed-payment comparison, not an instruction to transfer money. The existing manual finance tools remain in a collapsible section.

## Money + Calendar redesign

The home route has just two views. Apply the `simple_money_calendar` migration before deploying. Existing data and the finance briefings table are preserved. The savings plan stores a manually confirmed earmarked amount, not an assumed brokerage or bank balance. The read-only finance sync may include optional `loanPayments` entries (date, amount, posted/pending; no raw identifiers). The calendar tracks January 1 to December 31, 2027; only completed 30-Psalm days and months with attended Mahlet count, never future completions or planned attendance. Sign in and verify the two views, goal editing and reload persistence, calendar entries, and sign-out. The owner-only policies protect both new tables.
