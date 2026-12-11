-- Explicit table, sequence and function privileges.
--
-- New hosted Supabase projects no longer grant the API roles (anon,
-- authenticated, service_role) access to tables created in `public`;
-- the local stack still does. Every earlier migration relied on those
-- defaults, so production answered "permission denied for table ...".
-- This migration writes down exactly the privileges the local stack
-- gives, so both environments match. Row Level Security still decides
-- which rows each role can see or change.

-- Tables and views
grant all on all tables in schema public to anon, authenticated, service_role;

-- Re-apply the trainers restriction from 20261211000003_rls.sql: the
-- public may read only the profile columns, never phone, email or status.
revoke select on public.trainers from anon;
grant select (id, full_name, specialization, experience_years, bio, photo_url, sort_order)
  on public.trainers to anon;

-- Sequences (member codes, receipt numbers, activity log ids)
grant all on all sequences in schema public to anon, authenticated, service_role;

-- Functions: service_role may run everything. The guarded helpers keep
-- the narrower grants from 20261211000002_functions.sql.
grant all on all functions in schema public to service_role;
grant all on function public.charges_guard() to anon, authenticated;
grant all on function public.payments_guard() to anon, authenticated;
grant all on function public.set_updated_at() to anon, authenticated;
grant all on function public.next_member_code() to anon, authenticated;
grant all on function public.pad_number(bigint, integer) to anon, authenticated;
grant all on function public.dhaka_today() to anon;

-- Objects created by later migrations get the same defaults.
alter default privileges for role postgres in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant all on sequences to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant all on functions to anon, authenticated, service_role;
