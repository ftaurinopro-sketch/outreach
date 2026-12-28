-- Completed training sessions, synced from the athlete's own connected
-- accounts (Strava to start — it's the only provider with a documented,
-- working read API among the ones this app connects to; Garmin and Hevy's
-- read APIs are unverified, see README). One row per external activity,
-- deduplicated per (user_id, source, external_id) so a re-sync is a no-op
-- for activities already stored.

create table if not exists training_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source text not null check (source in ('strava', 'garmin', 'hevy', 'manual')),
  external_id text not null,
  started_at timestamptz not null,
  duration_seconds integer not null default 0,
  distance_meters numeric,
  activity_type text not null default 'other',
  name text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, source, external_id)
);

alter table training_sessions enable row level security;

drop policy if exists "training_sessions_all_own" on training_sessions;
create policy "training_sessions_all_own" on training_sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists training_sessions_user_started_idx on training_sessions (user_id, started_at desc);
