#!/usr/bin/env node
/**
 * Reusable HTTP verifier for `public.sfc_db_usage_bytes()` RPC authorization.
 *
 * Supports:
 *   1. Local isolated Docker GoTrue + PostgREST stack (real HS256-signed JWTs)
 *   2. Production Supabase ONLY when explicitly invoked by an approved operator
 *      via environment variables (never hardcodes credentials, emails, or tokens).
 *
 * Required env vars:
 *   SFC_RPC_REST_URL       e.g. http://127.0.0.1:13000 or https://<ref>.supabase.co/rest/v1
 *   SFC_RPC_APIKEY         Optional publishable/anon key header (required for hosted Supabase)
 *
 * Optional env vars (run whichever cases are supplied; missing ones are reported NOT RUN):
 *   SFC_RPC_ADMIN_JWT      Valid active superadmin JWT (Case 3 + private-schema probe)
 *   SFC_RPC_NONADMIN_JWT   Valid authenticated non-admin JWT (Case 2)
 *   SFC_RPC_REVOKED_JWT    JWT of a revoked former admin (Case 4)
 *   SFC_RPC_EXPIRED_JWT    Signed expired JWT (Case 5)
 *   SFC_RPC_LOGGED_OUT_JWT Unexpired JWT captured before POST /logout (Case 6)
 *   SFC_RPC_DIRECT_BYTES   Optional direct SQL cluster byte sum for cross-check tolerance
 */
import assert from 'node:assert/strict';

const REST_URL = (process.env.SFC_RPC_REST_URL || '').replace(/\/+$/, '');
const APIKEY = process.env.SFC_RPC_APIKEY || '';

if (!REST_URL) {
  console.error('Usage: SFC_RPC_REST_URL=<url> [SFC_RPC_APIKEY=...] [SFC_RPC_*_JWT=...] node scripts/verify-usage-rpc-jwt.mjs');
  process.exit(2);
}

async function callRpc(path, token, extraHeaders = {}) {
  const headers = { 'Content-Type': 'application/json', ...extraHeaders };
  if (APIKEY) headers.apikey = APIKEY;
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${REST_URL}${path}`, { method: 'POST', headers, body: '{}' });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text };
}

function isDenied(res) {
  return [401, 403].includes(res.status) || res.json?.code === '42501';
}

const results = [];
function record(name, status, detail) {
  results.push({ name, status, detail });
  console.log(`${status} ${name}: ${detail}`);
}

// Case 1: Anonymous (no Bearer JWT)
{
  const res = await callRpc('/rpc/sfc_db_usage_bytes', null);
  assert.ok(isDenied(res), `Case 1 anon expected 401/403/42501, got ${res.status} ${res.json?.code || ''}`);
  record('case1_anonymous_denied', 'PASS', `HTTP ${res.status} code=${res.json?.code || 'none'}`);
}

// Case 2: Authenticated non-admin JWT
if (process.env.SFC_RPC_NONADMIN_JWT) {
  const res = await callRpc('/rpc/sfc_db_usage_bytes', process.env.SFC_RPC_NONADMIN_JWT);
  assert.equal(res.status, 403, `Case 2 expected 403, got ${res.status}`);
  assert.equal(res.json?.code, '42501', `Case 2 expected 42501, got ${res.json?.code}`);
  record('case2_nonadmin_denied', 'PASS', `HTTP ${res.status} code=${res.json.code}`);
} else {
  record('case2_nonadmin_denied', 'NOT_RUN', 'SFC_RPC_NONADMIN_JWT not provided');
}

// Case 3: Approved superadmin JWT + private schema isolation probe
if (process.env.SFC_RPC_ADMIN_JWT) {
  const res = await callRpc('/rpc/sfc_db_usage_bytes', process.env.SFC_RPC_ADMIN_JWT);
  assert.equal(res.status, 200, `Case 3 expected 200, got ${res.status} ${res.json?.code || ''}`);
  const val = typeof res.json === 'number' ? res.json : (typeof res.json === 'string' && /^\d+$/.test(res.json) ? Number(res.json) : NaN);
  assert.ok(Number.isSafeInteger(val) && val > 0, `Case 3 expected positive bigint, got ${res.text}`);
  let crossNote = '';
  if (process.env.SFC_RPC_DIRECT_BYTES) {
    const direct = Number(process.env.SFC_RPC_DIRECT_BYTES);
    const diff = Math.abs(val - direct);
    assert.ok(diff < 5 * 1000 * 1000, `RPC (${val}) vs direct SQL (${direct}) diff ${diff} exceeds 5 MB tolerance`);
    crossNote = ` (direct=${direct}, diff=${diff} B)`;
  }
  record('case3_superadmin_allowed', 'PASS', `HTTP 200 bytes=${val}${crossNote}`);

  const priv = await callRpc('/rpc/db_cluster_size_bytes', process.env.SFC_RPC_ADMIN_JWT, { 'Content-Profile': 'sfc_private' });
  assert.equal(priv.status, 406, `Private schema probe expected 406, got ${priv.status}`);
  assert.equal(priv.json?.code, 'PGRST106', `Private schema probe expected PGRST106, got ${priv.json?.code}`);
  record('extra_private_schema_unexposed', 'PASS', `HTTP ${priv.status} code=${priv.json.code}`);
} else {
  record('case3_superadmin_allowed', 'NOT_RUN', 'SFC_RPC_ADMIN_JWT not provided');
}

// Case 4: Revoked former admin JWT
if (process.env.SFC_RPC_REVOKED_JWT) {
  const res = await callRpc('/rpc/sfc_db_usage_bytes', process.env.SFC_RPC_REVOKED_JWT);
  assert.equal(res.status, 403, `Case 4 expected 403, got ${res.status}`);
  assert.equal(res.json?.code, '42501', `Case 4 expected 42501, got ${res.json?.code}`);
  record('case4_revoked_admin_denied', 'PASS', `HTTP ${res.status} code=${res.json.code}`);
} else {
  record('case4_revoked_admin_denied', 'NOT_RUN', 'SFC_RPC_REVOKED_JWT not provided');
}

// Case 5: Expired signed JWT
if (process.env.SFC_RPC_EXPIRED_JWT) {
  const res = await callRpc('/rpc/sfc_db_usage_bytes', process.env.SFC_RPC_EXPIRED_JWT);
  assert.ok(isDenied(res), `Case 5 expired expected 401/403/42501, got ${res.status} ${res.json?.code || ''}`);
  record('case5_expired_jwt_denied', 'PASS', `HTTP ${res.status} code=${res.json?.code || 'none'}`);
} else {
  record('case5_expired_jwt_denied', 'NOT_RUN', 'SFC_RPC_EXPIRED_JWT not provided');
}

// Case 6: Logged-out unexpired JWT reuse
if (process.env.SFC_RPC_LOGGED_OUT_JWT) {
  const res = await callRpc('/rpc/sfc_db_usage_bytes', process.env.SFC_RPC_LOGGED_OUT_JWT);
  assert.equal(res.status, 403, `Case 6 expected 403, got ${res.status}`);
  assert.equal(res.json?.code, '42501', `Case 6 expected 42501, got ${res.json?.code}`);
  record('case6_logged_out_jwt_denied', 'PASS', `HTTP ${res.status} code=${res.json.code}`);
} else {
  record('case6_logged_out_jwt_denied', 'NOT_RUN', 'SFC_RPC_LOGGED_OUT_JWT not provided');
}

const passed = results.filter(r => r.status === 'PASS').length;
const notRun = results.filter(r => r.status === 'NOT_RUN').length;
console.log(`SUMMARY: PASS=${passed}, NOT_RUN=${notRun}, TOTAL=${results.length}`);
