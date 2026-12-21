-- v3.0.2 UNAPPLIED. Owner approval and six live JWT cases required.
-- Before installation verify sfc_private is NOT in Data API exposed schemas.
-- Use a trusted owner with visibility of auth.sessions(id,user_id), auth helpers
-- and CONNECT to every database or pg_read_all_stats. Never grant these to clients.
-- Require existing CMS grants; refuse to replace unrelated objects, alter shared
-- default privileges, or leave unexpected explicit function ACLs.
begin;

do $$
begin
  if not pg_catalog.has_schema_privilege('authenticated','sfc_private','USAGE')
     or not pg_catalog.has_function_privilege('authenticated','sfc_private.is_superadmin()','EXECUTE') then
    raise exception 'review existing CMS privileges before installation';
  end if;
end;
$$;

create function sfc_private.db_cluster_size_bytes()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  claims jsonb := auth.jwt();
  total_bytes bigint;
begin
  if caller is null or sfc_private.is_superadmin() is not true
     or (claims->>'exp' ~ '^[0-9]{1,12}$') is not true then
    raise exception 'superadmin access required' using errcode = '42501';
  end if;
  if (claims->>'exp')::bigint <= extract(epoch from pg_catalog.clock_timestamp())
     or not exists (
       select 1 from auth.sessions as s
       where s.user_id = caller and s.id::text = claims->>'session_id'
     ) then
    raise exception 'active session required' using errcode = '42501';
  end if;

  -- Do not silently omit an inaccessible or missing database from the sum.
  select case when pg_catalog.count(bytes) = pg_catalog.count(*)
              then pg_catalog.sum(bytes)::bigint end
    into total_bytes
    from (select pg_catalog.pg_database_size(d.oid) as bytes
          from pg_catalog.pg_database as d offset 0) as sizes;
  if total_bytes is null then
    raise exception 'incomplete database measurement';
  end if;
  return total_bytes;
end;
$$;

revoke all on function sfc_private.db_cluster_size_bytes() from public, anon, authenticated, service_role;
grant execute on function sfc_private.db_cluster_size_bytes() to authenticated;

create function public.sfc_db_usage_bytes()
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is null or sfc_private.is_superadmin() is not true then
    raise exception 'superadmin access required' using errcode = '42501';
  end if;
  return sfc_private.db_cluster_size_bytes();
end;
$$;

revoke all on function public.sfc_db_usage_bytes() from public, anon, authenticated, service_role;
grant execute on function public.sfc_db_usage_bytes() to authenticated;

-- Fail closed inside the install transaction if default privileges or custom ACLs
-- left any unexpected explicit EXECUTE grantee (e.g. PUBLIC, anon, service_role, or other).
do $$
declare
  fn record;
  bad_grantee text;
  auth_oid oid := 'authenticated'::pg_catalog.regrole;
begin
  for fn in
    select p.oid, n.nspname, p.proname, p.proowner, p.proacl
    from pg_catalog.pg_proc as p
    join pg_catalog.pg_namespace as n on n.oid = p.pronamespace
    where p.oid in (
      'sfc_private.db_cluster_size_bytes()'::pg_catalog.regprocedure,
      'public.sfc_db_usage_bytes()'::pg_catalog.regprocedure
    )
  loop
    if fn.proacl is null then
      raise exception 'unexpected default PUBLIC ACL on %.%', fn.nspname, fn.proname;
    end if;

    select case when a.grantee = 0 then 'PUBLIC' else pg_catalog.pg_get_userbyid(a.grantee) end
      into bad_grantee
      from pg_catalog.aclexplode(fn.proacl) as a
      where a.privilege_type = 'EXECUTE'
        and a.grantee not in (fn.proowner, auth_oid)
      limit 1;

    if bad_grantee is not null then
      raise exception 'unexpected explicit EXECUTE ACL for % on %.%', bad_grantee, fn.nspname, fn.proname;
    end if;

    if not exists (
      select 1
      from pg_catalog.aclexplode(fn.proacl) as a
      where a.privilege_type = 'EXECUTE'
        and a.grantee = auth_oid
    ) then
      raise exception 'missing explicit authenticated EXECUTE ACL on %.%', fn.nspname, fn.proname;
    end if;
  end loop;
end;
$$;

commit;

-- Rollback after successful installation only. No shared grants or data changed.
-- begin;
-- drop function public.sfc_db_usage_bytes();
-- drop function sfc_private.db_cluster_size_bytes();
-- commit;
