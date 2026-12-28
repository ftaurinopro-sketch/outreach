-- Race goals: name/date/discipline + goal time vs best time so far, for
-- the Home countdown card. Same owner/created_by split as `programs`, so a
-- superadmin can set a race goal for an athlete they're coaching.

create table if not exists races (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  name text not null,
  discipline text not null default 'running',
  race_date date not null,
  goal_time_seconds integer,
  best_time_seconds integer,
  notes text not null default '',
  created_at timestamptz not null default now()
);

alter table races enable row level security;

drop policy if exists "races_select_own_or_created" on races;
create policy "races_select_own_or_created" on races for select
  using (auth.uid() = owner_id or auth.uid() = created_by);

drop policy if exists "races_write_created" on races;
create policy "races_write_created" on races for all
  using (auth.uid() = created_by)
  with check (auth.uid() = created_by);

create index if not exists races_owner_date_idx on races (owner_id, race_date);
