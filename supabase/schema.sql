-- Run this script in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.drivers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 60),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  city text primary key,
  price numeric(10,2) not null check (price >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers(id) on delete restrict,
  city text not null,
  price numeric(10,2) not null check (price >= 0),
  tip integer not null default 0 check (tip >= 0),
  delivered_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists deliveries_delivered_at_idx
  on public.deliveries (delivered_at desc);
create index if not exists deliveries_driver_id_idx
  on public.deliveries (driver_id);

create table if not exists public.work_shifts (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers(id) on delete restrict,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  constraint work_shifts_valid_times
    check (ended_at is null or ended_at >= started_at)
);

create index if not exists work_shifts_started_at_idx
  on public.work_shifts (started_at desc);

create index if not exists work_shifts_driver_id_idx
  on public.work_shifts (driver_id);

create unique index if not exists work_shifts_one_open_per_driver_idx
  on public.work_shifts (driver_id)
  where ended_at is null;

insert into public.app_settings (city, price) values
  ('Deir Hanna', 25),
  ('Arraba', 20)
on conflict (city) do nothing;

-- Keep RLS enabled. The server-side service role bypasses RLS, while browser roles
-- receive no grants or policies.
alter table public.drivers enable row level security;
alter table public.app_settings enable row level security;
alter table public.deliveries enable row level security;
alter table public.work_shifts enable row level security;

-- Explicit grants are required on projects that do not automatically expose new tables.
-- The Next.js server uses the Supabase Secret API key, which maps to service_role.
grant usage on schema public to service_role;
grant select, insert, update, delete on table
  public.drivers,
  public.deliveries,
  public.app_settings,
  public.work_shifts
to service_role;
