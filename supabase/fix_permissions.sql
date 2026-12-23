-- Run this ONCE in Supabase SQL Editor to fix:
-- "permission denied for table drivers"
--
-- The server-side Supabase Secret API key maps to service_role.
-- This grants only that server role access. Do NOT grant these privileges to anon
-- or authenticated; browser access is intentionally not enabled in this application.

grant usage on schema public to service_role;

grant select, insert, update, delete on table
  public.drivers,
  public.deliveries,
  public.app_settings
to service_role;
