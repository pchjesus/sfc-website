import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync(new URL('../sql/sfc-usage-rpc-candidate.sql', import.meta.url), 'utf8');
const studioJs = readFileSync(new URL('../js/cms-studio.js', import.meta.url), 'utf8');
const usageJs = readFileSync(new URL('../js/cms-usage.js', import.meta.url), 'utf8');

// 1. Transaction boundaries and non-overwriting DDL
assert.match(sql, /^begin;\s*$/m, 'SQL candidate must run inside a transaction');
assert.match(sql, /^commit;\s*$/m, 'SQL candidate must commit explicitly');
assert.ok(!/create\s+or\s+replace\s+function/i.test(sql), 'Must refuse overwriting unrelated existing functions');
assert.match(sql, /create\s+function\s+sfc_private\.db_cluster_size_bytes\(\)\s*\nreturns\s+bigint/i);
assert.match(sql, /create\s+function\s+public\.sfc_db_usage_bytes\(\)\s*\nreturns\s+bigint/i);

// 2. Pre-install privilege verification (never expands existing schema grants)
assert.match(sql, /pg_catalog\.has_schema_privilege\('authenticated','sfc_private','USAGE'\)/);
assert.match(sql, /pg_catalog\.has_function_privilege\('authenticated','sfc_private\.is_superadmin\(\)','EXECUTE'\)/);
assert.ok(!/grant\s+usage\s+on\s+schema/i.test(sql), 'Must not expand schema USAGE grants');
assert.ok(!/alter\s+default\s+privileges/i.test(sql), 'Must not alter shared DEFAULT PRIVILEGES');
assert.ok(!/(alter|drop)\s+table|create\s+policy|drop\s+policy/i.test(sql), 'Must not alter tables or RLS policies');
assert.ok(!/grant\s+[^;]*\bservice_role\b/i.test(sql), 'Must never grant privileges to service_role');

// 3. Least-privilege split: private SECURITY DEFINER + public SECURITY INVOKER + empty search_path
const privBlock = sql.slice(sql.indexOf('create function sfc_private.db_cluster_size_bytes'), sql.indexOf('create function public.sfc_db_usage_bytes'));
const pubBlock = sql.slice(sql.indexOf('create function public.sfc_db_usage_bytes'));
assert.match(privBlock, /security\s+definer/i);
assert.match(privBlock, /set\s+search_path\s*=\s*''/i);
assert.match(privBlock, /sfc_private\.is_superadmin\(\)\s+is\s+not\s+true/i);
assert.match(privBlock, /auth\.sessions/i);
assert.match(privBlock, /claims->>'session_id'/);
assert.match(privBlock, /pg_catalog\.pg_database_size\(/);
assert.match(privBlock, /incomplete database measurement/);
assert.match(privBlock, /revoke\s+all\s+on\s+function\s+sfc_private\.db_cluster_size_bytes\(\)\s+from\s+public,\s*anon,\s*authenticated,\s*service_role;/i);
assert.match(privBlock, /grant\s+execute\s+on\s+function\s+sfc_private\.db_cluster_size_bytes\(\)\s+to\s+authenticated;/i);

assert.match(pubBlock, /security\s+invoker/i);
assert.match(pubBlock, /set\s+search_path\s*=\s*''/i);
assert.match(pubBlock, /auth\.uid\(\)\s+is\s+null\s+or\s+sfc_private\.is_superadmin\(\)\s+is\s+not\s+true/i);
assert.match(pubBlock, /return\s+sfc_private\.db_cluster_size_bytes\(\);/i);
assert.match(pubBlock, /revoke\s+all\s+on\s+function\s+public\.sfc_db_usage_bytes\(\)\s+from\s+public,\s*anon,\s*authenticated,\s*service_role;/i);
assert.match(pubBlock, /grant\s+execute\s+on\s+function\s+public\.sfc_db_usage_bytes\(\)\s+to\s+authenticated;/i);

// 3b. Fail-closed post-install explicit ACL check inside transaction
assert.match(pubBlock, /pg_catalog\.aclexplode\(fn\.proacl\)/);
assert.match(pubBlock, /unexpected explicit EXECUTE ACL/);
assert.match(pubBlock, /missing explicit authenticated EXECUTE ACL/);

// 4. Rollback SQL order: drop public wrapper before private helper
const dropPubIdx = sql.indexOf('drop function public.sfc_db_usage_bytes();');
const dropPrivIdx = sql.indexOf('drop function sfc_private.db_cluster_size_bytes();');
assert.ok(dropPubIdx > 0 && dropPrivIdx > dropPubIdx, 'Rollback must drop public wrapper before private helper');

// 5. Frontend contract alignment with RPC name, error codes, and bigint parser
assert.match(studioJs, /client\(\)\.rpc\("sfc_db_usage_bytes"\)/);
assert.match(studioJs, /rpcCode==="PGRST202"\|\|rpcCode==="42883"/);
assert.match(studioJs, /rpcCode==="42501"/);
assert.match(usageJs, /function\s+parseByteCount\(/);

console.log('PASS SQL RPC candidate least-privilege, rollback order, and frontend contract checks');
