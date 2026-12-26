-- Run this in Supabase SQL Editor.
-- This script is designed for a fresh setup. If these tables already exist,
-- do not run the CREATE TABLE statements again without reviewing your schema.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'member' check (role in ('member','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  video_url text,
  is_premium boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'inactive',
  current_period_end timestamptz,
  paystack_customer_code text,
  paystack_subscription_code text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.lessons enable row level security;
alter table public.memberships enable row level security;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

drop policy if exists "Members can view own profile" on public.profiles;
create policy "Members can view own profile"
on public.profiles for select to authenticated
using (id = (select auth.uid()));

drop policy if exists "Free lessons are visible" on public.lessons;
create policy "Free lessons are visible"
on public.lessons for select
using (is_premium = false);

drop policy if exists "Admins can add lessons" on public.lessons;
create policy "Admins can add lessons"
on public.lessons for insert to authenticated
with check (
  exists (select 1 from public.profiles p
          where p.id = (select auth.uid()) and p.role = 'admin')
);

drop policy if exists "Members can view own membership" on public.memberships;
create policy "Members can view own membership"
on public.memberships for select to authenticated
using (user_id = (select auth.uid()));

-- NOTE: Premium lesson delivery and Paystack webhook activation are not
-- enabled by this SQL alone. Complete and test the backend setup first.
