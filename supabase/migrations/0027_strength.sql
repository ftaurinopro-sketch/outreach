-- Per-set strength data synced from Hevy (confirmed live: GET /v1/workouts
-- with the read-workout scope returns exercises -> sets with weight_kg,
-- reps, type; GET /v1/exercise_templates returns primary_muscle_group and
-- secondary_muscle_groups per exercise, so no separate muscle-group mapping
-- table is needed — Hevy already supplies it).

create table if not exists hevy_exercise_templates (
  id text primary key,
  title text not null,
  primary_muscle_group text,
  secondary_muscle_groups text[] not null default '{}',
  equipment text,
  updated_at timestamptz not null default now()
);

create table if not exists strength_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workout_id text not null,
  performed_at timestamptz not null,
  exercise_template_id text not null,
  exercise_title text not null,
  set_index integer not null,
  weight_kg numeric,
  reps integer,
  created_at timestamptz not null default now(),
  unique (user_id, workout_id, exercise_template_id, set_index)
);

alter table strength_sets enable row level security;
drop policy if exists "strength_sets_all_own" on strength_sets;
create policy "strength_sets_all_own" on strength_sets for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists strength_sets_user_date_idx on strength_sets (user_id, performed_at desc);

-- hevy_exercise_templates is a shared cache (Hevy's own exercise library,
-- the same for every user), not per-user data — readable and writable by
-- any authenticated user rather than scoped per-owner like every other
-- table here.
alter table hevy_exercise_templates enable row level security;
drop policy if exists "hevy_exercise_templates_all" on hevy_exercise_templates;
create policy "hevy_exercise_templates_all" on hevy_exercise_templates for all using (true) with check (true);
