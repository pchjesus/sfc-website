#!/usr/bin/env bash
# Ephemeral local Docker verifier for sql/sfc-usage-rpc-candidate.sql:
#   Part A: Isolated PostgreSQL 17.12 SQL role, production DEFAULT PRIVILEGES reproduction,
#           explicit ACL vs effective privilege checks, fail-closed unexpected ACL refusal,
#           edge-case, preflight, collision, non-destructive rollback & reinstall tests
#   Part B: Real GoTrue v2.164.0 (real auth migrations + HS256-signed JWTs + POST /logout?scope=local)
#           + PostgREST v12.2.3 (public-only schema exposure) strict 6-case + pre/post same-JWT
#           state-transition verification + extra session edge cases + post-rollback cache check
#
# Completely isolated from production Supabase. Never reads or writes live data.
# All host bindings are strictly 127.0.0.1; PostgreSQL is never exposed to the host.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RAND_HEX() {
  node -e "process.stdout.write(require('node:crypto').randomBytes(${1:-16}).toString('hex'))"
}

RUN_ID="$$-$(RAND_HEX 4)"
NET="sfc-rpc-local-net-${RUN_ID}"
PG="sfc-rpc-local-pg-${RUN_ID}"
AUTH="sfc-rpc-local-gotrue-${RUN_ID}"
PGRST="sfc-rpc-local-pgrst-${RUN_ID}"
EVIDENCE_FILE="$(mktemp "/tmp/sfc-rpc-evidence-${RUN_ID}-XXXXXX.json")"
chmod 600 "$EVIDENCE_FILE"
printf '{}\n' > "$EVIDENCE_FILE"

PG_IMAGE="${SFC_LOCAL_PG_IMAGE:-postgres:17.12-alpine}"
AUTH_IMAGE="${SFC_LOCAL_AUTH_IMAGE:-supabase/gotrue:v2.164.0}"
PGRST_IMAGE="${SFC_LOCAL_PGRST_IMAGE:-postgrest/postgrest:v12.2.3}"

# Per-run ephemeral random credentials (never printed to stdout/stderr)
JWT_SECRET="$(RAND_HEX 32)"
PG_PASS="$(RAND_HEX 16)"
AUTH_ADMIN_PASS="$(RAND_HEX 16)"
AUTHENTICATOR_PASS="$(RAND_HEX 16)"
SYNTH_USER_PASS="Synth!$(RAND_HEX 10)"

AUTH_PORT="${SFC_LOCAL_AUTH_PORT:-19999}"
REST_PORT="${SFC_LOCAL_REST_PORT:-13000}"
READY_TIMEOUT="${SFC_LOCAL_READY_TIMEOUT:-30}"

cleanup() {
  local rc=$?
  docker rm -f "$PGRST" "$AUTH" "$PG" >/dev/null 2>&1 || true
  docker network rm "$NET" >/dev/null 2>&1 || true
  rm -f "$EVIDENCE_FILE" >/dev/null 2>&1 || true
  exit "$rc"
}
trap cleanup EXIT INT TERM HUP

wait_until() {
  local label="$1"
  local timeout="$2"
  shift 2
  local i
  for i in $(seq 1 "$timeout"); do
    if "$@" >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
  done
  echo "FAIL_STARTUP: ${label} did not become ready within ${timeout}s" >&2
  return 1
}

echo "IMAGES_CONFIGURED: pg=${PG_IMAGE} auth=${AUTH_IMAGE} pgrst=${PGRST_IMAGE}"
docker network create "$NET" >/dev/null

# PostgreSQL runs ONLY on the isolated internal Docker bridge (no host port binding)
docker run -d --name "$PG" --network "$NET" \
  -e POSTGRES_PASSWORD="$PG_PASS" \
  -e POSTGRES_DB=postgres \
  "$PG_IMAGE" >/dev/null

wait_until "postgres" "$READY_TIMEOUT" docker exec "$PG" psql -U postgres -tAc "select 1"
echo "PG_RUNTIME_VERSION: $(docker exec "$PG" psql -U postgres -tAc 'select version()')"

# 1. Bootstrap Supabase-compatible roles, restricted second database, production-like DEFAULT PRIVILEGES & minimal CMS table
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 \
  -v auth_pass="$AUTH_ADMIN_PASS" \
  -v authenticator_pass="$AUTHENTICATOR_PASS" <<'SQL'
create database restricted_db;
revoke connect on database restricted_db from public;

create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
create role authenticator noinherit login;
select format('alter role authenticator password %L', :'authenticator_pass') \gexec
grant anon, authenticated, service_role to authenticator;

create role supabase_auth_admin noinherit login createrole superuser;
select format('alter role supabase_auth_admin password %L', :'auth_pass') \gexec
create schema if not exists auth authorization supabase_auth_admin;
grant usage on schema auth to postgres, authenticated, anon, service_role;
alter role supabase_auth_admin set search_path = auth, public;

create schema if not exists sfc_private;
grant usage on schema sfc_private to authenticated;

-- Reproduce hosted Supabase production default function ACL:
-- postgres=X/postgres, anon=X/postgres, authenticated=X/postgres, service_role=X/postgres
alter default privileges for role postgres in schema public
  grant execute on functions to anon, authenticated, service_role;
alter default privileges for role postgres in schema sfc_private
  grant execute on functions to anon, authenticated, service_role;

create table public.cms_admins(
  user_id uuid primary key,
  email text not null unique,
  created_at timestamptz not null default now()
);
alter table public.cms_admins enable row level security;
revoke all on public.cms_admins from anon, authenticated;
grant select, insert, delete on public.cms_admins to authenticated;

create or replace function auth.uid() returns uuid language sql stable as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid;
$$;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(
    nullif(current_setting('request.jwt.claims', true), ''),
    '{}'
  )::jsonb;
$$;
grant execute on function auth.uid() to anon, authenticated, service_role, postgres;
grant execute on function auth.jwt() to anon, authenticated, service_role, postgres;

create or replace function sfc_private.is_superadmin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from public.cms_admins a where a.user_id=(select auth.uid()));
$$;
revoke all on function sfc_private.is_superadmin() from public, anon, service_role;
grant execute on function sfc_private.is_superadmin() to authenticated;

create policy "SFC superadmins list" on public.cms_admins for select
to authenticated using ((select sfc_private.is_superadmin()));
SQL

# 2. Boot real GoTrue bound strictly to 127.0.0.1
docker run -d --name "$AUTH" --network "$NET" -p "127.0.0.1:${AUTH_PORT}:9999" \
  -e GOTRUE_API_HOST=0.0.0.0 \
  -e GOTRUE_API_PORT=9999 \
  -e API_EXTERNAL_URL="http://127.0.0.1:${AUTH_PORT}" \
  -e GOTRUE_SITE_URL="http://127.0.0.1:${AUTH_PORT}" \
  -e GOTRUE_DB_DRIVER=postgres \
  -e GOTRUE_DB_DATABASE_URL="postgres://supabase_auth_admin:${AUTH_ADMIN_PASS}@${PG}:5432/postgres?search_path=auth" \
  -e GOTRUE_JWT_SECRET="$JWT_SECRET" \
  -e GOTRUE_JWT_EXP=3600 \
  -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated \
  -e GOTRUE_DISABLE_SIGNUP=false \
  -e GOTRUE_MAILER_AUTOCONFIRM=true \
  "$AUTH_IMAGE" >/dev/null

wait_until "gotrue" "$READY_TIMEOUT" curl -sf "http://127.0.0.1:${AUTH_PORT}/health"
echo "GOTRUE_RUNTIME_HEALTH: $(curl -s "http://127.0.0.1:${AUTH_PORT}/health")"

# Ensure postgres can read auth.sessions (matching hosted Supabase postgres role)
docker exec "$PG" psql -U postgres -v ON_ERROR_STOP=1 -c "grant select on auth.sessions, auth.users to postgres;"

echo "=== PART A: ISOLATED POSTGRESQL 17.12 SQL, DEFAULT ACL & EDGE-CASE TESTS ==="

# Capture pre-install baseline snapshot of existing schema/function ACLs and default privileges
BASELINE_ACL="$(docker exec "$PG" psql -U postgres -tAc "
  select 'nsp:' || nspname || '=' || coalesce(nspacl::text,'<null>')
  from pg_namespace where nspname in ('public','sfc_private')
  union all
  select 'fn:sfc_private.is_superadmin=' || coalesce(proacl::text,'<null>')
  from pg_proc where oid = 'sfc_private.is_superadmin()'::regprocedure
  union all
  select 'defacl:' || n.nspname || ':' || d.defaclobjtype::text || '=' || coalesce(d.defaclacl::text,'<null>')
  from pg_default_acl d join pg_namespace n on n.oid = d.defaclnamespace
  where n.nspname in ('public','sfc_private')
  order by 1;
")"

# A1. Preflight refuses install when authenticated lacks sfc_private USAGE
docker exec "$PG" psql -U postgres -v ON_ERROR_STOP=1 -c "revoke usage on schema sfc_private from authenticated;"
if docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 < "$ROOT/sql/sfc-usage-rpc-candidate.sql" >/dev/null 2>&1; then
  echo "FAIL_PG17_A1: preflight should refuse missing sfc_private USAGE"; exit 1
fi
echo "PASS_PG17_A1: preflight refused missing sfc_private USAGE"
docker exec "$PG" psql -U postgres -v ON_ERROR_STOP=1 -c "grant usage on schema sfc_private to authenticated;"

# A2. Preflight refuses install when authenticated lacks is_superadmin() EXECUTE
docker exec "$PG" psql -U postgres -v ON_ERROR_STOP=1 -c "revoke execute on function sfc_private.is_superadmin() from authenticated;"
if docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 < "$ROOT/sql/sfc-usage-rpc-candidate.sql" >/dev/null 2>&1; then
  echo "FAIL_PG17_A2: preflight should refuse missing is_superadmin EXECUTE"; exit 1
fi
echo "PASS_PG17_A2: preflight refused missing is_superadmin() EXECUTE"
docker exec "$PG" psql -U postgres -v ON_ERROR_STOP=1 -c "grant execute on function sfc_private.is_superadmin() to authenticated;"

# A3. Clean install under production-identical DEFAULT PRIVILEGES + explicit ACL & effective privilege verification
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 < "$ROOT/sql/sfc-usage-rpc-candidate.sql"
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 <<'SQL'
do $$
declare
  pub_acl text;
  priv_acl text;
  unexpected_cnt int;
begin
  select proacl::text into pub_acl from pg_proc where oid = 'public.sfc_db_usage_bytes()'::regprocedure;
  select proacl::text into priv_acl from pg_proc where oid = 'sfc_private.db_cluster_size_bytes()'::regprocedure;

  -- Explicit ACL must contain ONLY owner(postgres) and authenticated (never PUBLIC/anon/service_role)
  select count(*) into unexpected_cnt
  from pg_proc p, lateral aclexplode(p.proacl) a
  where p.oid in ('public.sfc_db_usage_bytes()'::regprocedure, 'sfc_private.db_cluster_size_bytes()'::regprocedure)
    and a.grantee not in (p.proowner, 'authenticated'::regrole);

  if unexpected_cnt <> 0 then
    raise exception 'unexpected explicit ACL entries found: % (pub=%, priv=%)', unexpected_cnt, pub_acl, priv_acl;
  end if;

  -- Effective privileges check (distinguishing explicit ACL vs role membership)
  if has_function_privilege('anon', 'public.sfc_db_usage_bytes()', 'EXECUTE')
     or has_function_privilege('service_role', 'public.sfc_db_usage_bytes()', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.sfc_db_usage_bytes()', 'EXECUTE')
     or has_function_privilege('anon', 'sfc_private.db_cluster_size_bytes()', 'EXECUTE')
     or has_function_privilege('service_role', 'sfc_private.db_cluster_size_bytes()', 'EXECUTE')
     or not has_function_privilege('authenticated', 'sfc_private.db_cluster_size_bytes()', 'EXECUTE') then
    raise exception 'effective EXECUTE privilege mismatch (pub=%, priv=%)', pub_acl, priv_acl;
  end if;

  raise notice 'PASS_PG17_A3: installed under production DEFAULT PRIVILEGES; explicit ACL pub=% priv=% (anon=false, service_role=false, authenticated=true)', pub_acl, priv_acl;
end;
$$;
SQL

# A4. Collision refusal (existing function is never silently overwritten)
if docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 < "$ROOT/sql/sfc-usage-rpc-candidate.sql" >/dev/null 2>&1; then
  echo "FAIL_PG17_A4: should refuse overwriting existing function"; exit 1
fi
echo "PASS_PG17_A4: existing function collision refused"

# A4b. Unexpected custom default privilege role causes fail-closed install abort & clean rollback
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 <<'SQL'
begin;
drop function public.sfc_db_usage_bytes();
drop function sfc_private.db_cluster_size_bytes();
commit;
create role rogue_default_role nologin noinherit;
alter default privileges for role postgres in schema public grant execute on functions to rogue_default_role;
SQL
if docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 < "$ROOT/sql/sfc-usage-rpc-candidate.sql" >/dev/null 2>&1; then
  echo "FAIL_PG17_A4b: install should abort when unexpected explicit ACL remains"; exit 1
fi
# Confirm transaction rolled back cleanly (neither function exists)
LEFTOVER="$(docker exec "$PG" psql -U postgres -tAc "select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where (n.nspname='public' and p.proname='sfc_db_usage_bytes') or (n.nspname='sfc_private' and p.proname='db_cluster_size_bytes');")"
if [ "$LEFTOVER" != "0" ]; then
  echo "FAIL_PG17_A4b: aborted install left behind functions (count=$LEFTOVER)"; exit 1
fi
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 <<'SQL'
alter default privileges for role postgres in schema public revoke execute on functions from rogue_default_role;
drop role rogue_default_role;
SQL
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 < "$ROOT/sql/sfc-usage-rpc-candidate.sql" >/dev/null
echo "PASS_PG17_A4b: unexpected explicit ACL (rogue_default_role) aborted install fail-closed and rolled back cleanly"

# A5. SQL-level security & edge cases (restricted_db 42501, anon/service_role denied, NULL uid/malformed exp/expired exp)
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 <<'SQL'
do $$
declare
  dummy bigint;
  fake_uid uuid := '11111111-1111-4111-8111-111111111111';
  fake_sid uuid := '22222222-2222-4222-8222-222222222222';
begin
  execute 'set local role authenticated';
  begin
    select pg_catalog.sum(pg_catalog.pg_database_size(oid))::bigint into dummy from pg_catalog.pg_database;
    raise exception 'expected 42501 on restricted_db';
  exception when sqlstate '42501' then null; end;

  reset role;
  execute 'set local role anon';
  begin
    perform public.sfc_db_usage_bytes();
    raise exception 'expected 42501 for anon';
  exception when sqlstate '42501' then null; end;

  reset role;
  execute 'set local role service_role';
  begin
    perform public.sfc_db_usage_bytes();
    raise exception 'expected 42501 for service_role on public wrapper';
  exception when sqlstate '42501' then null; end;
  begin
    perform sfc_private.db_cluster_size_bytes();
    raise exception 'expected 42501 for service_role on private helper';
  exception when sqlstate '42501' then null; end;

  reset role;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '{}', true);
  begin
    perform public.sfc_db_usage_bytes();
    raise exception 'expected 42501 for null uid';
  exception when sqlstate '42501' then null; end;

  perform set_config('request.jwt.claim.sub', fake_uid::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', fake_uid, 'exp', 'not-a-number', 'session_id', fake_sid)::text, true);
  begin
    perform sfc_private.db_cluster_size_bytes();
    raise exception 'expected 42501 for malformed exp';
  exception when sqlstate '42501' then null; end;

  perform set_config('request.jwt.claims', jsonb_build_object('sub', fake_uid, 'exp', 1000, 'session_id', fake_sid)::text, true);
  begin
    perform sfc_private.db_cluster_size_bytes();
    raise exception 'expected 42501 for expired exp';
  exception when sqlstate '42501' then null; end;

  reset role;
  raise notice 'PASS_PG17_A5: SQL-level restricted_db/anon/service_role/null/malformed-exp/private-helper checks passed';
end;
$$;
SQL

# A6. NULL is_superadmin() return denied fail-closed
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 <<'SQL'
begin;
create or replace function sfc_private.is_superadmin() returns boolean language sql stable as $$ select null::boolean; $$;
do $$
begin
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  perform set_config('request.jwt.claims', '{"exp":9999999999,"session_id":"22222222-2222-4222-8222-222222222222"}', true);
  begin
    perform public.sfc_db_usage_bytes();
    raise exception 'expected 42501 for null is_superadmin';
  exception when sqlstate '42501' then null; end;
  reset role;
  raise notice 'PASS_PG17_A6: NULL is_superadmin() fail-closed verified';
end;
$$;
rollback;
SQL

# A7. Non-destructive rollback & verification that existing schema/function/default ACLs are 100% unchanged
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 <<'SQL'
begin;
drop function public.sfc_db_usage_bytes();
drop function sfc_private.db_cluster_size_bytes();
commit;
SQL
AFTER_ROLLBACK_ACL="$(docker exec "$PG" psql -U postgres -tAc "
  select 'nsp:' || nspname || '=' || coalesce(nspacl::text,'<null>')
  from pg_namespace where nspname in ('public','sfc_private')
  union all
  select 'fn:sfc_private.is_superadmin=' || coalesce(proacl::text,'<null>')
  from pg_proc where oid = 'sfc_private.is_superadmin()'::regprocedure
  union all
  select 'defacl:' || n.nspname || ':' || d.defaclobjtype::text || '=' || coalesce(d.defaclacl::text,'<null>')
  from pg_default_acl d join pg_namespace n on n.oid = d.defaclnamespace
  where n.nspname in ('public','sfc_private')
  order by 1;
")"
if [ "$BASELINE_ACL" != "$AFTER_ROLLBACK_ACL" ]; then
  echo "FAIL_PG17_A7: existing schema/function/default ACL mutated after install+rollback"; exit 1
fi
echo "PASS_PG17_A7: rollback succeeded and existing schema/function/default ACLs remained 100% unchanged"

# A8. Clean reinstall after rollback + post-install baseline invariance
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 < "$ROOT/sql/sfc-usage-rpc-candidate.sql" >/dev/null
AFTER_REINSTALL_ACL="$(docker exec "$PG" psql -U postgres -tAc "
  select 'nsp:' || nspname || '=' || coalesce(nspacl::text,'<null>')
  from pg_namespace where nspname in ('public','sfc_private')
  union all
  select 'fn:sfc_private.is_superadmin=' || coalesce(proacl::text,'<null>')
  from pg_proc where oid = 'sfc_private.is_superadmin()'::regprocedure
  union all
  select 'defacl:' || n.nspname || ':' || d.defaclobjtype::text || '=' || coalesce(d.defaclacl::text,'<null>')
  from pg_default_acl d join pg_namespace n on n.oid = d.defaclnamespace
  where n.nspname in ('public','sfc_private')
  order by 1;
")"
if [ "$BASELINE_ACL" != "$AFTER_REINSTALL_ACL" ]; then
  echo "FAIL_PG17_A8: existing schema/function/default ACL mutated after reinstall"; exit 1
fi
echo "PASS_PG17_A8: clean reinstall after rollback succeeded with existing ACLs unchanged"

# A9. Non-privileged function owner lacking CONNECT on restricted_db fails closed (never returns partial sum)
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 <<'SQL'
begin;
create role weak_owner nologin noinherit;
grant usage on schema auth, sfc_private, public to weak_owner;
grant select on auth.sessions to weak_owner;
grant execute on function auth.uid(), auth.jwt(), sfc_private.is_superadmin() to weak_owner;
alter function sfc_private.db_cluster_size_bytes() owner to weak_owner;
insert into auth.users(id, instance_id, aud, role, email, created_at, updated_at)
values ('33333333-3333-4333-8333-333333333333', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'weak-test@example.invalid', now(), now());
insert into auth.sessions(id, user_id, created_at, updated_at)
values ('44444444-4444-4444-8444-444444444444', '33333333-3333-4333-8333-333333333333', now(), now());
insert into public.cms_admins(user_id, email)
values ('33333333-3333-4333-8333-333333333333', 'weak-test@example.invalid');
do $$
begin
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', jsonb_build_object('sub', '33333333-3333-4333-8333-333333333333', 'exp', extract(epoch from now())::bigint + 3600, 'session_id', '44444444-4444-4444-8444-444444444444')::text, true);
  begin
    perform public.sfc_db_usage_bytes();
    raise exception 'expected 42501 when weak_owner lacks CONNECT on restricted_db';
  exception when sqlstate '42501' then null; end;
  reset role;
  raise notice 'PASS_PG17_A9: weak_owner without restricted_db CONNECT failed closed (42501)';
end;
$$;
rollback;
SQL

# 3. Boot real PostgREST bound strictly to 127.0.0.1, exposing ONLY public schema
docker run -d --name "$PGRST" --network "$NET" -p "127.0.0.1:${REST_PORT}:3000" \
  -e PGRST_DB_URI="postgres://authenticator:${AUTHENTICATOR_PASS}@${PG}:5432/postgres" \
  -e PGRST_DB_SCHEMAS="public" \
  -e PGRST_DB_ANON_ROLE="anon" \
  -e PGRST_JWT_SECRET="$JWT_SECRET" \
  "$PGRST_IMAGE" >/dev/null

wait_until "postgrest" "$READY_TIMEOUT" curl -sf "http://127.0.0.1:${REST_PORT}/"
PGRST_VER="$(curl -sI "http://127.0.0.1:${REST_PORT}/" | tr -d '\r' | awk -F': ' 'tolower($1)=="server"{print $2}')"
echo "PGRST_RUNTIME_SERVER: ${PGRST_VER:-unknown}"

echo "=== PART B: REAL SIGNED LOCAL JWT (GoTrue + PostgREST + PG17.12) STRICT 6-CASE + STATE-TRANSITION TESTS ==="
PG_CONTAINER="$PG" AUTH_PORT="$AUTH_PORT" REST_PORT="$REST_PORT" JWT_SECRET="$JWT_SECRET" \
SYNTH_USER_PASS="$SYNTH_USER_PASS" EVIDENCE_FILE="$EVIDENCE_FILE" ROOT="$ROOT" \
node --input-type=module - <<'NODE'
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { execFileSync, execSync } from 'node:child_process';

const AUTH_URL = `http://127.0.0.1:${process.env.AUTH_PORT}`;
const REST_URL = `http://127.0.0.1:${process.env.REST_PORT}`;
const SECRET = process.env.JWT_SECRET;
const PASS = process.env.SYNTH_USER_PASS;
const EVIDENCE_FILE = process.env.EVIDENCE_FILE;
const PG = process.env.PG_CONTAINER;
const ROOT = process.env.ROOT;

const b64url = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');
const signJwt = payload => {
  const h = b64url({ alg: 'HS256', typ: 'JWT' });
  const b = b64url(payload);
  const s = crypto.createHmac('sha256', SECRET).update(`${h}.${b}`).digest('base64url');
  return `${h}.${b}.${s}`;
};
const decodeClaims = jwt => JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString('utf8'));

async function signup(email) {
  const res = await fetch(`${AUTH_URL}/signup`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASS }),
    redirect: 'manual',
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json();
  assert.equal(res.status, 200, `signup failed with HTTP ${res.status}`);
  return data;
}
async function login(email) {
  const res = await fetch(`${AUTH_URL}/token?grant_type=password`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASS }),
    redirect: 'manual',
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json();
  assert.equal(res.status, 200, `login failed with HTTP ${res.status}`);
  return data;
}

// Create 3 isolated synthetic users via real GoTrue
const adminUser = await signup('synthetic-admin@example.invalid');
const nonAdminUser = await signup('synthetic-user@example.invalid');
const revocableUser = await signup('synthetic-revoke@example.invalid');

// Promote active admin and revocable admin into public.cms_admins
execSync(`docker exec ${PG} psql -U postgres -v ON_ERROR_STOP=1 -c "insert into public.cms_admins(user_id, email) values ('${adminUser.user.id}', 'synthetic-admin@example.invalid'), ('${revocableUser.user.id}', 'synthetic-revoke@example.invalid');"`, { stdio: 'inherit' });

// Step B1 (Case 4 pre-state): Prove SAME JWT returns HTTP 200 BEFORE revocation
const revokedJwt = revocableUser.access_token;
execFileSync('node', [`${ROOT}/scripts/verify-usage-rpc-jwt.mjs`, '--record-pre-state', 'revoke', '--evidence-file', EVIDENCE_FILE], {
  stdio: 'inherit',
  env: { ...process.env, SFC_RPC_REST_URL: REST_URL, SFC_RPC_REVOKED_JWT: revokedJwt },
});
// Now revoke ONLY the revocableUser row from public.cms_admins while its session remains active
execSync(`docker exec ${PG} psql -U postgres -v ON_ERROR_STOP=1 -c "delete from public.cms_admins where user_id='${revocableUser.user.id}';"`, { stdio: 'inherit' });

// Step B2 (Case 6 pre-state): Capture 2nd real session for active admin, prove SAME JWT returns HTTP 200 BEFORE logout
const logoutSession = await login('synthetic-admin@example.invalid');
const loggedOutJwt = logoutSession.access_token;
const loggedOutClaims = decodeClaims(loggedOutJwt);
execFileSync('node', [`${ROOT}/scripts/verify-usage-rpc-jwt.mjs`, '--record-pre-state', 'logout', '--evidence-file', EVIDENCE_FILE], {
  stdio: 'inherit',
  env: { ...process.env, SFC_RPC_REST_URL: REST_URL, SFC_RPC_LOGGED_OUT_JWT: loggedOutJwt },
});
// Now call real GoTrue POST /logout?scope=local to delete ONLY that session row
const logoutRes = await fetch(`${AUTH_URL}/logout?scope=local`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${loggedOutJwt}` },
  redirect: 'manual',
  signal: AbortSignal.timeout(10000),
});
assert.equal(logoutRes.status, 204, `GoTrue logout expected 204, got ${logoutRes.status}`);
const remainingSessionCount = execSync(`docker exec ${PG} psql -U postgres -tAc "select count(*) from auth.sessions where id='${loggedOutClaims.session_id}';"`).toString().trim();
assert.equal(remainingSessionCount, '0', 'Expected auth.sessions row to be deleted by POST /logout?scope=local');
console.log('PASS_SESSION_ROW_DELETED_BY_LOGOUT: auth.sessions row count=0 while admin row preserved');

// Step B3 (Case 5): Local synthetic HS256-signed expired JWT derived from real admin claims (distinct from hosted auth_issued)
const adminClaims = decodeClaims(adminUser.access_token);
const expiredJwt = signJwt({ ...adminClaims, exp: Math.floor(Date.now() / 1000) - 60 });

// Direct PostgreSQL cluster byte sum for cross-check
const directBytes = execSync(`docker exec ${PG} psql -U postgres -tAc "select sum(pg_database_size(oid))::bigint from pg_database;"`).toString().trim();

// Invoke reusable verifier in STRICT mode across all 6 cases + private schema + direct SQL + auth /user checks!
execFileSync('node', [`${ROOT}/scripts/verify-usage-rpc-jwt.mjs`, '--evidence-file', EVIDENCE_FILE], {
  stdio: 'inherit',
  env: {
    ...process.env,
    SFC_RPC_REST_URL: REST_URL,
    SFC_RPC_AUTH_URL: AUTH_URL,
    SFC_RPC_ADMIN_JWT: adminUser.access_token,
    SFC_RPC_NONADMIN_JWT: nonAdminUser.access_token,
    SFC_RPC_REVOKED_JWT: revokedJwt,
    SFC_RPC_EXPIRED_JWT: expiredJwt,
    SFC_RPC_EXPIRED_PROVENANCE: 'local_synthetic_hs256',
    SFC_RPC_LOGGED_OUT_JWT: loggedOutJwt,
    SFC_RPC_DIRECT_BYTES: directBytes,
  }
});

// Extra HTTP edge cases: stolen/other-user session_id, missing session_id, nonexistent session_id
const otherClaims = decodeClaims(nonAdminUser.access_token);
for (const [label, payload] of [
  ['other_user_session', { ...adminClaims, session_id: otherClaims.session_id }],
  ['missing_session_id', (({ session_id: _, ...rest }) => rest)(adminClaims)],
  ['nonexistent_session_id', { ...adminClaims, session_id: '99999999-9999-4999-8999-999999999999' }],
]) {
  const res = await fetch(`${REST_URL}/rpc/sfc_db_usage_bytes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${signJwt(payload)}` },
    body: '{}',
    redirect: 'manual',
    signal: AbortSignal.timeout(10000),
  });
  const body = await res.json();
  assert.equal(res.status, 403, `${label} expected 403, got ${res.status}`);
  assert.equal(body.code, '42501', `${label} expected 42501, got ${body.code}`);
  console.log(`PASS_JWT_EDGE_${label}: HTTP ${res.status} code=${body.code} message=${body.message}`);
}

// Verify PostgREST returns 404 PGRST202 after rollback + NOTIFY pgrst, 'reload schema'
execSync(`docker exec ${PG} psql -U postgres -v ON_ERROR_STOP=1 -c "begin; drop function public.sfc_db_usage_bytes(); drop function sfc_private.db_cluster_size_bytes(); commit; notify pgrst, 'reload schema';"`, { stdio: 'inherit' });
await new Promise(r => setTimeout(r, 600));
const postRollback = await fetch(`${REST_URL}/rpc/sfc_db_usage_bytes`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminUser.access_token}` },
  body: '{}',
  redirect: 'manual',
  signal: AbortSignal.timeout(10000),
});
const postRollbackJson = await postRollback.json();
assert.equal(postRollback.status, 404, `post-rollback expected 404, got ${postRollback.status}`);
assert.equal(postRollbackJson.code, 'PGRST202', `post-rollback expected PGRST202, got ${postRollbackJson.code}`);
console.log(`PASS_POST_ROLLBACK_SCHEMA_CACHE: HTTP ${postRollback.status} code=${postRollbackJson.code}`);
NODE
