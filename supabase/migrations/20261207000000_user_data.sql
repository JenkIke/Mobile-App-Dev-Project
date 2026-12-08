-- Shared: updates updated_at on each row so it shows when the last change was.
-- set automatically: whatever the app sends is overwritten.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
BEGIN
  new.updated_at = now();
  return new;
end;
$$;

--profile: one row per account for services/profile.tsx

alter table public.profiles alter column preferred_units set DEFAULT 'yards';
alter table public.profiles alter column created_at set DEFAULT now();
alter table public.profiles alter column updated_at set DEFAULT now();

-- this is the same limit as in utils/profileValidation.ts
alter table public.profiles drop constraint if exists profiles_display_name_check;
alter table public.profiles add constraint profiles_display_name_check check (char_length(btrim(display_name)) between 1 and 80);

alter table public.profiles drop constraint if exists profiles_handicap_check;
alter table public.profiles add CONSTRAINT profiles_handicap_check check(handicap is null or handicap between -54 and 54);

alter table public.profiles drop constraint if exists profiles_preferred_units_check;
alter table public.profiles add constraint profiles_preferred_units_check check (preferred_units in ('yards', 'metres'));

drop trigger if exists profiles_set_update_at on public.profiles;
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before
  update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

drop policy if exists "Users read their own profile" on public.profiles;
create policy "Users read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users create their own profile" on public.profiles;
create policy "Users create their own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

grant select, insert, update on public.profiles to authenticated;

-- this will create the profile when user signs up. The app send the name as full_name
-- services/session.tsx fall back to the start of the email address.

-- same as nameFromEmail in services/session.tsx:
-- "john.smith@x.com" -> "John"
create or replace function public.name_from_email(email text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(upper(left(first_part, 1)) || substr(first_part, 2), '')
  from (
    select (regexp_split_to_array(split_part(email, '@', 1), '[._-]'))[1] as first_part
  ) s;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
BEGIN
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      public.name_from_email(new.email),
      'Golfer'
    ), 80)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- accounts made before this trigger was made now get a profile
insert into public.profiles (id, display_name)
SELECT
  u.id,
  left(coalesce(
    nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
    public.name_from_email(u.email),
    'Golfer'
  ), 80)
from auth.users u
on CONFLICT (id) do nothing;

-- rounds: a row per a saved round 
-- types/round.ts -> Round

-- course_id is for the Google place id which is a text, or null for a course typed in by hand.
-- The type changes only run when the column is not text yet: once the hole_scores policy
-- exists, Postgres refuses to alter rounds.id's type at all, so a re-run would fail.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'rounds'
      and column_name = 'id' and data_type <> 'text')
  then
    alter table public.rounds alter column id drop identity if exists;
    alter table public.rounds alter column id drop default;
    alter table public.rounds alter column id type text using id::text;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'rounds'
      and column_name = 'course_id' and data_type <> 'text')
  then
    alter table public.rounds alter column course_id type text using course_id::text;
  end if;
end;
$$;

alter table public.rounds alter column id set default gen_random_uuid()::text;

--"date" in played_on uses local calender date the round was played at
do $$
begin 
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'rounds' and column_name = 'date')
    then
    alter table public.rounds rename column "date" to played_on;
  end if;
end;
$$;

alter table public.rounds alter column user_id set default auth.uid();
alter table public.rounds alter column user_id set not null;

alter table public.rounds add column if not exists course_name text not null DEFAULT 'Unknown course';
alter table public.rounds add column if not exists holes_played text not null DEFAULT '18';
alter table public.rounds add column if not exists tees text;
alter table public.rounds add column if not exists created_at timestamptz not null DEFAULT now();
alter table public.rounds add column if not exists updated_at timestamptz not null DEFAULT now();

alter table public.rounds drop constraint if exists rounds_holes_played_check;
alter table public.rounds add constraint rounds_holes_played_check check(holes_played in ('18', 'front9','back9'));

-- deleteing the account will delete the rounds
alter table public.rounds drop constraint if exists rounds_user_id_fkey;
alter table public.rounds add constraint rounds_user_id_fkey
  foreign key (user_id) references auth.users (id) on delete cascade;

create index if not exists rounds_user_played_on_idx
  on public.rounds (user_id, played_on desc);

drop trigger if exists rounds_set_updated_at on public.rounds;
create trigger rounds_set_updated_at
  before update on public.rounds
  for each row execute function public.set_updated_at();

alter table public.rounds enable row level security;

drop policy if exists "Users manage their own rounds" on public.rounds;
create policy "Users manage their own rounds"
  on public.rounds for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.rounds to authenticated;

-- hole_scores: row per hole played in one round.
--types/round.ts 

create table if not exists public.hole_scores (
  round_id    text     not null references public.rounds (id) on delete cascade,
  hole_number smallint not null check (hole_number between 1 and 18),
  par         smallint not null check (par between 3 and 6),
  yards       integer  check (yards is null or yards between 1 and 1000),
  -- null = hole not scored yet
  strokes     smallint check (strokes is null or strokes between 1 and 20),
  putts       smallint check (putts is null or putts between 0 and 20),
  fairway_hit boolean,
  -- green in the regulations
  gir         boolean,
  picked_up   boolean  not null default false,
  track       jsonb,
  primary key (round_id, hole_number)
);

alter table public.hole_scores enable row level security;

drop policy if exists "Users manage holes of their own rounds" on public.hole_scores;
create policy "Users manage holes of their own rounds"
  on public.hole_scores for all to authenticated
  using (exists (
    select 1 from public.rounds r
    where r.id = hole_scores.round_id and r.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.rounds r
    where r.id = hole_scores.round_id and r.user_id = (select auth.uid())
  ));

grant select, insert, update, delete on public.hole_scores to authenticated;

-- user_clubs: the golfer's club bag in services/bag.tsx. the club ids come from services/clubs.ts

create table if not exists public.user_clubs (
  user_id    uuid         not null default auth.uid() references auth.users (id) on delete cascade,
  -- "driver", "3w", "7i", "pw", "putter" ect...
  club_id    text         not null,
  carry_yds  integer      check (carry_yds is null or carry_yds between 1 and 500),
  loft       numeric(4,1) check (loft is null or loft between 0 and 90),
  created_at timestamptz  not null default now(),
  updated_at timestamptz  not null default now(),
  primary key (user_id, club_id)
);

drop trigger if exists user_clubs_set_updated_at on public.user_clubs;
create trigger user_clubs_set_updated_at
  before update on public.user_clubs
  for each row execute function public.set_updated_at();

-- Golf rules: player can have at most 14 clubs in the bag, MAX_CLUBS in services/clubs.ts
create or replace function public.enforce_max_clubs()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- the club being saved is not counted, so an upsert that edits a club in a full bag still works
  if (select count(*) from public.user_clubs
      where user_id = new.user_id and club_id <> new.club_id) >= 14 then
    raise exception 'A bag can hold at most 14 clubs';
  end if;
  return new;
end;
$$;

drop trigger if exists user_clubs_max_14 on public.user_clubs;
create trigger user_clubs_max_14
  before insert on public.user_clubs
  for each row execute function public.enforce_max_clubs();

alter table public.user_clubs enable row level security;

drop policy if exists "Users manage their own bag" on public.user_clubs;
create policy "Users manage their own bag"
  on public.user_clubs for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.user_clubs to authenticated;

-- saved_courses: this is for favourite and recently viewed courses in hooks/useSavedCourses.ts
-- the name, address and position are copied this way the lists shows without another search.

create table if not exists public.saved_courses (
  user_id         uuid             not null default auth.uid() references auth.users (id) on delete cascade,
  google_place_id text             not null,
  kind            text             not null check (kind in ('favourite', 'recent')),
  name            text             not null,
  address         text,
  latitude        double precision not null,
  longitude       double precision not null,
  saved_at        timestamptz      not null default now(),
  primary key (user_id, google_place_id, kind)
);

create index if not exists saved_courses_user_kind_idx
  on public.saved_courses (user_id, kind, saved_at desc);

alter table public.saved_courses enable row level security;

drop policy if exists "Users manage their own saved courses" on public.saved_courses;
create policy "Users manage their own saved courses"
  on public.saved_courses for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.saved_courses to authenticated;