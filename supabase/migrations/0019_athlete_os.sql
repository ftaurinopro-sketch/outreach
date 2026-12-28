-- Athlete OS core schema: connected wearable/app accounts, body-metric time
-- series, and structured training programs. Builds on `profiles`
-- (0007/0014) rather than replacing it. The pre-existing LinkedIn-era
-- tables (agents, campaigns, leads, connections, automation_actions,
-- scrape_jobs, login_attempts, prospects, sequences) are left in place,
-- unused — safe to drop manually later, not touched here.

alter table profiles drop constraint if exists profiles_role_check;
alter table profiles add constraint profiles_role_check check (role in ('user', 'athlete', 'superadmin'));
alter table profiles alter column role set default 'athlete';
update profiles set role = 'athlete' where role = 'user';

alter table profiles add column if not exists display_name text;
alter table profiles add column if not exists invited_by uuid references auth.users (id) on delete set null;

-- connected_accounts: one row per (user, provider) wearable/app link.
create table if not exists connected_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('hevy', 'strava', 'garmin', 'apple_health')),
  status text not null default 'connected' check (status in ('connected', 'error', 'disconnected')),
  -- API key / OAuth tokens, AES-256-GCM encrypted (src/lib/crypto.ts) —
  -- never stored in plaintext, never returned to the browser.
  encrypted_credentials text,
  external_account_id text,
  last_synced_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  unique (user_id, provider)
);

alter table connected_accounts enable row level security;
drop policy if exists "connected_accounts_all_own" on connected_accounts;
create policy "connected_accounts_all_own" on connected_accounts for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- body_metrics: time series behind the home dashboard (recovery, weight,
-- body composition, sleep, steps, ...), one row per reading.
create table if not exists body_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  recorded_at date not null,
  metric_type text not null check (
    metric_type in (
      'weight_kg', 'body_fat_pct', 'resting_hr', 'hrv_ms', 'sleep_hours',
      'recovery_score', 'steps', 'vo2max', 'strain'
    )
  ),
  value numeric not null,
  source text not null default 'manual' check (source in ('manual', 'hevy', 'strava', 'garmin', 'apple_health')),
  created_at timestamptz not null default now()
);

alter table body_metrics enable row level security;
drop policy if exists "body_metrics_all_own" on body_metrics;
create policy "body_metrics_all_own" on body_metrics for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists body_metrics_user_metric_date_idx
  on body_metrics (user_id, metric_type, recorded_at desc);

-- programs: a structured training plan built for one athlete. owner_id is
-- who it's FOR, created_by is who built it — the same person for a solo
-- athlete, different when a coach/superadmin builds it for someone else.
create table if not exists programs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text,
  source text not null default 'manual' check (source in ('manual', 'pdf')),
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table programs enable row level security;
drop policy if exists "programs_select_own_or_created" on programs;
create policy "programs_select_own_or_created" on programs for select
  using (auth.uid() = owner_id or auth.uid() = created_by);
drop policy if exists "programs_write_created" on programs;
create policy "programs_write_created" on programs for all
  using (auth.uid() = created_by) with check (auth.uid() = created_by);

create table if not exists program_days (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references programs (id) on delete cascade,
  week_number int not null default 1,
  day_number int not null default 1,
  label text,
  order_index int not null default 0
);

alter table program_days enable row level security;
drop policy if exists "program_days_via_program" on program_days;
create policy "program_days_via_program" on program_days for all
  using (exists (
    select 1 from programs p where p.id = program_id and (auth.uid() = p.owner_id or auth.uid() = p.created_by)
  ))
  with check (exists (select 1 from programs p where p.id = program_id and auth.uid() = p.created_by));

create table if not exists program_exercises (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references program_days (id) on delete cascade,
  name text not null,
  sets int,
  reps text, -- "8-12", "AMRAP", etc. — not always a fixed number
  rest_seconds int,
  notes text,
  order_index int not null default 0
);

alter table program_exercises enable row level security;
drop policy if exists "program_exercises_via_program" on program_exercises;
create policy "program_exercises_via_program" on program_exercises for all
  using (exists (
    select 1 from program_days d join programs p on p.id = d.program_id
    where d.id = day_id and (auth.uid() = p.owner_id or auth.uid() = p.created_by)
  ))
  with check (exists (
    select 1 from program_days d join programs p on p.id = d.program_id
    where d.id = day_id and auth.uid() = p.created_by
  ));

create table if not exists program_push_log (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references programs (id) on delete cascade,
  provider text not null check (provider in ('hevy', 'garmin')),
  status text not null check (status in ('success', 'error')),
  message text,
  pushed_at timestamptz not null default now()
);

alter table program_push_log enable row level security;
drop policy if exists "program_push_log_via_program" on program_push_log;
create policy "program_push_log_via_program" on program_push_log for select
  using (exists (
    select 1 from programs p where p.id = program_id and (auth.uid() = p.owner_id or auth.uid() = p.created_by)
  ));
