-- Nutrition: a macro target per user, and a plain log of meals against it.
-- No food database/search in this first version — logging is direct macro
-- entry (calories/protein/carbs/fat per meal), not "look up a food item".
-- That's a real, honest v1: wiring a food database is a separate, bigger
-- piece of work, not something to fake with made-up per-gram values.

create table if not exists nutrition_targets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  calories integer not null,
  protein_g integer not null,
  carbs_g integer not null,
  fat_g integer not null,
  updated_at timestamptz not null default now()
);

alter table nutrition_targets enable row level security;
drop policy if exists "nutrition_targets_all_own" on nutrition_targets;
create policy "nutrition_targets_all_own" on nutrition_targets for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists nutrition_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  logged_at date not null default current_date,
  label text not null default '',
  calories numeric not null default 0,
  protein_g numeric not null default 0,
  carbs_g numeric not null default 0,
  fat_g numeric not null default 0,
  created_at timestamptz not null default now()
);

alter table nutrition_logs enable row level security;
drop policy if exists "nutrition_logs_all_own" on nutrition_logs;
create policy "nutrition_logs_all_own" on nutrition_logs for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists nutrition_logs_user_date_idx on nutrition_logs (user_id, logged_at desc);
