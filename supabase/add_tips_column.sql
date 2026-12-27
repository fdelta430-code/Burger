-- Run this ONCE in Supabase SQL Editor for an existing Burger Delivery Tracker database.
-- Existing deliveries automatically receive tip = 0. No delivery history is deleted.

alter table public.deliveries
  add column if not exists tip integer not null default 0;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'deliveries_tip_nonnegative'
      and conrelid = 'public.deliveries'::regclass
  ) then
    alter table public.deliveries
      add constraint deliveries_tip_nonnegative check (tip >= 0);
  end if;
end
$$;

-- Ensure the server role can update the new tip field.
grant select, insert, update, delete on table public.deliveries to service_role;
