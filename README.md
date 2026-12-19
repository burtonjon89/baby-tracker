# Baby Tracker

A phone app (PWA) for logging feeds, nappies, sleep, pumping, health, growth and milestones.
Two people sign in and share one set of data through Supabase. It works offline and catches up when back online.

Live at https://burtonjon89.github.io/baby-tracker/ (GitHub Pages from `main`). On a phone, open it and use
**Share → Add to Home Screen** (iPhone, Safari) or **⋮ → Install app** (Android, Chrome).

## Files
- `index.html`: the whole app (screens, forms, charts).
- `sync.js`: Supabase sign-in and sync, with an on-phone copy and an outbox for offline changes.
- `quiet-alert.js`: the "nothing logged for 4 hours" daytime alert (see Quiet alert below).
- `config.js`: the Supabase project URL and publishable key. While it's `null`, data stays on each device.
- `sw.js`, `manifest.webmanifest`, `icons/`: what makes it installable and work offline.
- `vendor/supabase-2.120.0.js`: the Supabase JS client, bundled so the app needs no CDN.
  Rebuild: `npm i @supabase/supabase-js@<ver> esbuild`, then
  `echo "export { createClient } from '@supabase/supabase-js';" > e.js && npx esbuild e.js --bundle --format=esm --minify --outfile=supabase-<ver>.js`.
  Update the file name in `sync.js` and `sw.js`, and bump `CACHE` in `sw.js` whenever app files change.

## Supabase setup
1. Create a project. Under Authentication → Sign In / Providers, turn off "Allow new users to sign up".
2. Authentication → Users → Add user (tick Auto Confirm) for each person.
3. Run in the SQL Editor:
```sql
create table public.tracker_docs (
  path text primary key,          -- "entries/<id>", "meta/profile", "meta/timers"
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.tracker_docs enable row level security;
grant select, insert, update, delete on public.tracker_docs to authenticated;
create policy "family read"   on public.tracker_docs for select to authenticated using (true);
create policy "family add"    on public.tracker_docs for insert to authenticated with check (true);
create policy "family change" on public.tracker_docs for update to authenticated using (true) with check (true);
create policy "family delete" on public.tracker_docs for delete to authenticated using (true);
alter publication supabase_realtime add table public.tracker_docs;
```
4. Put the project URL and publishable key in `config.js`.

Free Supabase projects pause after about a week with no activity; restore from the dashboard if that happens.
Settings → "Download backup (JSON)" saves everything; "Restore from backup" loads it back.

## Families

More than one family can use the tracker, each seeing only its own data (`supabase/families.sql`).
Every login belongs to one family in `family_members`; `tracker_docs` rows carry `family_id`, which the
database fills in from the signed-in login, and row level security shows each family only its own rows.
The lock-screen and quiet-alert functions only push to phones in the same family. The shopping list tables
stay with the `burton` family.

To add a family: create their login in Supabase (Authentication → Add user), then run the two `insert`
lines at the end of `supabase/families.sql` with their email and a short family name. They open the same
link, sign in, and start with an empty tracker.

## Update notices
`updates.js` shows an "updated, Reload" bar when a newer `version.json` is live, a What's new card once after an update,
and lets each phone turn on "Baby Tracker updated" notifications (⚙️ Settings → Updates). For each release bump
`v` and the notes in `version.json`, `data-v` on the `updates.js` script tag in `index.html`, and `CACHE` in `sw.js`
(keep all three the same number). After merge, the **Announce update** Action waits for Pages and calls the
`app-updates` Supabase function (source in burtonjon89/shopping-list `supabase/functions/app-updates`), which sends each version once.
The notification only says the app was updated; it never carries baby data.

## Sleep timer on the lock screen

Settings → Lock screen turns it on, per phone. While the sleep timer runs, every phone that turned it
on shows "😴 Kai is asleep · since 7:42 pm" with a ☀️ Woke up button; waking replaces it with how long he slept.

- `sleep-note.js` draws the notification (shared by the page and `sw.js`); `sleep-notify.js` subscribes the
  phone and calls the `baby-sleep` function when the timer starts or stops.
- `supabase/functions/baby-sleep` (deployed with verify_jwt off; it checks the caller's sign-in token itself)
  pushes to every phone in the `sleep_subs` table. It reuses the `push_keys` VAPID pair, so the phone's push
  subscription is shared with the update notices. Nothing about the baby is stored there.
- Table: `create table sleep_subs (endpoint text primary key, sub jsonb not null, created_at timestamptz not null default now());`
  with row level security on and no policies.
- A web app can't show a ticking clock or a status-bar chip (Android "Live Updates" are native-only), so
  Android's own "5m / 1h" age label on the notification does the counting.

## Quiet alert ("nothing logged for 4 hours")

`quiet-alert.js` shows a card on Today when nothing has been logged for a while in the daytime
(default 4 hours, 7 am to 7 pm, set per phone in Settings → Quiet alert). Night hours never count,
and a running sleep or feed timer counts as logging. A phone can also turn on a push notification.

Server side (already set up in the family project):

- Edge function `baby-quiet` (`supabase/functions/baby-quiet`, verify_jwt off). `subscribe`/`unsubscribe`
  need a signed-in token; `check` needs none and sends each phone one alert per quiet stretch.
- Table `quiet_subs` (RLS on, no policies) and SQL function `quiet_last_logged()` (service role only):

```sql
create table public.quiet_subs (endpoint text primary key, sub jsonb not null, tz text not null,
  hours numeric not null default 4, day_from int not null default 7, day_to int not null default 19,
  alerted_for bigint, created_at timestamptz not null default now());
alter table public.quiet_subs enable row level security;
-- quiet_last_logged(): max of each entry's t / end / t+dur, capped at now (see the function in the database)
create extension if not exists pg_cron;
select cron.schedule('baby-quiet-check', '*/10 * * * *', $$ select net.http_post(
  url := 'https://<project>.supabase.co/functions/v1/baby-quiet',
  body := '{"action":"check"}'::jsonb, headers := '{"Content-Type":"application/json"}'::jsonb) $$);
```

If the family passphrase (end-to-end encryption) is ever turned on, the server can no longer read entry
times, so the push stops working; the Today card keeps working.
