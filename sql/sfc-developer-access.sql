-- D4 candidate, NOT applied. Run only after staging verification and owner approval.
-- Existing policies call is_superadmin(): extend its membership predicate without
-- granting additional SQL privileges to browser clients. Owner provisioning is infrastructure-only.
begin;

do $$
begin
  if pg_catalog.has_schema_privilege('authenticated','sfc_private','USAGE') is not true
     or pg_catalog.to_regclass('public.cms_admins') is null
     or pg_catalog.to_regprocedure('sfc_private.is_superadmin()') is null
     or pg_catalog.to_regprocedure('sfc_private.guard_superadmins()') is null
     or not exists (
       select 1 from pg_catalog.pg_trigger
       where tgrelid=pg_catalog.to_regclass('public.cms_admins')
         and tgname='sfc_guard_superadmins' and tgenabled in ('O','A')
         and tgfoid=pg_catalog.to_regprocedure('sfc_private.guard_superadmins()')
         and tgtype=31 -- BEFORE ROW INSERT/DELETE/UPDATE
     ) then
    raise exception 'D4 prerequisites missing';
  end if;
  if pg_catalog.to_regclass('public.cms_developers') is not null
     or pg_catalog.to_regprocedure('sfc_private.guard_developer()') is not null then
    raise exception 'D4 objects already exist';
  end if;
end;
$$;

create table public.cms_developers (
  singleton boolean primary key default true check(singleton),
  user_id uuid not null unique references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);
alter table public.cms_developers enable row level security;
revoke all on public.cms_developers from public,anon,authenticated,service_role;
grant select(user_id) on public.cms_developers to authenticated;
create policy "Developer reads own role" on public.cms_developers for select to authenticated
using (user_id=(select auth.uid()));
create function sfc_private.guard_developer()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(8820,3);
  if tg_op='DELETE' then return old; end if;
  if tg_op='UPDATE' then new.created_at := old.created_at; end if;
  if not exists(select 1 from auth.users u where u.id=new.user_id and u.email_confirmed_at is not null) then
    raise exception 'A verified Auth user is required.';
  end if;
  if exists(select 1 from public.cms_admins a where a.user_id=new.user_id) then
    raise exception 'Developer must be outside the operational administrator allowlist.';
  end if;
  return new;
end;
$$;
revoke all on function sfc_private.guard_developer() from public,anon,authenticated,service_role;
create trigger sfc_guard_developer before insert or update or delete on public.cms_developers
for each row execute function sfc_private.guard_developer();

create or replace function sfc_private.is_superadmin()
returns boolean language sql stable security definer set search_path=''
as $$
  select (select auth.uid()) is not null and (
    exists(select 1 from public.cms_admins a where a.user_id=(select auth.uid()))
    or exists(select 1 from public.cms_developers d where d.user_id=(select auth.uid()))
  );
$$;
revoke all on function sfc_private.is_superadmin() from public,anon,authenticated,service_role;
grant execute on function sfc_private.is_superadmin() to authenticated;

create or replace function sfc_private.guard_superadmins()
returns trigger language plpgsql volatile security definer set search_path = ''
as $$
declare existing_count int;
declare actual_id uuid;
declare actual_email text;
begin
  perform pg_catalog.pg_advisory_xact_lock(8820,3);
  select count(*) into existing_count from public.cms_admins;
  if tg_op='INSERT' then
    if existing_count>=3 then raise exception '최고관리자는 최대 3명입니다.'; end if;
    if new.user_id is null then
      select id,lower(email) into actual_id,actual_email
      from auth.users where lower(email)=lower(trim(new.email)) and email_confirmed_at is not null limit 1;
    else
      select id,lower(email) into actual_id,actual_email
      from auth.users where id=new.user_id and email_confirmed_at is not null limit 1;
    end if;
    if actual_id is null or actual_email is null then
      raise exception '기존 Supabase Auth 사용자 이메일을 먼저 등록해 주세요.';
    end if;
    if exists(select 1 from public.cms_developers where user_id=actual_id) then raise exception '개발자는 운영 관리자 정원에 등록할 수 없습니다.'; end if;
    new.user_id=actual_id;
    new.email=actual_email;
    return new;
  elsif tg_op='UPDATE' then
    new.user_id=old.user_id;
    new.email=old.email;
    new.created_at=old.created_at;
    return new;
  elsif tg_op='DELETE' then
    if old.user_id=(select auth.uid()) then raise exception '본인 계정은 직접 해제할 수 없습니다.'; end if;
    if existing_count<=1 then raise exception '마지막 최고관리자는 해제할 수 없습니다.'; end if;
    return old;
  end if;
  return null;
end;
$$;
revoke all on function sfc_private.guard_superadmins() from public,anon,authenticated,service_role;

-- A schema owner can have additional default grantees. Never silently accept them.
do $$
declare
  member oid := 'authenticated'::regrole;
  dev oid := 'public.cms_developers'::regclass;
  helper oid := 'sfc_private.is_superadmin()'::regprocedure;
begin
  if exists (
    select 1 from pg_catalog.pg_class c,
      lateral pg_catalog.aclexplode(coalesce(c.relacl,pg_catalog.acldefault('r',c.relowner))) a
    where c.oid=dev and a.grantee<>c.relowner
  ) then raise exception 'D4 unexpected table ACL'; end if;

  if (select count(*) from pg_catalog.pg_attribute c,
        lateral pg_catalog.aclexplode(c.attacl) a where c.attrelid=dev)<>1
     or not exists (
       select 1 from pg_catalog.pg_attribute c, lateral pg_catalog.aclexplode(c.attacl) a
       where c.attrelid=dev and c.attname='user_id' and a.grantee=member
         and a.privilege_type='SELECT' and not a.is_grantable
     ) then raise exception 'D4 unexpected column ACL'; end if;

  if exists (
    select 1 from pg_catalog.pg_proc p,
      lateral pg_catalog.aclexplode(coalesce(p.proacl,pg_catalog.acldefault('f',p.proowner))) a
    where p.oid in (helper,'sfc_private.guard_developer()'::regprocedure,
                    'sfc_private.guard_superadmins()'::regprocedure)
      and a.grantee<>p.proowner
      and not (p.oid=helper and a.grantee=member and a.privilege_type='EXECUTE' and not a.is_grantable)
  ) or not exists (
    select 1 from pg_catalog.pg_proc p, lateral pg_catalog.aclexplode(p.proacl) a
    where p.oid=helper and a.grantee=member and a.privilege_type='EXECUTE'
  ) or not exists (
    select 1 from pg_catalog.pg_proc p, lateral pg_catalog.aclexplode(p.proacl) a
    where p.oid=helper and a.grantee=p.proowner and a.privilege_type='EXECUTE'
  ) then raise exception 'D4 unexpected function ACL'; end if;
end;
$$;

-- No owner inserted, no Auth mutations. Old admin count/last/self guards remain.
commit;
