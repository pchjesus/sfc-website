#!/usr/bin/env bash
# Disposable fixtures only. No external database, API URL or credentials accepted.
set +x
set -euo pipefail
cd "$(dirname "$0")/.."
random_hex() { node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"; }
endpoint=${DOCKER_HOST:-$(docker context inspect --format '{{.Endpoints.docker.Host}}')}
[[ "$endpoint" == unix://* ]] || { echo 'Local Docker socket required'; exit 1; }
nonce=$(random_hex)
net="sfc-d4-$$-${nonce:0:12}"
pg="$net-pg"; auth="$net-auth"; rest="$net-rest"
pg_image=postgres:17.12-alpine
auth_image=supabase/gotrue:v2.164.0
rest_image=postgrest/postgrest:v12.2.3
cleanup() {
  local status=$?
  trap - EXIT INT TERM HUP
  docker rm -fv "$rest" "$auth" "$pg" >/dev/null 2>&1 || :
  docker network rm "$net" >/dev/null 2>&1 || :
  if ! containers=$(docker ps -a --filter "name=$net" -q) ||
     ! networks=$(docker network ls --filter "name=$net" -q) ||
     [[ -n "$containers$networks" ]]; then
    echo 'FAIL cleanup'; exit 1
  fi
  echo 'CLEANUP containers=0 networks=0'
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
trap 'exit 129' HUP
wait_ready() {
  local label=$1 end=$((SECONDS+30)); shift
  until timeout 2 "$@" >/dev/null 2>&1; do
    if [[ "$label" == gotrue ]] && ! docker inspect "$auth" >/dev/null 2>&1; then echo "FAIL auth startup"; exit 1; fi
    if (( SECONDS>=end )); then echo "FAIL readiness $label"; exit 1; fi
    sleep .25
  done
}
echo "CONFIGURED $pg_image $auth_image $rest_image"
docker network create "$net" >/dev/null
run=(docker run --rm -d --log-driver none --network "$net")
POSTGRES_PASSWORD=$(random_hex)
export POSTGRES_PASSWORD
"${run[@]}" --name "$pg" -e POSTGRES_PASSWORD "$pg_image" >/dev/null
unset POSTGRES_PASSWORD
wait_ready postgres docker exec "$pg" pg_isready -h 127.0.0.1 -U postgres
psql=(docker exec -i "$pg" psql -XqAt -v ON_ERROR_STOP=1 -U postgres)
version=$("${psql[@]}" -c 'show server_version_num')
echo "RUNTIME postgres $version"
[[ "$version" == 170012 && -z "$(docker port "$pg")" ]]
auth_pass=$(random_hex); rest_pass=$(random_hex)
# Passwords passed on stdin, never emitted by psql or stored in the repository.
"${psql[@]}" 2>/dev/null <<SQL
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create role authenticator noinherit login password '$rest_pass';
grant anon, authenticated to authenticator;
create role supabase_auth_admin login password '$auth_pass';
create schema auth authorization supabase_auth_admin;
alter role supabase_auth_admin set search_path=auth,public;
grant usage on schema auth to anon,authenticated;
create schema storage;
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create extension if not exists pgcrypto;
SQL
export GOTRUE_DB_DATABASE_URL="postgres://supabase_auth_admin:$auth_pass@$pg:5432/postgres?search_path=auth"
GOTRUE_JWT_SECRET=$(random_hex)
export GOTRUE_JWT_SECRET
"${run[@]}" --name "$auth" -p 127.0.0.1::9999 -e GOTRUE_API_HOST=0.0.0.0 -e GOTRUE_API_PORT=9999 \
  -e API_EXTERNAL_URL=http://127.0.0.1:9999 -e GOTRUE_SITE_URL=http://127.0.0.1:9999 \
  -e GOTRUE_DB_DRIVER=postgres -e GOTRUE_DB_DATABASE_URL -e GOTRUE_JWT_SECRET \
  -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated -e GOTRUE_MAILER_AUTOCONFIRM=true \
  -e GOTRUE_JWT_EXP=3600 -e GOTRUE_DISABLE_SIGNUP=false "$auth_image" >/dev/null
unset GOTRUE_DB_DATABASE_URL
auth_url="http://$(docker port "$auth" 9999/tcp)"
wait_ready gotrue curl --noproxy '*' -fsS "$auth_url/health"
"${psql[@]}" <<'SQL'
create or replace function auth.jwt() returns jsonb language sql stable as
'select nullif(current_setting(''request.jwt.claims'',true),'''')::jsonb';
create or replace function auth.uid() returns uuid language sql stable as
'select (auth.jwt()->>''sub'')::uuid';
SQL
for source in sql/sfc-{cms,roles-v1.4,integrated-2.0,usage-rpc-candidate}.sql; do
  "${psql[@]}" <"$source" >/dev/null 2>&1 || { echo "FAIL baseline $source"; exit 1; }
done
# Local defaults for new objects only. Never part of the deployment SQL.
"${psql[@]}" <<'SQL'
create role rogue_role;
alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
alter default privileges in schema public,sfc_private grant execute on functions to anon,authenticated,service_role;
SQL
export PGRST_DB_URI="postgres://authenticator:$rest_pass@$pg:5432/postgres" PGRST_JWT_SECRET="$GOTRUE_JWT_SECRET"
"${run[@]}" --name "$rest" -p 127.0.0.1::3000 -e PGRST_DB_URI -e PGRST_DB_SCHEMAS=public \
  -e PGRST_DB_ANON_ROLE=anon -e PGRST_JWT_SECRET "$rest_image" >/dev/null
unset PGRST_DB_URI PGRST_JWT_SECRET
rest_url="http://$(docker port "$rest" 3000/tcp)"
wait_ready postgrest curl --noproxy '*' -fsS "$rest_url/"
node scripts/verify-d4-local.mjs "$pg" "$auth_url" "$rest_url"
