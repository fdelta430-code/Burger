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
  delivered_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists deliveries_delivered_at_idx
  on public.deliveries (delivered_at desc);
create index if not exists deliveries_driver_id_idx
  on public.deliveries (driver_id);

insert into public.app_settings (city, price) values
  ('Deir Hanna', 25),
  ('Arraba', 20)
on conflict (city) do nothing;

-- Only the Next.js server uses the service-role key. Never expose it in client code.
alter table public.drivers enable row level security;
alter table public.app_settings enable row level security;
alter table public.deliveries enable row level security;

-- No anon/authenticated policies are added intentionally. The server-side service role
-- bypasses RLS; access is guarded by signed, HTTP-only PIN sessions in Next.js API routes.
