#!/usr/bin/env bash
# Ephemeral local Docker verifier for sql/sfc-usage-rpc-candidate.sql:
#   Part A: Isolated PostgreSQL 17 SQL role, edge-case, preflight, collision, rollback, reinstall tests
#   Part B: Real GoTrue v2.164.0 (54 real auth migrations + HS256-signed JWTs + POST /logout)
#           + PostgREST v12.2.3 (public-only schema exposure) 6-case HTTP verification
#
# Completely isolated from production Supabase. Never reads or writes live data.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NET="sfc-rpc-local-net-$$"
PG="sfc-rpc-local-pg-$$"
AUTH="sfc-rpc-local-gotrue-$$"
PGRST="sfc-rpc-local-pgrst-$$"
JWT_SECRET="synthetic-local-test-secret-key-at-least-32-chars-0123456789"
AUTH_PORT="${SFC_LOCAL_AUTH_PORT:-19999}"
REST_PORT="${SFC_LOCAL_REST_PORT:-13000}"

cleanup() {
  docker rm -f "$PGRST" "$AUTH" "$PG" >/dev/null 2>&1 || true
  docker network rm "$NET" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker network create "$NET" >/dev/null

docker run -d --name "$PG" --network "$NET" \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=postgres \
  postgres:17-alpine >/dev/null

for _ in $(seq 1 30); do
  if docker exec "$PG" pg_isready -U postgres >/dev/null 2>&1; then break; fi
  sleep 1
done
echo "PG_VERSION: $(docker exec "$PG" psql -U postgres -tAc 'select version()')"

# 1. Bootstrap Supabase-compatible roles, restricted second database, auth schema & minimal CMS table
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 <<'SQL'
create database restricted_db;
revoke connect on database restricted_db from public;

create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
create role authenticator noinherit login password 'authenticator_pass';
grant anon, authenticated, service_role to authenticator;

create role supabase_auth_admin noinherit login password 'auth_admin_pass' createrole superuser;
create schema if not exists auth authorization supabase_auth_admin;
grant usage on schema auth to postgres, authenticated, anon, service_role;
alter role supabase_auth_admin set search_path = auth, public;

create schema if not exists sfc_private;
grant usage on schema sfc_private to authenticated;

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
revoke all on function sfc_private.is_superadmin() from public, anon;
grant execute on function sfc_private.is_superadmin() to authenticated;

create policy "SFC superadmins list" on public.cms_admins for select
to authenticated using ((select sfc_private.is_superadmin()));
SQL

# 2. Boot real GoTrue v2.164.0 to run all real auth migrations (auth.users, auth.sessions)
docker run -d --name "$AUTH" --network "$NET" -p "${AUTH_PORT}:9999" \
  -e GOTRUE_API_HOST=0.0.0.0 \
  -e GOTRUE_API_PORT=9999 \
  -e API_EXTERNAL_URL="http://127.0.0.1:${AUTH_PORT}" \
  -e GOTRUE_SITE_URL="http://127.0.0.1:${AUTH_PORT}" \
  -e GOTRUE_DB_DRIVER=postgres \
  -e GOTRUE_DB_DATABASE_URL="postgres://supabase_auth_admin:auth_admin_pass@${PG}:5432/postgres?search_path=auth" \
  -e GOTRUE_JWT_SECRET="$JWT_SECRET" \
  -e GOTRUE_JWT_EXP=3600 \
  -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated \
  -e GOTRUE_DISABLE_SIGNUP=false \
  -e GOTRUE_MAILER_AUTOCONFIRM=true \
  supabase/gotrue:v2.164.0 >/dev/null

for _ in $(seq 1 30); do
  if curl -sf "http://127.0.0.1:${AUTH_PORT}/health" >/dev/null 2>&1; then break; fi
  sleep 1
done
echo "GOTRUE_HEALTH: $(curl -s "http://127.0.0.1:${AUTH_PORT}/health")"

# Ensure postgres can read auth.sessions (matching hosted Supabase postgres role)
docker exec "$PG" psql -U postgres -v ON_ERROR_STOP=1 -c "grant select on auth.sessions, auth.users to postgres;"

echo "=== PART A: ISOLATED POSTGRESQL 17 SQL CONTRACT & EDGE-CASE TESTS ==="

# A1. Preflight refuses install when authenticated lacks sfc_private USAGE
docker exec "$PG" psql -U postgres -v ON_ERROR_STOP=1 -c "revoke usage on schema sfc_private from authenticated;"
if docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 < "$ROOT/sql/sfc-usage-rpc-candidate.sql" >/dev/null 2>&1; then
  echo "FAIL_PG17: preflight should refuse missing sfc_private USAGE"; exit 1
fi
echo "PASS_PG17_A1: preflight refused missing sfc_private USAGE"
docker exec "$PG" psql -U postgres -v ON_ERROR_STOP=1 -c "grant usage on schema sfc_private to authenticated;"

# A2. Preflight refuses install when authenticated lacks is_superadmin() EXECUTE
docker exec "$PG" psql -U postgres -v ON_ERROR_STOP=1 -c "revoke execute on function sfc_private.is_superadmin() from authenticated;"
if docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 < "$ROOT/sql/sfc-usage-rpc-candidate.sql" >/dev/null 2>&1; then
  echo "FAIL_PG17: preflight should refuse missing is_superadmin EXECUTE"; exit 1
fi
echo "PASS_PG17_A2: preflight refused missing is_superadmin() EXECUTE"
docker exec "$PG" psql -U postgres -v ON_ERROR_STOP=1 -c "grant execute on function sfc_private.is_superadmin() to authenticated;"

# A3. Clean install
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 < "$ROOT/sql/sfc-usage-rpc-candidate.sql"
echo "PASS_PG17_A3: clean install succeeded"

# A4. Collision refusal (existing function is never silently overwritten)
if docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 < "$ROOT/sql/sfc-usage-rpc-candidate.sql" >/dev/null 2>&1; then
  echo "FAIL_PG17: should refuse overwriting existing function"; exit 1
fi
echo "PASS_PG17_A4: existing function collision refused"

# A5. SQL-level security & edge cases (direct restricted_db 42501, anon denied, NULL uid/admin/exp/session, malformed exp, private helper direct call)
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 <<'SQL'
do $$
declare
  dummy bigint;
  fake_uid uuid := '11111111-1111-4111-8111-111111111111';
  fake_sid uuid := '22222222-2222-4222-8222-222222222222';
begin
  -- Direct cluster query as authenticated fails with 42501 on restricted_db
  execute 'set local role authenticated';
  begin
    select pg_catalog.sum(pg_catalog.pg_database_size(oid))::bigint into dummy from pg_catalog.pg_database;
    raise exception 'expected 42501 on restricted_db';
  exception when sqlstate '42501' then null; end;

  -- Direct anon call denied
  reset role;
  execute 'set local role anon';
  begin
    perform public.sfc_db_usage_bytes();
    raise exception 'expected 42501 for anon';
  exception when sqlstate '42501' then null; end;

  -- Authenticated with NULL uid denied
  reset role;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '{}', true);
  begin
    perform public.sfc_db_usage_bytes();
    raise exception 'expected 42501 for null uid';
  exception when sqlstate '42501' then null; end;

  -- Direct private helper call with non-numeric exp denied
  perform set_config('request.jwt.claim.sub', fake_uid::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', fake_uid, 'exp', 'not-a-number', 'session_id', fake_sid)::text, true);
  begin
    perform sfc_private.db_cluster_size_bytes();
    raise exception 'expected 42501 for malformed exp';
  exception when sqlstate '42501' then null; end;

  -- Direct private helper call with expired exp denied even for admin-shaped claims
  perform set_config('request.jwt.claims', jsonb_build_object('sub', fake_uid, 'exp', 1000, 'session_id', fake_sid)::text, true);
  begin
    perform sfc_private.db_cluster_size_bytes();
    raise exception 'expected 42501 for expired exp';
  exception when sqlstate '42501' then null; end;

  reset role;
  raise notice 'PASS_PG17_A5: SQL-level restricted_db/anon/null/malformed-exp/private-helper checks passed';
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

# A7. Rollback & clean reinstall
docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 <<'SQL'
begin;
drop function public.sfc_db_usage_bytes();
drop function sfc_private.db_cluster_size_bytes();
commit;
SQL
echo "PASS_PG17_A7: rollback succeeded without touching shared schema or grants"

docker exec -i "$PG" psql -U postgres -v ON_ERROR_STOP=1 < "$ROOT/sql/sfc-usage-rpc-candidate.sql"
echo "PASS_PG17_A8: clean reinstall after rollback succeeded"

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

# 3. Boot real PostgREST v12.2.3 exposing ONLY public schema
docker run -d --name "$PGRST" --network "$NET" -p "${REST_PORT}:3000" \
  -e PGRST_DB_URI="postgres://authenticator:authenticator_pass@${PG}:5432/postgres" \
  -e PGRST_DB_SCHEMAS="public" \
  -e PGRST_DB_ANON_ROLE="anon" \
  -e PGRST_JWT_SECRET="$JWT_SECRET" \
  postgrest/postgrest:v12.2.3 >/dev/null

for _ in $(seq 1 30); do
  if curl -sf "http://127.0.0.1:${REST_PORT}/" >/dev/null 2>&1; then break; fi
  sleep 1
done

echo "=== PART B: REAL SIGNED LOCAL JWT (GoTrue + PostgREST + PG17) 6-CASE + EDGE TESTS ==="
PG_CONTAINER="$PG" AUTH_PORT="$AUTH_PORT" REST_PORT="$REST_PORT" JWT_SECRET="$JWT_SECRET" ROOT="$ROOT" node --input-type=module - <<'NODE'
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { execFileSync, execSync } from 'node:child_process';

const AUTH_URL = `http://127.0.0.1:${process.env.AUTH_PORT}`;
const REST_URL = `http://127.0.0.1:${process.env.REST_PORT}`;
const SECRET = process.env.JWT_SECRET;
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

async function signup(email, password) {
  const res = await fetch(`${AUTH_URL}/signup`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  assert.equal(res.status, 200, `signup failed: ${JSON.stringify(data)}`);
  return data;
}
async function login(email, password) {
  const res = await fetch(`${AUTH_URL}/token?grant_type=password`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  assert.equal(res.status, 200, `login failed: ${JSON.stringify(data)}`);
  return data;
}

// Create 3 isolated synthetic users via real GoTrue: active admin, non-admin, revocable admin
const adminUser = await signup('synthetic-admin@example.invalid', 'SyntheticPass!123456');
const nonAdminUser = await signup('synthetic-user@example.invalid', 'SyntheticPass!123456');
const revocableUser = await signup('synthetic-revoke@example.invalid', 'SyntheticPass!123456');

// Promote active admin and revocable admin into public.cms_admins
execSync(`docker exec ${PG} psql -U postgres -v ON_ERROR_STOP=1 -c "insert into public.cms_admins(user_id, email) values ('${adminUser.user.id}', 'synthetic-admin@example.invalid'), ('${revocableUser.user.id}', 'synthetic-revoke@example.invalid');"`, { stdio: 'inherit' });

// Capture a second real session for active admin, then call real GoTrue POST /logout to delete that auth.sessions row!
const logoutSession = await login('synthetic-admin@example.invalid', 'SyntheticPass!123456');
const loggedOutJwt = logoutSession.access_token;
const logoutRes = await fetch(`${AUTH_URL}/logout?scope=local`, {
  method: 'POST', headers: { Authorization: `Bearer ${loggedOutJwt}` }
});
assert.equal(logoutRes.status, 204, `GoTrue logout expected 204, got ${logoutRes.status}`);

// Revoke revocableUser from public.cms_admins while its GoTrue JWT is still active & unexpired
const revokedJwt = revocableUser.access_token;
execSync(`docker exec ${PG} psql -U postgres -v ON_ERROR_STOP=1 -c "delete from public.cms_admins where user_id='${revocableUser.user.id}';"`, { stdio: 'inherit' });

// Create a properly HS256-signed expired JWT from real admin claims
const adminClaims = decodeClaims(adminUser.access_token);
const expiredJwt = signJwt({ ...adminClaims, exp: Math.floor(Date.now() / 1000) - 60 });

// Direct PostgreSQL cluster byte sum for cross-check
const directBytes = execSync(`docker exec ${PG} psql -U postgres -tAc "select sum(pg_database_size(oid))::bigint from pg_database;"`).toString().trim();

// Invoke reusable verifier scripts/verify-usage-rpc-jwt.mjs across all 6 cases!
execFileSync('node', [`${ROOT}/scripts/verify-usage-rpc-jwt.mjs`], {
  stdio: 'inherit',
  env: {
    ...process.env,
    SFC_RPC_REST_URL: REST_URL,
    SFC_RPC_ADMIN_JWT: adminUser.access_token,
    SFC_RPC_NONADMIN_JWT: nonAdminUser.access_token,
    SFC_RPC_REVOKED_JWT: revokedJwt,
    SFC_RPC_EXPIRED_JWT: expiredJwt,
    SFC_RPC_LOGGED_OUT_JWT: loggedOutJwt,
    SFC_RPC_DIRECT_BYTES: directBytes,
  }
});

// Extra HTTP edge cases: stolen/other-user session_id, missing session_id, nonexistent session_id, invalid exp
const otherClaims = decodeClaims(nonAdminUser.access_token);
for (const [label, payload] of [
  ['other_user_session', { ...adminClaims, session_id: otherClaims.session_id }],
  ['missing_session_id', (({ session_id: _, ...rest }) => rest)(adminClaims)],
  ['nonexistent_session_id', { ...adminClaims, session_id: '99999999-9999-4999-8999-999999999999' }],
]) {
  const res = await fetch(`${REST_URL}/rpc/sfc_db_usage_bytes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${signJwt(payload)}` },
    body: '{}'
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
  body: '{}'
});
const postRollbackJson = await postRollback.json();
assert.equal(postRollback.status, 404, `post-rollback expected 404, got ${postRollback.status}`);
assert.equal(postRollbackJson.code, 'PGRST202', `post-rollback expected PGRST202, got ${postRollbackJson.code}`);
console.log(`PASS_POST_ROLLBACK_SCHEMA_CACHE: HTTP ${postRollback.status} code=${postRollbackJson.code}`);
NODE
