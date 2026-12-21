#!/usr/bin/env node
/**
 * Reusable HTTP verifier for `public.sfc_db_usage_bytes()` RPC authorization.
 *
 * Modes:
 *   Default (strict): Requires all 6 JWT cases, private-schema isolation check,
 *     direct SQL byte cross-check, and pre-state transition evidence for Case 4
 *     (revoked admin) and Case 6 (logged-out session). Exits non-zero if any
 *     check is FAIL, NOT_RUN, or PARTIAL.
 *   --partial: Diagnostic mode allowing omitted tokens/evidence; still fails on
 *     any FAIL result and explicitly prints GATE=PARTIAL_NOT_ELIGIBLE.
 *   --record-pre-state <revoke|logout|expire>: Probes `public.sfc_db_usage_bytes()`
 *     with the supplied token BEFORE the state transition; revoke/logout require RPC
 *     HTTP 200 + positive bigint, expire requires Auth /user HTTP 200 (can be recorded
 *     before RPC installation). Writes ONLY SHA-256 digests + metadata (never raw JWTs)
 *     to `--evidence-file` (chmod 0600).
 *
 * Security invariants:
 *   - Never prints JWTs, API keys, passwords, or raw HTTP response bodies.
 *   - Disables HTTP redirects (`redirect: 'manual'`) so Bearer tokens cannot leak.
 *   - Enforces HTTPS for all non-loopback hosts and rejects credentials in URLs.
 *   - Applies finite per-request and total execution timeouts with no retry loops.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_CODE_RE = /^[A-Z0-9_]{2,24}$/i;
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

function parseArgs(argv) {
  const opts = { partial: false, recordPreState: null, evidenceFile: process.env.SFC_RPC_EVIDENCE_FILE || '', help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--partial') {
      opts.partial = true;
    } else if (a === '--help' || a === '-h') {
      opts.help = true;
    } else if (a === '--record-pre-state') {
      opts.recordPreState = argv[++i] || '';
      if (!['revoke', 'logout', 'expire'].includes(opts.recordPreState)) {
        throw new Error('Invalid --record-pre-state value (expected revoke|logout|expire)');
      }
    } else if (a === '--evidence-file') {
      opts.evidenceFile = argv[++i] || '';
      if (!opts.evidenceFile) throw new Error('--evidence-file requires a path');
    } else {
      throw new Error(`Unknown argument: ${a}`);
    }
  }
  return opts;
}

function printUsage() {
  console.log([
    'Usage:',
    '  node scripts/verify-usage-rpc-jwt.mjs [--partial] [--evidence-file <path>]',
    '  node scripts/verify-usage-rpc-jwt.mjs --record-pre-state <revoke|logout|expire> --evidence-file <path>',
    '',
    'Required env:',
    '  SFC_RPC_REST_URL           https://<ref>.supabase.co/rest/v1 (http allowed only for localhost/127.0.0.1)',
    '  SFC_RPC_APIKEY             Required for non-loopback hosts (publishable/anon key)',
    'Strict-mode required env:',
    '  SFC_RPC_NONADMIN_JWT       Authenticated non-admin unexpired JWT (Case 2)',
    '  SFC_RPC_ADMIN_JWT          Approved superadmin active-session JWT (Case 3 + sfc_private probe)',
    '  SFC_RPC_REVOKED_JWT        Same JWT recorded in pre_revoke, unexpired, after cms_admins delete (Case 4)',
    '  SFC_RPC_EXPIRED_JWT        Signed expired JWT with exp <= now (Case 5)',
    '  SFC_RPC_LOGGED_OUT_JWT     Same JWT recorded in pre_logout, unexpired, after POST /logout (Case 6)',
    '  SFC_RPC_DIRECT_BYTES       Direct PostgreSQL cluster byte sum (positive integer)',
    'Optional env:',
    '  SFC_RPC_AUTH_URL           Auth endpoint for /user session-state checks',
    '  SFC_RPC_EXPECTED_HOST      Enforce exact target hostname (e.g. nnoicikkennbihjdoivt.supabase.co)',
    '  SFC_RPC_EVIDENCE_FILE      Path to pre-state transition evidence JSON (digests only)',
    '  SFC_RPC_EXPIRED_PROVENANCE auth_issued | local_synthetic_hs256',
    '  SFC_RPC_TOLERANCE_BYTES    Cross-check byte tolerance (default 5000000)',
    '  SFC_RPC_TIMEOUT_MS         Per-request timeout ms (default 10000, range 50..30000)',
    '  SFC_RPC_TOTAL_TIMEOUT_MS   Total execution budget ms (default 60000, range 200..300000)',
  ].join('\n'));
}

function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function parseBoundInt(raw, fallback, min, max, label) {
  if (raw === undefined || raw === '') return fallback;
  if (!/^\d+$/.test(String(raw))) throw new Error(`${label} must be an integer`);
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n < min || n > max) {
    throw new Error(`${label} must be between ${min} and ${max}`);
  }
  return n;
}

function validateBaseUrl(rawUrl, label, expectedHost = '') {
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    throw new Error(`${label} is not a valid URL`);
  }
  if (u.username || u.password) {
    throw new Error(`${label} must not embed credentials`);
  }
  const isLoopback = LOOPBACK_HOSTS.has(u.hostname);
  if (!isLoopback && u.protocol !== 'https:') {
    throw new Error(`${label} must use https:// for non-loopback host (${u.hostname})`);
  }
  if (isLoopback && u.protocol !== 'http:' && u.protocol !== 'https:') {
    throw new Error(`${label} must use http:// or https://`);
  }
  if (expectedHost && u.hostname !== expectedHost) {
    throw new Error(`${label} host mismatch (expected ${expectedHost}, got ${u.hostname})`);
  }
  return { base: `${u.origin}${u.pathname.replace(/\/+$/, '')}`, host: u.hostname, isLoopback };
}

/**
 * Decodes JWT header & payload WITHOUT verifying the cryptographic signature.
 * Signature and active session state are always verified by Auth/PostgREST responses.
 */
function decodeJwtUnverified(token) {
  if (typeof token !== 'string') return { ok: false, reason: 'jwt_not_string' };
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some(p => !p || !/^[A-Za-z0-9_-]+$/.test(p))) {
    return { ok: false, reason: 'jwt_malformed_structure' };
  }
  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (!header || typeof header !== 'object' || !payload || typeof payload !== 'object') {
      return { ok: false, reason: 'jwt_non_object_json' };
    }
    return { ok: true, header, payload };
  } catch {
    return { ok: false, reason: 'jwt_base64_json_error' };
  }
}

function classifySafeReason(status, json, rawText) {
  const code = typeof json?.code === 'string' && SAFE_CODE_RE.test(json.code) ? json.code : 'none';
  const msg = `${typeof json?.message === 'string' ? json.message : ''} ${typeof json?.error_description === 'string' ? json.error_description : ''} ${typeof json?.hint === 'string' ? json.hint : ''} ${typeof rawText === 'string' && rawText.length < 240 ? rawText : ''}`.toLowerCase();

  if (status >= 300 && status < 400) return { code, reason: 'unexpected_redirect' };
  if (/invalid api key|no api key found/.test(msg)) return { code, reason: 'api_key_error' };
  if (/jwsinvalidsignature|invalid signature|compactdecodeerror|jws|signature verification/.test(msg)) {
    return { code, reason: 'invalid_jwt_signature' };
  }
  if (/jwt expired|token is expired/.test(msg)) return { code, reason: 'jwt_expired' };
  if (/active session required/.test(msg)) return { code, reason: 'active_session_required' };
  if (/superadmin access required/.test(msg)) return { code, reason: 'superadmin_access_required' };
  if (/permission denied/.test(msg)) return { code, reason: 'permission_denied' };
  if (code === 'PGRST106') return { code, reason: 'schema_not_exposed' };
  if (code === 'PGRST202' || code === '42883') return { code, reason: 'rpc_not_found' };
  if (code === 'PGRST301') return { code, reason: 'jwt_rejected' };
  if (code === '42501') return { code, reason: 'insufficient_privilege' };
  if (status === 200) return { code, reason: 'ok' };
  return { code, reason: `http_${status}` };
}

function loadEvidence(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return {};
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Evidence file must contain a JSON object');
  }
  return parsed;
}

function saveEvidence(filePath, data) {
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 });
  try { fs.chmodSync(filePath, 0o600); } catch {}
}

let opts;
try {
  opts = parseArgs(process.argv.slice(2));
} catch (err) {
  console.error(`CONFIG_ERROR: ${err.message}`);
  process.exit(2);
}

if (opts.help) {
  printUsage();
  process.exit(0);
}

let restTarget;
let authTarget = null;
let REQUEST_TIMEOUT_MS;
let TOTAL_TIMEOUT_MS;
let TOLERANCE_BYTES;
const APIKEY = process.env.SFC_RPC_APIKEY || '';
const EXPECTED_HOST = process.env.SFC_RPC_EXPECTED_HOST || '';

try {
  if (!process.env.SFC_RPC_REST_URL) throw new Error('SFC_RPC_REST_URL is required');
  restTarget = validateBaseUrl(process.env.SFC_RPC_REST_URL, 'SFC_RPC_REST_URL', EXPECTED_HOST);
  if (!restTarget.isLoopback && (!APIKEY || !EXPECTED_HOST)) {
    throw new Error('SFC_RPC_APIKEY and SFC_RPC_EXPECTED_HOST are required for non-loopback targets');
  }
  if (process.env.SFC_RPC_AUTH_URL) {
    authTarget = validateBaseUrl(process.env.SFC_RPC_AUTH_URL, 'SFC_RPC_AUTH_URL', EXPECTED_HOST);
    if (authTarget.isLoopback !== restTarget.isLoopback || (!restTarget.isLoopback && new URL(authTarget.base).origin !== new URL(restTarget.base).origin)) {
      throw new Error('Auth and REST must use the same hosted project or both be loopback');
    }
  }
  if (!restTarget.isLoopback && !opts.partial && !authTarget) throw new Error('SFC_RPC_AUTH_URL is required for hosted strict verification');
  REQUEST_TIMEOUT_MS = parseBoundInt(process.env.SFC_RPC_TIMEOUT_MS, 10000, 50, 30000, 'SFC_RPC_TIMEOUT_MS');
  TOTAL_TIMEOUT_MS = parseBoundInt(process.env.SFC_RPC_TOTAL_TIMEOUT_MS, 60000, 200, 300000, 'SFC_RPC_TOTAL_TIMEOUT_MS');
  TOLERANCE_BYTES = parseBoundInt(process.env.SFC_RPC_TOLERANCE_BYTES, 5000000, 0, 500000000, 'SFC_RPC_TOLERANCE_BYTES');
} catch (err) {
  console.error(`CONFIG_ERROR: ${err.message}`);
  process.exit(2);
}

const DEADLINE = Date.now() + TOTAL_TIMEOUT_MS;

async function safeFetch(url, { method = 'POST', token = null, extraHeaders = {}, body = undefined } = {}) {
  const remaining = DEADLINE - Date.now();
  if (remaining <= 0) {
    return { networkError: 'total_timeout_exceeded', status: 0, code: 'none', reason: 'total_timeout_exceeded', json: null };
  }
  const timeoutMs = Math.min(REQUEST_TIMEOUT_MS, remaining);
  const headers = { ...extraHeaders };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (APIKEY) headers.apikey = APIKEY;
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(url, {
      method,
      headers,
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status >= 300 && res.status < 400) {
      return { networkError: null, status: res.status, code: 'none', reason: 'unexpected_redirect', json: null };
    }
    const rawText = await res.text();
    let json = null;
    try { json = JSON.parse(rawText); } catch {}
    const { code, reason } = classifySafeReason(res.status, json, rawText);
    return { networkError: null, status: res.status, code, reason, json };
  } catch (err) {
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    return {
      networkError: isTimeout ? 'request_timeout' : 'network_error',
      status: 0,
      code: 'none',
      reason: isTimeout ? 'request_timeout' : 'network_error',
      json: null,
    };
  }
}

async function callRpc(path, token, extraHeaders = {}) {
  return safeFetch(`${restTarget.base}${path}`, { method: 'POST', token, extraHeaders, body: '{}' });
}

async function checkAuthUser(token) {
  if (!authTarget) return { checked: false };
  const res = await safeFetch(`${authTarget.base}/user`, { method: 'GET', token });
  if (res.networkError) return { checked: true, ok: false, status: 0, reason: res.networkError };
  const userId = typeof res.json?.id === 'string' ? res.json.id : null;
  return { checked: true, ok: res.status === 200 && UUID_RE.test(userId || ''), status: res.status, userId, reason: res.reason };
}

function parsePositiveBigIntJson(json) {
  if (typeof json === 'number' && Number.isSafeInteger(json) && json > 0) return json;
  if (typeof json === 'string' && /^[1-9]\d*$/.test(json)) {
    const n = Number(json);
    if (Number.isSafeInteger(n) && n > 0) return n;
  }
  return null;
}

// Sub-mode: record cryptographic pre-state transition evidence (no raw tokens stored!)
if (opts.recordPreState) {
  if (!opts.evidenceFile) {
    console.error('CONFIG_ERROR: --record-pre-state requires --evidence-file <path>');
    process.exit(2);
  }
  const envMap = {
    revoke: 'SFC_RPC_REVOKED_JWT',
    logout: 'SFC_RPC_LOGGED_OUT_JWT',
    expire: 'SFC_RPC_EXPIRED_JWT',
  };
  const envName = envMap[opts.recordPreState];
  const token = process.env[envName] || '';
  if (!token) {
    console.error(`CONFIG_ERROR: ${envName} is required for --record-pre-state ${opts.recordPreState}`);
    process.exit(2);
  }
  const decoded = decodeJwtUnverified(token);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!decoded.ok || !UUID_RE.test(decoded.payload.sub || '') || decoded.payload.role !== 'authenticated' || !UUID_RE.test(decoded.payload.session_id || '') || !Number.isSafeInteger(decoded.payload.exp) || decoded.payload.exp <= nowSec) {
    console.error(`FAIL pre_${opts.recordPreState}: token must be a structurally valid unexpired JWT before transition`);
    process.exit(1);
  }
  let bytes = null;
  let rpcStatus = null;
  let authStatus = null;
  if (opts.recordPreState === 'expire') {
    const check = await checkAuthUser(token);
    if (!check.checked || !check.ok || check.userId !== decoded.payload.sub) {
      console.error('FAIL pre_expire: Auth /user must verify the same unexpired token before natural expiry');
      process.exit(1);
    }
    authStatus = check.status;
  } else {
    const res = await callRpc('/rpc/sfc_db_usage_bytes', token);
    bytes = res.status === 200 ? parsePositiveBigIntJson(res.json) : null;
    if (res.networkError || res.status !== 200 || bytes === null) {
      console.error(`FAIL pre_${opts.recordPreState}: pre-transition RPC check failed (HTTP ${res.status} code=${res.code} reason=${res.reason})`);
      process.exit(1);
    }
    rpcStatus = res.status;
  }
  const existing = loadEvidence(opts.evidenceFile);
  existing[`pre_${opts.recordPreState}`] = {
    token_sha256: sha256Hex(token),
    sub_sha256: sha256Hex(decoded.payload.sub),
    session_id_sha256: decoded.payload.session_id ? sha256Hex(decoded.payload.session_id) : null,
    exp: decoded.payload.exp,
    target_base: restTarget.base,
    rpc_status: rpcStatus,
    auth_status: authStatus,
    bytes,
    recorded_at: new Date().toISOString(),
  };
  saveEvidence(opts.evidenceFile, existing);
  console.log(`PASS pre_${opts.recordPreState}_recorded: HTTP 200 ${opts.recordPreState === 'expire' ? 'auth_verified' : `bytes=${bytes}`} token_sha256=${existing[`pre_${opts.recordPreState}`].token_sha256.slice(0, 12)}...`);
  process.exit(0);
}

let evidence = {};
try {
  evidence = loadEvidence(opts.evidenceFile);
} catch (err) {
  console.error(`CONFIG_ERROR: failed to read evidence file (${err.message})`);
  process.exit(2);
}

const results = [];
function record(name, status, detail) {
  results.push({ name, status, detail });
  console.log(`${status} ${name}: ${detail}`);
}

const nowSec = Math.floor(Date.now() / 1000);
const adminToken = process.env.SFC_RPC_ADMIN_JWT || '';
const nonAdminToken = process.env.SFC_RPC_NONADMIN_JWT || '';
const revokedToken = process.env.SFC_RPC_REVOKED_JWT || '';
const expiredToken = process.env.SFC_RPC_EXPIRED_JWT || '';
const loggedOutToken = process.env.SFC_RPC_LOGGED_OUT_JWT || '';
const directBytesRaw = process.env.SFC_RPC_DIRECT_BYTES || '';
const expiredProvenance = process.env.SFC_RPC_EXPIRED_PROVENANCE || 'unspecified';

const adminDecoded = adminToken ? decodeJwtUnverified(adminToken) : null;
function matchesEvidence(pre, token, dec, kind) {
  if (!pre || !dec?.ok || pre.target_base !== restTarget.base || pre.token_sha256 !== sha256Hex(token) || pre.exp !== dec.payload.exp) return false;
  const at = Date.parse(pre.recorded_at || '') / 1000;
  if (!Number.isFinite(at) || at >= dec.payload.exp || at > Date.now()/1000) return false;
  if (pre.sub_sha256 !== sha256Hex(dec.payload.sub) || pre.session_id_sha256 !== sha256Hex(dec.payload.session_id)) return false;
  return kind === 'expire' ? pre.auth_status === 200 : pre.rpc_status === 200 && Number.isSafeInteger(pre.bytes) && pre.bytes > 0;
}

// Case 1: Anonymous (no Bearer JWT)
{
  const res = await callRpc('/rpc/sfc_db_usage_bytes', null);
  if (res.networkError) {
    record('case1_anonymous_denied', 'FAIL', `network=${res.networkError}`);
  } else if (res.reason === 'api_key_error') {
    record('case1_anonymous_denied', 'FAIL', `HTTP ${res.status} reason=api_key_error (invalid apikey is not an authz denial)`);
  } else if (res.reason === 'unexpected_redirect') {
    record('case1_anonymous_denied', 'FAIL', `HTTP ${res.status} reason=unexpected_redirect`);
  } else if (res.status === 404 || res.reason === 'rpc_not_found') {
    record('case1_anonymous_denied', 'FAIL', `HTTP ${res.status} code=${res.code} reason=rpc_not_found`);
  } else if ([401, 403].includes(res.status) && (res.code === '42501' || res.reason === 'permission_denied')) {
    record('case1_anonymous_denied', 'PASS', `HTTP ${res.status} code=${res.code} reason=${res.reason}`);
  } else {
    record('case1_anonymous_denied', 'FAIL', `HTTP ${res.status} code=${res.code} reason=${res.reason}`);
  }
}

// Case 2: Authenticated non-admin JWT
if (!nonAdminToken) {
  record('case2_nonadmin_denied', 'NOT_RUN', 'SFC_RPC_NONADMIN_JWT not provided');
} else {
  const dec = decodeJwtUnverified(nonAdminToken);
  if (!dec.ok) {
    record('case2_nonadmin_denied', 'FAIL', `claim_check=${dec.reason}`);
  } else if (!UUID_RE.test(dec.payload.sub || '') || dec.payload.role !== 'authenticated' || !UUID_RE.test(dec.payload.session_id || '')) {
    record('case2_nonadmin_denied', 'FAIL', 'claim_check=invalid_sub_role_or_session_id');
  } else if (typeof dec.payload.exp !== 'number' || dec.payload.exp <= nowSec) {
    record('case2_nonadmin_denied', 'FAIL', 'claim_check=nonadmin_jwt_already_expired');
  } else if (adminDecoded?.ok && dec.payload.sub === adminDecoded.payload.sub) {
    record('case2_nonadmin_denied', 'FAIL', 'claim_check=nonadmin_same_subject_as_admin');
  } else {
    const authCheck = await checkAuthUser(nonAdminToken);
    if (authCheck.checked && (!authCheck.ok || authCheck.userId !== dec.payload.sub)) {
      record('case2_nonadmin_denied', 'FAIL', `auth_user_check_failed HTTP ${authCheck.status} reason=${authCheck.reason}`);
    } else {
      const res = await callRpc('/rpc/sfc_db_usage_bytes', nonAdminToken);
      if (res.networkError) {
        record('case2_nonadmin_denied', 'FAIL', `network=${res.networkError}`);
      } else if (res.status === 403 && res.code === '42501') {
        record(
          'case2_nonadmin_denied',
          'PASS',
          `HTTP 403 code=42501 reason=${res.reason} claim_check=unverified_payload_ok auth_user=${authCheck.checked ? 'verified_200' : 'not_configured'}`
        );
      } else {
        record('case2_nonadmin_denied', 'FAIL', `expected HTTP 403/42501, got HTTP ${res.status} code=${res.code} reason=${res.reason}`);
      }
    }
  }
}

// Case 3: Approved superadmin JWT + direct SQL cross-check + private schema isolation
let measuredAdminBytes = null;
if (!adminToken) {
  record('case3_superadmin_allowed', 'NOT_RUN', 'SFC_RPC_ADMIN_JWT not provided');
  record('case3_direct_sql_crosscheck', 'NOT_RUN', 'SFC_RPC_ADMIN_JWT not provided');
  record('extra_private_schema_unexposed', 'NOT_RUN', 'SFC_RPC_ADMIN_JWT not provided');
} else {
  if (!adminDecoded.ok) {
    record('case3_superadmin_allowed', 'FAIL', `claim_check=${adminDecoded.reason}`);
    record('case3_direct_sql_crosscheck', 'NOT_RUN', 'skipped due to invalid admin JWT');
    record('extra_private_schema_unexposed', 'NOT_RUN', 'skipped due to invalid admin JWT');
  } else if (!UUID_RE.test(adminDecoded.payload.sub || '') || adminDecoded.payload.role !== 'authenticated' || !UUID_RE.test(adminDecoded.payload.session_id || '')) {
    record('case3_superadmin_allowed', 'FAIL', 'claim_check=invalid_sub_role_or_session_id');
    record('case3_direct_sql_crosscheck', 'NOT_RUN', 'skipped due to invalid admin claims');
    record('extra_private_schema_unexposed', 'NOT_RUN', 'skipped due to invalid admin claims');
  } else if (typeof adminDecoded.payload.exp !== 'number' || adminDecoded.payload.exp <= nowSec) {
    record('case3_superadmin_allowed', 'FAIL', 'claim_check=admin_jwt_already_expired');
    record('case3_direct_sql_crosscheck', 'NOT_RUN', 'skipped due to expired admin JWT');
    record('extra_private_schema_unexposed', 'NOT_RUN', 'skipped due to expired admin JWT');
  } else {
    const authCheck = await checkAuthUser(adminToken);
    if (authCheck.checked && (!authCheck.ok || authCheck.userId !== adminDecoded.payload.sub)) {
      record('case3_superadmin_allowed', 'FAIL', `auth_user_check_failed HTTP ${authCheck.status} reason=${authCheck.reason}`);
    } else {
      const res = await callRpc('/rpc/sfc_db_usage_bytes', adminToken);
      const val = res.status === 200 ? parsePositiveBigIntJson(res.json) : null;
      if (res.networkError) {
        record('case3_superadmin_allowed', 'FAIL', `network=${res.networkError}`);
      } else if (res.status === 200 && val !== null) {
        measuredAdminBytes = val;
        record(
          'case3_superadmin_allowed',
          'PASS',
          `HTTP 200 bytes=${val} claim_check=unverified_payload_ok auth_user=${authCheck.checked ? 'verified_200' : 'not_configured'}`
        );
      } else {
        record('case3_superadmin_allowed', 'FAIL', `expected HTTP 200 positive bigint, got HTTP ${res.status} code=${res.code} reason=${res.reason}`);
      }
    }

    // Direct SQL cluster byte cross-check
    if (measuredAdminBytes === null) {
      record('case3_direct_sql_crosscheck', 'NOT_RUN', 'case3_superadmin_allowed did not return valid bytes');
    } else if (!directBytesRaw) {
      record('case3_direct_sql_crosscheck', 'NOT_RUN', 'SFC_RPC_DIRECT_BYTES not provided');
    } else if (!/^[1-9]\d*$/.test(directBytesRaw) || !Number.isSafeInteger(Number(directBytesRaw))) {
      record('case3_direct_sql_crosscheck', 'FAIL', 'SFC_RPC_DIRECT_BYTES must be a positive safe integer');
    } else {
      const direct = Number(directBytesRaw);
      const diff = Math.abs(measuredAdminBytes - direct);
      if (diff <= TOLERANCE_BYTES) {
        record('case3_direct_sql_crosscheck', 'PASS', `rpc=${measuredAdminBytes} direct=${direct} diff=${diff}B tolerance=${TOLERANCE_BYTES}B`);
      } else {
        record('case3_direct_sql_crosscheck', 'FAIL', `rpc=${measuredAdminBytes} direct=${direct} diff=${diff}B exceeds tolerance=${TOLERANCE_BYTES}B`);
      }
    }

    // Private schema exposure isolation probe
    const priv = await callRpc('/rpc/db_cluster_size_bytes', adminToken, { 'Content-Profile': 'sfc_private' });
    if (priv.networkError) {
      record('extra_private_schema_unexposed', 'FAIL', `network=${priv.networkError}`);
    } else if (priv.status === 406 && priv.code === 'PGRST106') {
      record('extra_private_schema_unexposed', 'PASS', 'HTTP 406 code=PGRST106 reason=schema_not_exposed');
    } else {
      record('extra_private_schema_unexposed', 'FAIL', `expected HTTP 406/PGRST106, got HTTP ${priv.status} code=${priv.code} reason=${priv.reason}`);
    }
  }
}

// Case 4: Revoked former admin JWT (same unexpired JWT pre-200 -> post-403/42501)
if (!revokedToken) {
  record('case4_revoked_admin_denied', 'NOT_RUN', 'SFC_RPC_REVOKED_JWT not provided');
} else {
  const dec = decodeJwtUnverified(revokedToken);
  const pre = evidence.pre_revoke;
  const hasMatchingPre = matchesEvidence(pre, revokedToken, dec, 'rpc');

  if (!dec.ok) {
    record('case4_revoked_admin_denied', 'FAIL', `claim_check=${dec.reason}`);
  } else if (!UUID_RE.test(dec.payload.sub || '') || dec.payload.role !== 'authenticated' || !UUID_RE.test(dec.payload.session_id || '')) {
    record('case4_revoked_admin_denied', 'FAIL', 'claim_check=invalid_sub_role_or_session_id');
  } else if (typeof dec.payload.exp !== 'number' || dec.payload.exp <= nowSec) {
    record('case4_revoked_admin_denied', 'FAIL', 'claim_check=revoked_jwt_already_expired (must be unexpired to prove revocation)');
  } else if (!opts.partial && !hasMatchingPre) {
    record('case4_revoked_admin_denied', 'FAIL', 'state_transition_unproven (missing or mismatched pre_revoke 200 evidence for same JWT)');
  } else {
    const authCheck = await checkAuthUser(revokedToken);
    if (authCheck.checked && (!authCheck.ok || authCheck.userId !== dec.payload.sub)) {
      record('case4_revoked_admin_denied', 'FAIL', `session_not_active_during_revoke_check HTTP ${authCheck.status} reason=${authCheck.reason}`);
    } else {
      const res = await callRpc('/rpc/sfc_db_usage_bytes', revokedToken);
      if (res.networkError) {
        record('case4_revoked_admin_denied', 'FAIL', `network=${res.networkError}`);
      } else if (res.status === 403 && res.code === '42501' && res.reason === 'superadmin_access_required') {
        const status = hasMatchingPre ? 'PASS' : 'PARTIAL';
        const transitionNote = hasMatchingPre
          ? `same_jwt_transition=pre_200_to_post_403 auth_session=${authCheck.checked ? 'still_active_200' : 'not_configured'}`
          : 'same_jwt_transition=unproven_partial_only';
        record('case4_revoked_admin_denied', status, `HTTP 403 code=42501 reason=${res.reason} ${transitionNote}`);
      } else {
        record('case4_revoked_admin_denied', 'FAIL', `expected HTTP 403/42501, got HTTP ${res.status} code=${res.code} reason=${res.reason}`);
      }
    }
  }
}

// Case 5: Expired signed JWT (must have exp <= now and fail due to expiration, not bad signature/apikey)
if (!expiredToken) {
  record('case5_expired_jwt_denied', 'NOT_RUN', 'SFC_RPC_EXPIRED_JWT not provided');
} else {
  const dec = decodeJwtUnverified(expiredToken);
  const pre = evidence.pre_expire;
  const preMatched = matchesEvidence(pre, expiredToken, dec, 'expire');

  if (!dec.ok) {
    record('case5_expired_jwt_denied', 'FAIL', `claim_check=${dec.reason}`);
  } else if (!UUID_RE.test(dec.payload.sub || '') || typeof dec.payload.exp !== 'number') {
    record('case5_expired_jwt_denied', 'FAIL', 'claim_check=invalid_sub_or_exp');
  } else if (dec.payload.exp > nowSec) {
    record('case5_expired_jwt_denied', 'FAIL', 'claim_check=expired_jwt_not_yet_expired');
  } else if (!opts.partial && !(expiredProvenance === 'local_synthetic_hs256' && restTarget.isLoopback) && !(expiredProvenance === 'auth_issued' && preMatched)) {
    record('case5_expired_jwt_denied', 'FAIL', 'expiry_provenance_unproven (hosted requires Auth-issued token with matching pre_expire Auth 200 evidence)');
  } else {
    const res = await callRpc('/rpc/sfc_db_usage_bytes', expiredToken);
    if (res.networkError) {
      record('case5_expired_jwt_denied', 'FAIL', `network=${res.networkError}`);
    } else if (res.reason === 'invalid_jwt_signature' || res.reason === 'api_key_error' || res.reason === 'unexpected_redirect') {
      record('case5_expired_jwt_denied', 'FAIL', `HTTP ${res.status} code=${res.code} reason=${res.reason} (must not count forged/unsigned token as expiration)`);
    } else if ((res.status === 401 && res.reason === 'jwt_expired') || (res.status === 403 && res.code === '42501' && res.reason === 'active_session_required')) {
      record(
        'case5_expired_jwt_denied',
        'PASS',
        `HTTP ${res.status} code=${res.code} reason=${res.reason} provenance=${expiredProvenance} pre_expire_200=${preMatched ? 'verified' : 'not_recorded'}`
      );
    } else {
      record('case5_expired_jwt_denied', 'FAIL', `expected expiration denial, got HTTP ${res.status} code=${res.code} reason=${res.reason}`);
    }
  }
}

// Case 6: Logged-out unexpired JWT reuse (same unexpired JWT pre-200 -> POST /logout -> post-403/42501 active session required)
if (!loggedOutToken) {
  record('case6_logged_out_jwt_denied', 'NOT_RUN', 'SFC_RPC_LOGGED_OUT_JWT not provided');
} else {
  const dec = decodeJwtUnverified(loggedOutToken);
  const pre = evidence.pre_logout;
  const hasMatchingPre = matchesEvidence(pre, loggedOutToken, dec, 'rpc');

  if (!dec.ok) {
    record('case6_logged_out_jwt_denied', 'FAIL', `claim_check=${dec.reason}`);
  } else if (!UUID_RE.test(dec.payload.sub || '') || dec.payload.role !== 'authenticated' || !UUID_RE.test(dec.payload.session_id || '')) {
    record('case6_logged_out_jwt_denied', 'FAIL', 'claim_check=invalid_sub_role_or_session_id');
  } else if (typeof dec.payload.exp !== 'number' || dec.payload.exp <= nowSec) {
    record('case6_logged_out_jwt_denied', 'FAIL', 'claim_check=logged_out_jwt_already_expired (must be unexpired to prove session revocation)');
  } else if (!opts.partial && !hasMatchingPre) {
    record('case6_logged_out_jwt_denied', 'FAIL', 'state_transition_unproven (missing or mismatched pre_logout 200 evidence for same JWT)');
  } else {
    const authCheck = await checkAuthUser(loggedOutToken);
    if (authCheck.checked && (authCheck.ok || ![401,403].includes(authCheck.status))) {
      record('case6_logged_out_jwt_denied', 'FAIL', 'auth_session_not_proven_revoked');
    } else {
      const res = await callRpc('/rpc/sfc_db_usage_bytes', loggedOutToken);
      if (res.networkError) {
        record('case6_logged_out_jwt_denied', 'FAIL', `network=${res.networkError}`);
      } else if (res.status === 403 && res.code === '42501' && res.reason === 'active_session_required') {
        const sameAdminMaintained = Boolean(
          adminDecoded?.ok && measuredAdminBytes !== null &&
          dec.payload.sub === adminDecoded.payload.sub &&
          dec.payload.session_id !== adminDecoded.payload.session_id
        );
        const status = hasMatchingPre && sameAdminMaintained ? 'PASS' : opts.partial ? 'PARTIAL' : 'FAIL';
        const transitionNote = hasMatchingPre
          ? `same_jwt_transition=pre_200_to_post_403 auth_session=${authCheck.checked ? `revoked_${authCheck.status}` : 'not_configured'} admin_role_preserved=${sameAdminMaintained ? 'verified_via_case3' : 'unproven'}`
          : 'same_jwt_transition=unproven_partial_only';
        record('case6_logged_out_jwt_denied', status, `HTTP 403 code=42501 reason=active_session_required ${transitionNote}`);
      } else {
        record('case6_logged_out_jwt_denied', 'FAIL', `expected HTTP 403/42501 active_session_required, got HTTP ${res.status} code=${res.code} reason=${res.reason}`);
      }
    }
  }
}

const passed = results.filter(r => r.status === 'PASS').length;
const partial = results.filter(r => r.status === 'PARTIAL').length;
const failed = results.filter(r => r.status === 'FAIL').length;
const notRun = results.filter(r => r.status === 'NOT_RUN').length;
const mode = opts.partial ? 'partial' : 'strict';
const gateOk = mode === 'strict' ? (failed === 0 && notRun === 0 && partial === 0) : (failed === 0);
const gateLabel = mode === 'strict'
  ? (gateOk ? 'PASS' : 'FAIL')
  : (failed === 0 ? 'PARTIAL_NOT_ELIGIBLE' : 'FAIL');

console.log(`SUMMARY: MODE=${mode} GATE=${gateLabel} PASS=${passed} PARTIAL=${partial} FAIL=${failed} NOT_RUN=${notRun} TOTAL=${results.length}`);
process.exit(gateOk ? 0 : 1);
