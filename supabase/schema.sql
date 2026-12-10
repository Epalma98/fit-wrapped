-- Fit Wrapped 2026 — Supabase schema
-- Run this in Supabase SQL Editor. Then create an admin user in Authentication
-- and insert that user's UUID into public.admin_users (see README).

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null default '',
  year integer not null default 2026,
  location text not null default 'Fit Little Italy',
  status text not null default 'draft' check (status in ('draft','published')),
  slug text not null unique,
  membership jsonb not null default '{"total":0,"percentile":"","details":[]}'::jsonb,
  pt jsonb not null default '{"total":0,"percentile":"","details":[]}'::jsonb,
  referrals jsonb not null default '{"total":0,"percentile":"","details":[]}'::jsonb,
  booking_rate jsonb not null default '{"total":0,"details":[]}'::jsonb,
  slides jsonb,
  standout jsonb not null default '{"headline":"","story":""}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_fit_wrapped_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

alter table public.admin_users enable row level security;
alter table public.employees enable row level security;

drop policy if exists "admins can read own admin record" on public.admin_users;
create policy "admins can read own admin record" on public.admin_users
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "public can view published employee wrapped" on public.employees;
create policy "public can view published employee wrapped" on public.employees
  for select to anon, authenticated using (status = 'published' or public.is_fit_wrapped_admin());

drop policy if exists "admins can insert employees" on public.employees;
create policy "admins can insert employees" on public.employees
  for insert to authenticated with check (public.is_fit_wrapped_admin());

drop policy if exists "admins can update employees" on public.employees;
create policy "admins can update employees" on public.employees
  for update to authenticated using (public.is_fit_wrapped_admin()) with check (public.is_fit_wrapped_admin());

drop policy if exists "admins can delete employees" on public.employees;
create policy "admins can delete employees" on public.employees
  for delete to authenticated using (public.is_fit_wrapped_admin());

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

drop trigger if exists employees_updated_at on public.employees;
create trigger employees_updated_at before update on public.employees
for each row execute function public.set_updated_at();

-- Additional employee Wrapped fields
alter table public.employees add column if not exists booking_rate jsonb not null default '{"total":0,"details":[]}'::jsonb;
alter table public.employees add column if not exists slides jsonb;


-- Multi-location and Personal Training support (safe to run on an existing project)
alter table public.employees add column if not exists wrapped_type text not null default 'employee';
alter table public.employees add column if not exists music_url text;

-- Store uploaded Wrapped audio in a public-read bucket; only admins can upload.
insert into storage.buckets (id, name, public)
values ('wrapped-music', 'wrapped-music', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can listen to wrapped music" on storage.objects;
create policy "Public can listen to wrapped music"
on storage.objects for select to anon, authenticated
using (bucket_id = 'wrapped-music');

drop policy if exists "Admins can upload wrapped music" on storage.objects;
create policy "Admins can upload wrapped music"
on storage.objects for insert to authenticated
with check (bucket_id = 'wrapped-music' and public.is_fit_wrapped_admin());
