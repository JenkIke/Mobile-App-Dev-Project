-- Public / private status for golf courses found through Google Places.
-- Google does not say whether a course is public or private, so we keep it here.
--
-- The nearby-courses Edge Function adds every course it sees with access = 'unknown'.
-- To label one, open Supabase -> Table Editor -> course_access and change its access value.
-- The function never overwrites a value you have set.

create table if not exists public.course_access (
  google_place_id text primary key,
  name text not null,
  access text not null default 'unknown'
    check (access in ('public', 'semi_private', 'private', 'unknown')),
  updated_at timestamptz not null default now()
);

alter table public.course_access enable row level security;

-- Anyone using the app may read the labels; only the Edge Function (service role) and the
-- dashboard can write them.
drop policy if exists "course_access is readable by everyone" on public.course_access;
create policy "course_access is readable by everyone"
  on public.course_access for select
  to anon, authenticated
  using (true);
