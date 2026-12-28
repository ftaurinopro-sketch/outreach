-- Access log: one row per successful Google sign-in (written from
-- /auth/callback, the single login entry point now that auth is
-- Google-only). Read only by the service-role client, from the super-admin
-- "Log accessi" page — regular users can insert their own row (so the
-- callback's user-scoped client can write it) but never read any row,
-- their own included; this is an admin-only audit trail, not a user-facing
-- feature.

create table if not exists access_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  occurred_at timestamptz not null default now(),
  user_agent text,
  ip text
);

alter table access_log enable row level security;

drop policy if exists "access_log_insert_own" on access_log;
create policy "access_log_insert_own" on access_log for insert
  with check (auth.uid() = user_id);

create index if not exists access_log_user_occurred_idx on access_log (user_id, occurred_at desc);
create index if not exists access_log_occurred_idx on access_log (occurred_at desc);
