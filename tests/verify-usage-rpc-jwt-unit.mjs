import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const SCRIPT = new URL('../scripts/verify-usage-rpc-jwt.mjs', import.meta.url).pathname;

function makeSyntheticJwt(payload) {
  const h = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const b = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const s = crypto.createHmac('sha256', 'unit-test-synthetic-secret-only').update(`${h}.${b}`).digest('base64url');
  return `${h}.${b}.${s}`;
}

const now = Math.floor(Date.now() / 1000);
const ADMIN_SUB = '11111111-1111-4111-8111-111111111111';
const NONADMIN_SUB = '22222222-2222-4222-8222-222222222222';
const REVOKE_SUB = '33333333-3333-4333-8333-333333333333';

const JWT_ADMIN = makeSyntheticJwt({ sub: ADMIN_SUB, role: 'authenticated', exp: now + 3600, session_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1' });
const JWT_NONADMIN = makeSyntheticJwt({ sub: NONADMIN_SUB, role: 'authenticated', exp: now + 3600, session_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2' });
const JWT_REVOKED = makeSyntheticJwt({ sub: REVOKE_SUB, role: 'authenticated', exp: now + 3600, session_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3' });
const JWT_EXPIRED = makeSyntheticJwt({ sub: ADMIN_SUB, role: 'authenticated', exp: now - 120, session_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1' });
const JWT_LOGGED_OUT = makeSyntheticJwt({ sub: ADMIN_SUB, role: 'authenticated', exp: now + 3600, session_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4' });
const JWT_FORGED_EXPIRED = makeSyntheticJwt({ sub: ADMIN_SUB, role: 'authenticated', exp: now - 120, session_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa9' });

const FAKE_APIKEY = 'synthetic-publishable-key-sentinel-987654321';
const SENSITIVE_SENTINEL = 'SENSITIVE_RAW_BODY_DO_NOT_ECHO';

let scenario = 'happy';
let prePhase = false;

const server = http.createServer((req, res) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const profile = req.headers['content-profile'] || '';

  if (scenario === 'timeout') {
    setTimeout(() => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('27867857');
    }, 500);
    return;
  }
  if (scenario === 'redirect') {
    res.writeHead(302, { Location: 'https://evil.example.invalid/steal' });
    res.end();
    return;
  }
  if (scenario === 'http500') {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: `internal failure ${SENSITIVE_SENTINEL}` }));
    return;
  }

  // Auth /user endpoint
  if (req.url === '/auth/v1/user' && req.method === 'GET') {
    if (token === JWT_ADMIN) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: ADMIN_SUB, email: SENSITIVE_SENTINEL }));
      return;
    }
    if (token === JWT_NONADMIN) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: NONADMIN_SUB, email: SENSITIVE_SENTINEL }));
      return;
    }
    if (token === JWT_REVOKED) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: REVOKE_SUB, email: SENSITIVE_SENTINEL }));
      return;
    }
    res.writeHead(403, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ code: 'session_not_found', message: `session revoked ${SENSITIVE_SENTINEL}` }));
    return;
  }

  // Private schema probe
  if (req.url === '/rest/v1/rpc/db_cluster_size_bytes' && profile === 'sfc_private') {
    res.writeHead(406, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ code: 'PGRST106', message: 'The schema must be one of the following: public, graphql_public' }));
    return;
  }

  // Public RPC endpoint
  if (req.url === '/rest/v1/rpc/sfc_db_usage_bytes') {
    if (!token) {
      if (scenario === 'bad_apikey') {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ message: `Invalid API key ${SENSITIVE_SENTINEL}` }));
        return;
      }
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ code: '42501', message: 'permission denied for function sfc_db_usage_bytes' }));
      return;
    }
    if (token === JWT_ADMIN) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('27867857');
      return;
    }
    if (token === JWT_NONADMIN) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ code: '42501', message: `superadmin access required ${SENSITIVE_SENTINEL}` }));
      return;
    }
    if (token === JWT_REVOKED) {
      if (prePhase) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('27867857');
      } else {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ code: '42501', message: 'superadmin access required' }));
      }
      return;
    }
    if (token === JWT_LOGGED_OUT) {
      if (prePhase) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('27867857');
      } else {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ code: '42501', message: 'active session required' }));
      }
      return;
    }
    if (token === JWT_EXPIRED) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ code: 'PGRST301', message: 'JWT expired' }));
      return;
    }
    if (token === JWT_FORGED_EXPIRED) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ code: 'PGRST301', message: `JWSInvalidSignature ${SENSITIVE_SENTINEL}` }));
      return;
    }
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ code: 'PGRST202', message: 'not found' }));
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const REST_URL = `http://127.0.0.1:${port}/rest/v1`;
const AUTH_URL = `http://127.0.0.1:${port}/auth/v1`;
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sfc-rpc-unit-'));
const evidenceFile = path.join(tmpDir, 'evidence.json');

function runVerifier(args, envOverrides) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SCRIPT, ...args], {
      env: { PATH: process.env.PATH, ...envOverrides },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', d => { stdout += d.toString('utf8'); });
    child.stderr.on('data', d => { stderr += d.toString('utf8'); });
    child.on('error', reject);
    child.on('close', status => {
      const combined = `${stdout}\n${stderr}`;
      for (const secret of [JWT_ADMIN, JWT_NONADMIN, JWT_REVOKED, JWT_EXPIRED, JWT_LOGGED_OUT, JWT_FORGED_EXPIRED, FAKE_APIKEY, SENSITIVE_SENTINEL]) {
        if (combined.includes(secret)) {
          return reject(new Error('Secret or raw body leaked in output!'));
        }
      }
      resolve({ status, stdout, stderr });
    });
  });
}

try {
  // 1. Strict mode with zero tokens MUST fail non-zero (fixes P1-02)
  {
    const r = await runVerifier([], { SFC_RPC_REST_URL: REST_URL, SFC_RPC_APIKEY: FAKE_APIKEY });
    assert.equal(r.status, 1, 'Strict mode without tokens must exit 1');
    assert.match(r.stdout, /MODE=strict GATE=FAIL/);
    assert.match(r.stdout, /NOT_RUN=7/);
  }

  // 2. Partial mode with zero tokens succeeds diagnostically and marks GATE=PARTIAL_NOT_ELIGIBLE
  {
    const r = await runVerifier(['--partial'], { SFC_RPC_REST_URL: REST_URL, SFC_RPC_APIKEY: FAKE_APIKEY });
    assert.equal(r.status, 0, `Partial mode with anon PASS and zero FAIL exits 0: ${r.stdout} ${r.stderr}`);
    assert.match(r.stdout, /MODE=partial GATE=PARTIAL_NOT_ELIGIBLE PASS=1 PARTIAL=0 FAIL=0 NOT_RUN=7/);
  }

  // 3. Record pre-state evidence for Case 4 (revoke) and Case 6 (logout)
  prePhase = true;
  {
    const r1 = await runVerifier(['--record-pre-state', 'revoke', '--evidence-file', evidenceFile], {
      SFC_RPC_REST_URL: REST_URL, SFC_RPC_APIKEY: FAKE_APIKEY, SFC_RPC_REVOKED_JWT: JWT_REVOKED,
    });
    assert.equal(r1.status, 0, `pre-revoke record failed: ${r1.stdout} ${r1.stderr}`);
    const r2 = await runVerifier(['--record-pre-state', 'logout', '--evidence-file', evidenceFile], {
      SFC_RPC_REST_URL: REST_URL, SFC_RPC_APIKEY: FAKE_APIKEY, SFC_RPC_LOGGED_OUT_JWT: JWT_LOGGED_OUT,
    });
    assert.equal(r2.status, 0, `pre-logout record failed: ${r2.stdout} ${r2.stderr}`);
    const evContent = fs.readFileSync(evidenceFile, 'utf8');
    assert.ok(!evContent.includes(JWT_REVOKED) && !evContent.includes(JWT_LOGGED_OUT), 'Evidence file must never store raw JWTs');
  }
  prePhase = false;

  const fullEnv = {
    SFC_RPC_REST_URL: REST_URL,
    SFC_RPC_AUTH_URL: AUTH_URL,
    SFC_RPC_APIKEY: FAKE_APIKEY,
    SFC_RPC_ADMIN_JWT: JWT_ADMIN,
    SFC_RPC_NONADMIN_JWT: JWT_NONADMIN,
    SFC_RPC_REVOKED_JWT: JWT_REVOKED,
    SFC_RPC_EXPIRED_JWT: JWT_EXPIRED,
    SFC_RPC_EXPIRED_PROVENANCE: 'local_synthetic_hs256',
    SFC_RPC_LOGGED_OUT_JWT: JWT_LOGGED_OUT,
    SFC_RPC_DIRECT_BYTES: '27867857',
  };

  // 4. Strict happy path: all 6 cases + direct SQL + sfc_private + pre/post same-JWT evidence -> PASS
  {
    const r = await runVerifier(['--evidence-file', evidenceFile], fullEnv);
    assert.equal(r.status, 0, `Strict happy path failed: ${r.stdout} ${r.stderr}`);
    assert.match(r.stdout, /MODE=strict GATE=PASS PASS=8 PARTIAL=0 FAIL=0 NOT_RUN=0 TOTAL=8/);
  }

  // 5. Missing direct SQL bytes in strict mode -> exit 1
  {
    const { SFC_RPC_DIRECT_BYTES: _, ...noDirect } = fullEnv;
    const r = await runVerifier(['--evidence-file', evidenceFile], noDirect);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /NOT_RUN case3_direct_sql_crosscheck/);
  }

  // 6. Invalid direct SQL bytes -> FAIL
  {
    const r = await runVerifier(['--evidence-file', evidenceFile], { ...fullEnv, SFC_RPC_DIRECT_BYTES: '-100' });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL case3_direct_sql_crosscheck/);
  }

  // 7. Missing pre-revoke / pre-logout evidence in strict mode -> FAIL (fixes P1-03)
  {
    const r = await runVerifier([], fullEnv);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL case4_revoked_admin_denied: state_transition_unproven/);
    assert.match(r.stdout, /FAIL case6_logged_out_jwt_denied: state_transition_unproven/);
  }

  // 8. Wrong target tokens rejected: expired JWT in Case 4, unexpired JWT in Case 5, forged signature in Case 5
  {
    const r1 = await runVerifier(['--evidence-file', evidenceFile], { ...fullEnv, SFC_RPC_REVOKED_JWT: JWT_EXPIRED });
    assert.equal(r1.status, 1);
    assert.match(r1.stdout, /FAIL case4_revoked_admin_denied: claim_check=revoked_jwt_already_expired/);

    const r2 = await runVerifier(['--evidence-file', evidenceFile], { ...fullEnv, SFC_RPC_EXPIRED_JWT: JWT_ADMIN });
    assert.equal(r2.status, 1);
    assert.match(r2.stdout, /FAIL case5_expired_jwt_denied: claim_check=expired_jwt_not_yet_expired/);

    const r3 = await runVerifier(['--evidence-file', evidenceFile], { ...fullEnv, SFC_RPC_EXPIRED_JWT: JWT_FORGED_EXPIRED });
    assert.equal(r3.status, 1);
    assert.match(r3.stdout, /FAIL case5_expired_jwt_denied:.*reason=invalid_jwt_signature/);
  }

  // Hosted expiry must be evidenced; local synthetic provenance is never accepted on hosted targets.
  {
    const r = await runVerifier(['--evidence-file', evidenceFile], { ...fullEnv, SFC_RPC_EXPIRED_PROVENANCE: 'auth_issued' });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL case5_expired_jwt_denied: expiry_provenance_unproven/);
    const r2 = await runVerifier([], { SFC_RPC_REST_URL: 'https://example.supabase.co/rest/v1', SFC_RPC_APIKEY: FAKE_APIKEY });
    assert.equal(r2.status, 2);
    assert.match(r2.stderr, /SFC_RPC_EXPECTED_HOST/);
    const r3 = await runVerifier([], { SFC_RPC_REST_URL: 'https://example.supabase.co/rest/v1', SFC_RPC_APIKEY: FAKE_APIKEY, SFC_RPC_EXPECTED_HOST: 'example.supabase.co' });
    assert.equal(r3.status, 2);
    assert.match(r3.stderr, /SFC_RPC_AUTH_URL/);
  }

  // 9. Invalid API key on Case 1 must FAIL (never misclassified as anonymous authz denial)
  scenario = 'bad_apikey';
  {
    const r = await runVerifier(['--partial'], { SFC_RPC_REST_URL: REST_URL, SFC_RPC_APIKEY: FAKE_APIKEY });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL case1_anonymous_denied:.*reason=api_key_error/);
  }

  // 10. Redirect blocked (no Bearer forwarding), HTTP 500 fails cleanly, timeout fails cleanly
  scenario = 'redirect';
  {
    const r = await runVerifier(['--partial'], { SFC_RPC_REST_URL: REST_URL, SFC_RPC_APIKEY: FAKE_APIKEY });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL case1_anonymous_denied: HTTP 302 reason=unexpected_redirect/);
  }

  scenario = 'http500';
  {
    const r = await runVerifier(['--partial'], { SFC_RPC_REST_URL: REST_URL, SFC_RPC_APIKEY: FAKE_APIKEY });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL case1_anonymous_denied: HTTP 500/);
  }

  scenario = 'timeout';
  {
    const r = await runVerifier(['--partial'], { SFC_RPC_REST_URL: REST_URL, SFC_RPC_APIKEY: FAKE_APIKEY, SFC_RPC_TIMEOUT_MS: '120' });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL case1_anonymous_denied: network=request_timeout/);
  }

  // 11. Non-loopback HTTP, embedded credentials, and expected-host mismatch rejected at config stage
  {
    const r1 = await runVerifier([], { SFC_RPC_REST_URL: 'http://example.supabase.co/rest/v1', SFC_RPC_APIKEY: FAKE_APIKEY });
    assert.equal(r1.status, 2);
    assert.match(r1.stderr, /must use https:\/\//);

    const r2 = await runVerifier([], { SFC_RPC_REST_URL: 'https://user:pass@example.supabase.co/rest/v1', SFC_RPC_APIKEY: FAKE_APIKEY });
    assert.equal(r2.status, 2);
    assert.match(r2.stderr, /must not embed credentials/);

    const r3 = await runVerifier([], { SFC_RPC_REST_URL: REST_URL, SFC_RPC_EXPECTED_HOST: 'nnoicikkennbihjdoivt.supabase.co' });
    assert.equal(r3.status, 2);
    assert.match(r3.stderr, /host mismatch/);
  }

  console.log('PASS verify-usage-rpc-jwt strict/partial, state-transition, timeout, redirect & secret-redaction unit tests (11/11)');
} finally {
  server.closeAllConnections?.();
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
