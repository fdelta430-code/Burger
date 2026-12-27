-- Safe, additive migration for employee work shifts.
-- Run this ONCE in Supabase SQL Editor. It does not delete or modify delivery rows.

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

-- Prevent two simultaneously open shifts for the same driver.
create unique index if not exists work_shifts_one_open_per_driver_idx
  on public.work_shifts (driver_id)
  where ended_at is null;

alter table public.work_shifts enable row level security;

grant usage on schema public to service_role;
grant select, insert, update, delete on table public.work_shifts to service_role;
