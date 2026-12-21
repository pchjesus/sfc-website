import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const sql=readFileSync(new URL('../sql/sfc-developer-access.sql',import.meta.url),'utf8')
  .replace(/--[^\n]*/g,'').replace(/\s+/g,' ').trim().toLowerCase();
assert.match(sql,/^begin; do \$\$ .*?end; \$\$; create table public\.cms_developers /);
assert.match(sql,/end; \$\$; commit;$/);
const pre=sql.slice(0,sql.indexOf('create table'));
for(const token of ["has_schema_privilege('authenticated','sfc_private','usage')",
  "to_regclass('public.cms_admins') is null","tgname='sfc_guard_superadmins'",
  "to_regprocedure('sfc_private.is_superadmin()') is null",
  "to_regprocedure('sfc_private.guard_superadmins()') is null",
  "to_regclass('public.cms_developers') is not null",
  "to_regprocedure('sfc_private.guard_developer()') is not null","raise exception"])
  assert.ok(pre.includes(token),token);
assert.doesNotMatch(sql,/alter default privileges|grant [^;]*to [^;]*service_role|create or replace function sfc_private\.guard_developer/);
for(const target of ['public.cms_developers','function sfc_private.guard_developer()',
  'function sfc_private.guard_superadmins()','function sfc_private.is_superadmin()']){
  assert.ok(sql.includes('revoke all on '+target+' from public,anon,authenticated,service_role;'),target);
}
assert.deepEqual(sql.match(/\bgrant [^;]+;/g),[
  'grant select(user_id) on public.cms_developers to authenticated;',
  'grant execute on function sfc_private.is_superadmin() to authenticated;'
]);
const guard=sql.split('create function sfc_private.guard_developer()')[1].split('$$;')[0];
assert.match(guard,/if tg_op='update' then new.created_at := old.created_at; end if;/);
assert.match(guard,/email_confirmed_at is not null/);
assert.equal(sql.match(/pg_advisory_xact_lock\(8820,3\)/g).length,2);
const audit=sql.slice(sql.lastIndexOf('do $$'));
for(const token of ['aclexplode','relacl','attacl','proacl','relowner','proowner',
  'guard_developer()','guard_superadmins()','is_superadmin()', "attname='user_id'",
  "privilege_type='select'","privilege_type='execute'",'is_grantable','a.grantee=member'])
  assert.ok(audit.includes(token),token);
assert.equal(audit.match(/raise exception/g).length,3);
console.log('PASS D4 preconditions, explicit ACLs, shared lock and immutable creation time');

const runbook=readFileSync(new URL('../docs/D4_DEVELOPER_ACTIVATION_RUNBOOK.md',import.meta.url),'utf8');
assert.match(runbook,/insert into public\.cms_admins\(user_id, created_at\)/);
assert.match(runbook,/original_created_at'\)::timestamptz/);
assert.match(runbook,/original owner row mismatch/);
const verifier=readFileSync(new URL('../scripts/verify-d4-local.mjs',import.meta.url),'utf8');
assert.match(verifier,/rollbackSql\(original,owner,originalOwnerCreatedAt\)/);
assert.match(verifier,/sql\(adminRows\)===originalAdmins/);
assert.match(verifier,/sql\(adminRows\)===members/);
console.log('PASS D4 rollback contract retains original administrator rows');
