-- HUNTER SYSTEM — online friends schema (Supabase / Postgres).
-- Paste this whole file into Supabase: SQL Editor -> New query -> Run. Safe to run again.
-- Only game stats are shared (name, level, rank, XP, streak, challenge check-ins). No health data, no notes.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Hunter' check (char_length(display_name) between 1 and 40),
  level int not null default 1 check (level >= 1),
  rank text not null default 'E' check (rank in ('E','D','C','B','A','S','SS')),
  total_xp int not null default 0 check (total_xp >= 0),
  week_xp int not null default 0 check (week_xp >= 0),
  best_streak int not null default 0 check (best_streak >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  invite_code text not null unique default upper(substr(md5(random()::text), 1, 8)),
  owner uuid not null references auth.users(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  metric text not null check (metric in ('workouts','pages','words','quests')),
  target_per_day int not null check (target_per_day between 1 and 1000),
  starts date not null,
  ends date not null check (ends >= starts),
  created_by uuid not null references auth.users(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.challenge_checkins (
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  day date not null,
  value int not null check (value >= 0),
  updated_at timestamptz not null default now(),
  primary key (challenge_id, user_id, day)
);

-- Helper that avoids RLS recursion.
create or replace function public.is_member(g uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from group_members where group_id = g and user_id = auth.uid());
$$;

-- Join a group by invite code (the only way to become a member).
create or replace function public.join_group(code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare gid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into gid from groups where invite_code = upper(trim(code));
  if gid is null then raise exception 'invalid invite code'; end if;
  insert into group_members(group_id, user_id) values (gid, auth.uid()) on conflict do nothing;
  return gid;
end $$;

-- The creator automatically becomes a member.
create or replace function public.add_owner_as_member() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into group_members(group_id, user_id) values (new.id, new.owner) on conflict do nothing;
  return new;
end $$;
drop trigger if exists groups_owner_member on public.groups;
create trigger groups_owner_member after insert on public.groups for each row execute function public.add_owner_as_member();

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_checkins enable row level security;

drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated using (
  id = auth.uid() or exists (
    select 1 from group_members a join group_members b on a.group_id = b.group_id
    where a.user_id = auth.uid() and b.user_id = profiles.id));
drop policy if exists "profiles write own" on public.profiles;
create policy "profiles write own" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "groups read" on public.groups;
create policy "groups read" on public.groups for select to authenticated using (public.is_member(id) or owner = auth.uid());
drop policy if exists "groups create" on public.groups;
create policy "groups create" on public.groups for insert to authenticated with check (owner = auth.uid());
drop policy if exists "groups delete" on public.groups;
create policy "groups delete" on public.groups for delete to authenticated using (owner = auth.uid());

drop policy if exists "members read" on public.group_members;
create policy "members read" on public.group_members for select to authenticated using (public.is_member(group_id));
drop policy if exists "members leave" on public.group_members;
create policy "members leave" on public.group_members for delete to authenticated using (user_id = auth.uid());

drop policy if exists "challenges read" on public.challenges;
create policy "challenges read" on public.challenges for select to authenticated using (public.is_member(group_id));
drop policy if exists "challenges create" on public.challenges;
create policy "challenges create" on public.challenges for insert to authenticated with check (public.is_member(group_id) and created_by = auth.uid());

drop policy if exists "checkins read" on public.challenge_checkins;
create policy "checkins read" on public.challenge_checkins for select to authenticated using (
  exists (select 1 from challenges c where c.id = challenge_id and public.is_member(c.group_id)));
drop policy if exists "checkins write own" on public.challenge_checkins;
create policy "checkins write own" on public.challenge_checkins for insert to authenticated with check (
  user_id = auth.uid() and exists (select 1 from challenges c where c.id = challenge_id and public.is_member(c.group_id)));
drop policy if exists "checkins update own" on public.challenge_checkins;
create policy "checkins update own" on public.challenge_checkins for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant execute on function public.join_group(text) to authenticated;

-- v1.2: the group owner can choose their own invite code (4–20 letters/digits, unique).
create or replace function public.set_invite_code(g uuid, code text) returns text
language plpgsql security definer set search_path = public as $$
declare c text := upper(trim(code));
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if c !~ '^[A-Z0-9]{4,20}$' then raise exception 'invalid code format'; end if;
  if not exists (select 1 from groups where id = g and owner = auth.uid()) then raise exception 'only the owner can change the code'; end if;
  if exists (select 1 from groups where invite_code = c and id <> g) then raise exception 'code already taken'; end if;
  update groups set invite_code = c where id = g;
  return c;
end $$;
grant execute on function public.set_invite_code(uuid, text) to authenticated;
