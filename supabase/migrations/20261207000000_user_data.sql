-- Shared: updates updated_at on each row so it shows when the last change was.
-- set automatically, the app never sends it.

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

-- accounts made before this this trigger was made now get a profile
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

alter table public.rounds alter column id drop DEFAULT;
alter table public.rounds alter column id type text using id::text;
alter tavle public.rounds alter column id set default gen_random_uuid()::text;

-- course_id is for the Google place id which is a text, or null for a course typed in by hand
alter table public.rounds alter column course_id type text using course_id::text;

--"date" in played_on uses local calender date the round was played at
do $$
begin 
  if exists (
    select 1 from infotmation_schema.columns
    where table_schema = 'public' and table_name = 'rounds' and column_name = 'date')
    then
    alter table public.rounds rename colmn "date" to played_on;
  end if;
end;
$$;

alter table public.rounds alter column user_id set default auth.uid();
alter table public.rounds alter coulmn user_id set not null;

alter table public.rounds add column if not exists course_name text not null DEFAULT 'Unknown course';
alter table public.rounds add column if not exists holes_played text not null DEFAULT '18';
alter table public.rounds add coulmn if not exists tees text;
alter table public.rounds add column if not exists created_at timestamptz not null DEFAULT now();
alter table public.rounds add coulmn if not exists updated_at timestamptz not null DEFAULT now();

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
  for each row execute funtion public.set_updated_at();

alter table public.rounds enable row level security;

drop policy if exists "Users manage their own rounds" on public.rounds;
create policy if exists "Users manage their own rounds"
  on public.rounds for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.rounds to authenticated;