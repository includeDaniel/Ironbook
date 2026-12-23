-- Cloud backup schema for Ironbook.
--
-- Each table mirrors the SQLite table of the same name (see src/db/schema and
-- src/features/sync/domain/tables.ts) with the values exactly as SQLite stores
-- them: timestamps in milliseconds, booleans as 0/1, lists as JSON text. That
-- keeps the sync a plain copy in both directions.
--
-- Extra columns:
--   user_id            owner of the row, filled from the login.
--   server_updated_at  when the server accepted the row; devices pull by it.
--
-- Run it once in the Supabase SQL Editor (or with `supabase db push`).

-- Keeps the newest version of a row and stamps it for the next pull.
create or replace function public.ironbook_accept_row()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.updated_at < old.updated_at then
      return null; -- an older edit arrived late: keep what we have
    end if;
    new.user_id := old.user_id;
  end if;
  new.server_updated_at := now();
  return new;
end;
$$;

create table public.exercise (
  id text primary key,
  source_id text,
  name text not null,
  primary_muscle text not null,
  secondary_muscles text not null,
  equipment text,
  measurement_type text not null,
  instructions text not null,
  images text not null,
  video_url text,
  is_custom bigint not null,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  server_updated_at timestamptz not null default now()
);

create index exercise_pull_idx on public.exercise (user_id, server_updated_at, id);

alter table public.exercise enable row level security;

create policy "Owners read their exercise rows" on public.exercise
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners add their exercise rows" on public.exercise
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owners change their exercise rows" on public.exercise
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger exercise_accept_row
  before insert or update on public.exercise
  for each row execute function public.ironbook_accept_row();

grant select, insert, update on public.exercise to authenticated;

create table public.routine (
  id text primary key,
  name text not null,
  position bigint not null,
  color text,
  is_archived bigint not null,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  server_updated_at timestamptz not null default now()
);

create index routine_pull_idx on public.routine (user_id, server_updated_at, id);

alter table public.routine enable row level security;

create policy "Owners read their routine rows" on public.routine
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners add their routine rows" on public.routine
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owners change their routine rows" on public.routine
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger routine_accept_row
  before insert or update on public.routine
  for each row execute function public.ironbook_accept_row();

grant select, insert, update on public.routine to authenticated;

create table public.routine_exercise (
  id text primary key,
  routine_id text not null,
  exercise_id text not null,
  position bigint not null,
  warmup_sets bigint not null,
  prep_sets bigint not null,
  target_sets bigint not null,
  reps_min bigint,
  reps_max bigint,
  rest_seconds bigint,
  note text,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  server_updated_at timestamptz not null default now()
);

create index routine_exercise_pull_idx on public.routine_exercise (user_id, server_updated_at, id);

alter table public.routine_exercise enable row level security;

create policy "Owners read their routine_exercise rows" on public.routine_exercise
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners add their routine_exercise rows" on public.routine_exercise
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owners change their routine_exercise rows" on public.routine_exercise
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger routine_exercise_accept_row
  before insert or update on public.routine_exercise
  for each row execute function public.ironbook_accept_row();

grant select, insert, update on public.routine_exercise to authenticated;

create table public.activity (
  id text primary key,
  type text not null,
  started_at bigint not null,
  ended_at bigint,
  note text,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  server_updated_at timestamptz not null default now()
);

create index activity_pull_idx on public.activity (user_id, server_updated_at, id);

alter table public.activity enable row level security;

create policy "Owners read their activity rows" on public.activity
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners add their activity rows" on public.activity
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owners change their activity rows" on public.activity
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger activity_accept_row
  before insert or update on public.activity
  for each row execute function public.ironbook_accept_row();

grant select, insert, update on public.activity to authenticated;

create table public.strength_session (
  id text primary key,
  activity_id text not null,
  routine_id text,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  server_updated_at timestamptz not null default now()
);

create index strength_session_pull_idx on public.strength_session (user_id, server_updated_at, id);

alter table public.strength_session enable row level security;

create policy "Owners read their strength_session rows" on public.strength_session
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners add their strength_session rows" on public.strength_session
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owners change their strength_session rows" on public.strength_session
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger strength_session_accept_row
  before insert or update on public.strength_session
  for each row execute function public.ironbook_accept_row();

grant select, insert, update on public.strength_session to authenticated;

create table public.session_exercise (
  id text primary key,
  session_id text not null,
  exercise_id text not null,
  position bigint not null,
  target_reps_min bigint,
  target_reps_max bigint,
  rest_seconds bigint,
  note text,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  server_updated_at timestamptz not null default now()
);

create index session_exercise_pull_idx on public.session_exercise (user_id, server_updated_at, id);

alter table public.session_exercise enable row level security;

create policy "Owners read their session_exercise rows" on public.session_exercise
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners add their session_exercise rows" on public.session_exercise
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owners change their session_exercise rows" on public.session_exercise
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger session_exercise_accept_row
  before insert or update on public.session_exercise
  for each row execute function public.ironbook_accept_row();

grant select, insert, update on public.session_exercise to authenticated;

create table public.exercise_set (
  id text primary key,
  session_exercise_id text not null,
  set_number bigint not null,
  weight_kg double precision,
  reps bigint,
  duration_seconds bigint,
  rpe double precision,
  type text not null,
  is_completed bigint not null,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  server_updated_at timestamptz not null default now()
);

create index exercise_set_pull_idx on public.exercise_set (user_id, server_updated_at, id);

alter table public.exercise_set enable row level security;

create policy "Owners read their exercise_set rows" on public.exercise_set
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners add their exercise_set rows" on public.exercise_set
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owners change their exercise_set rows" on public.exercise_set
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger exercise_set_accept_row
  before insert or update on public.exercise_set
  for each row execute function public.ironbook_accept_row();

grant select, insert, update on public.exercise_set to authenticated;

create table public.personal_record (
  id text primary key,
  exercise_id text not null,
  type text not null,
  value double precision not null,
  set_id text,
  achieved_at bigint not null,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  server_updated_at timestamptz not null default now()
);

create index personal_record_pull_idx on public.personal_record (user_id, server_updated_at, id);

alter table public.personal_record enable row level security;

create policy "Owners read their personal_record rows" on public.personal_record
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners add their personal_record rows" on public.personal_record
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owners change their personal_record rows" on public.personal_record
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger personal_record_accept_row
  before insert or update on public.personal_record
  for each row execute function public.ironbook_accept_row();

grant select, insert, update on public.personal_record to authenticated;
