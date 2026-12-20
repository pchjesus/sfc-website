-- SFC Website v3.1 OPTIONAL read-only DB usage RPC candidate (UNAPPLIED).
-- Purpose: Allow authenticated operational superadmins (and developer role if applied)
-- to read exact PostgreSQL database byte usage inside Studio's Free-Tier Usage Monitor.
-- Without this SQL, Studio automatically falls back to live 6-table JSON content size estimation
-- while still measuring Supabase Storage (`sfc-media`) bytes 100% accurately in real time.
--
-- Security:
--   - Read-only scalar bigint return (`pg_database_size(current_database())`).
--   - Strictly gated by `sfc_private.is_superadmin()` (returns NULL / raises insufficient_privilege for anon & non-admins).
--   - `revoke all from public, anon` and `grant execute to authenticated` only.
--
-- Apply ONLY after owner approval via Supabase Dashboard -> SQL Editor.

create or replace function public.sfc_db_usage_bytes()
returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not (select sfc_private.is_superadmin()) then
    raise exception 'superadmin access required' using errcode = '42501';
  end if;
  return pg_database_size(current_database());
end;
$$;

revoke all on function public.sfc_db_usage_bytes() from public, anon, authenticated;
grant execute on function public.sfc_db_usage_bytes() to authenticated;

-- Rollback (if ever needed):
-- drop function if exists public.sfc_db_usage_bytes();
