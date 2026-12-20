-- SFC Website v3.0.2 OPTIONAL read-only DB cluster usage RPC candidate (UNAPPLIED).
--
-- Purpose:
--   Return total PostgreSQL cluster database size in bytes using the same aggregate
--   formula as Supabase Database Reports (`sum(pg_database_size(datname))`), without
--   exposing table contents, filenames, emails, or secrets.
--
-- Security architecture (least privilege):
--   1. `sfc_private.db_cluster_size_bytes()` is a minimal SECURITY DEFINER helper in
--      the non-exposed `sfc_private` schema with fixed `search_path` and fully qualified
--      `pg_catalog` references. `PUBLIC`, `anon`, and `authenticated` have no direct execute.
--   2. `public.sfc_db_usage_bytes()` is a narrow SECURITY INVOKER wrapper exposed to
--      PostgREST for `authenticated` callers only. Both wrapper and helper verify
--      `auth.uid() is not null` and `sfc_private.is_superadmin()` and raise SQLSTATE 42501
--      for anonymous, unauthenticated, revoked, or non-admin authenticated sessions.
--   3. Returns only a single scalar `bigint` byte count.
--
-- IMPORTANT:
--   - UNAPPLIED candidate. Do NOT run in production without explicit owner approval.
--   - After applying, verify all 5 live JWT roles before marking operational:
--       (a) anon -> denied, (b) non-admin authenticated -> denied,
--       (c) active superadmin -> allowed (scalar bigint),
--       (d) revoked former admin -> denied, (e) expired/logged-out token -> denied.

begin;

create or replace function sfc_private.db_cluster_size_bytes()
returns bigint
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  total_bytes bigint;
begin
  if auth.uid() is null or not coalesce((select sfc_private.is_superadmin()), false) then
    raise exception 'superadmin access required' using errcode = '42501';
  end if;

  select coalesce(pg_catalog.sum(pg_catalog.pg_database_size(d.datname)), 0)::bigint
    into total_bytes
    from pg_catalog.pg_database as d;

  return total_bytes;
end;
$$;

revoke all on function sfc_private.db_cluster_size_bytes() from public, anon, authenticated;

create or replace function public.sfc_db_usage_bytes()
returns bigint
language plpgsql
security invoker
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if auth.uid() is null or not coalesce((select sfc_private.is_superadmin()), false) then
    raise exception 'superadmin access required' using errcode = '42501';
  end if;

  return sfc_private.db_cluster_size_bytes();
end;
$$;

revoke all on function public.sfc_db_usage_bytes() from public, anon, authenticated;
grant execute on function public.sfc_db_usage_bytes() to authenticated;

commit;

-- Non-destructive rollback (does not touch any table or data):
-- begin;
-- drop function if exists public.sfc_db_usage_bytes();
-- drop function if exists sfc_private.db_cluster_size_bytes();
-- commit;
