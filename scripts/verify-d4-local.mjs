import {randomBytes,createHmac} from 'node:crypto';
import {spawnSync,spawn} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {setTimeout as sleep} from 'node:timers/promises';

const [pg,auth,rest]=process.argv.slice(2);
let stage='bootstrap';
function check(ok,message='assertion'){if(!ok)throw Error(message);}
function command(){
  return ['exec','-i',pg,'psql','-XAtq','-U','postgres','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose'];
}
function sql(input,denied,reason=''){
  const {status,stdout,stderr}=spawnSync('docker',command(),{input,encoding:'utf8',timeout:30000});
  const code=stderr.match(/ERROR:\s+(\w{5}):/)?.[1];
  if(denied)check(status!==0&&code===denied&&stderr.includes(reason),'unexpected SQL denial '+(code||status));
  else check(status===0,'SQL '+(code||status));
  return stdout.trim();
}
const migration=readFileSync('sql/sfc-developer-access.sql','utf8');
const guardNames="('is_superadmin','guard_superadmins')";
const policyList="select string_agg(policyname||coalesce(qual,'')||coalesce(with_check,''),'|' order by policyname) from pg_policies where coalesce(qual,'')||coalesce(with_check,'') like '%is_superadmin%'";
const defaults="select coalesce(string_agg(defaclacl::text,'|' order by defaclnamespace,defaclobjtype),'') from pg_default_acl";
const functions=`select string_agg(pg_get_functiondef(oid)||proacl::text,'|' order by proname) from pg_proc
  where pronamespace='sfc_private'::regnamespace and proname in ${guardNames}`;
const postState="select jsonb_agg(to_jsonb(p) order by id) from cms_posts p";
const absent="select to_regclass('public.cms_developers') is null and to_regprocedure('sfc_private.guard_developer()') is null";
const lock='select pg_advisory_xact_lock(8820,3);';
const add=id=>`insert into cms_admins(user_id) values ('${id}');`;
const dev=id=>`insert into cms_developers(user_id) values ('${id}');`;
const remove=id=>`delete from cms_admins where user_id='${id}';`;
const identity=id=>`set role authenticated;set request.jwt.claims='{"sub":"${id}"}';`;
const count=()=>Number(sql('select count(*) from cms_admins'));
function pass(label){console.log('PASS',stage,label);}
function denied(query,reason){sql(query,'P0001',reason);}
function rollbackSql(original,returnOwner,originalCreatedAt){
  if(returnOwner)check(typeof originalCreatedAt==='string'&&originalCreatedAt.length>0,'original administrator timestamp required');
  return `begin;
    ${lock}
    delete from cms_developers;
    ${returnOwner?`insert into cms_admins(user_id,created_at) values ('${returnOwner}','${originalCreatedAt}');`:''}
    ${original}
    drop table public.cms_developers;
    drop function sfc_private.guard_developer();
    notify pgrst,'reload schema';
    commit;`;
}
async function race(first,second){
  const child=spawn('docker',command(),{stdio:['pipe','pipe','ignore']});
  const done=new Promise(resolve=>child.once('close',resolve));
  // Hold the first INSERT's transaction lock until the second session is waiting.
  child.stdin.write('begin;'+add(first)+"select 'ready';\n");
  try{
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('first insert timeout')),5000);
      child.stdout.once('data',data=>{clearTimeout(timer);if(data.toString().includes('ready'))resolve();else reject(Error('first insert'));});
    });
    const next=spawn('docker',command());
    let error='';
    next.stderr.on('data',data=>error+=data);
    const result=new Promise(resolve=>next.once('close',resolve));
    next.stdin.end("set lock_timeout='10s';"+add(second));
    let waiting=false;
    for(let i=0;i<20&&!waiting;i++){
      waiting=sql("select exists(select from pg_locks where locktype='advisory' and classid=8820 and objid=3 and not granted)")==='t';
      if(!waiting)await sleep(80);
    }
    child.stdin.end('commit;\n');
    check(waiting&&await done===0&&await result!==0&&error.includes('최대 3명'),'concurrent inserts');
  }finally{if(!child.stdin.writableEnded)child.stdin.end('rollback;\n');}
}
async function partA([owner,a,b,c,other,unverified]){
  const original=sql(`select pg_get_functiondef(oid)||';' from pg_proc where pronamespace='sfc_private'::regnamespace
    and proname in ${guardNames} order by proname`);
  const before=[defaults,functions,policyList].map(q=>sql(q));
  const verifyRestored=()=>{
    check(sql(absent)==='t'&&[defaults,functions,policyList].every((q,i)=>sql(q)===before[i]),'rollback metadata');
  };
  stage='A01';
  sql('revoke usage on schema sfc_private from authenticated');
  denied(migration,'D4 prerequisites missing');
  sql('grant usage on schema sfc_private to authenticated');
  sql('alter table cms_admins disable trigger sfc_guard_superadmins');
  denied(migration,'D4 prerequisites missing');
  sql('alter table cms_admins enable trigger sfc_guard_superadmins');
  verifyRestored();pass('preflight');
  stage='A02';sql(migration);denied(migration,'D4 objects already exist');pass('default privileges and no overwrite');
  stage='A03';
  for(const role of ['anon','service_role','authenticated']){
    const allowed=role==='authenticated';
    const actual=sql(`select
      has_column_privilege('${role}','cms_developers','user_id','SELECT'),
      has_column_privilege('${role}','cms_developers','created_at','SELECT'),
      has_column_privilege('${role}','cms_developers','singleton','SELECT'),
      has_table_privilege('${role}','cms_developers','INSERT,UPDATE,DELETE,SELECT,TRUNCATE,REFERENCES,TRIGGER'),
      has_function_privilege('${role}','sfc_private.is_superadmin()','execute'),
      has_function_privilege('${role}','sfc_private.guard_superadmins()','execute'),
      has_function_privilege('${role}','sfc_private.guard_developer()','execute')`);
    check(actual===(allowed?'t|f|f|f|t|f|f':'f|f|f|f|f|f|f'),'effective ACL');
  }
  check(sql(`select count(*) from pg_class c,lateral aclexplode(c.relacl) x
    where c.oid='cms_developers'::regclass and x.grantee<>c.relowner`)==='0');
  check(sql("select attname,grantee::regrole,privilege_type from pg_attribute,lateral aclexplode(attacl) where attrelid='cms_developers'::regclass")==='user_id|authenticated|SELECT');
  check(sql(`select p.proname,x.grantee::regrole,x.privilege_type from pg_proc p,lateral aclexplode(p.proacl) x
    where p.pronamespace='sfc_private'::regnamespace and p.proname in ('is_superadmin','guard_developer','guard_superadmins')
    and x.grantee<>p.proowner`)==='is_superadmin|authenticated|EXECUTE');
  pass('explicit and effective ACL');
  stage='A04';sql(rollbackSql(original));verifyRestored();
  for(const [schema,kind,perm,label] of [['public','tables','select','table'],['sfc_private','functions','execute','function']]){
    const defaultsFor=`alter default privileges in schema ${schema}`;
    sql(`${defaultsFor} grant ${perm} on ${kind} to rogue_role`);
    denied(migration,'D4 unexpected '+label+' ACL');
    check(sql(absent)==='t');sql(`${defaultsFor} revoke ${perm} on ${kind} from rogue_role`);
    verifyRestored();
  }
  sql(migration);pass('rogue defaults rolled back');
  stage='A05';sql(dev(owner));sql(dev(other),'23505');
  const created=sql('select created_at from cms_developers');
  sql("update cms_developers set created_at='2000-01-01'");
  check(created===sql('select created_at from cms_developers'));pass('singleton and creation time');
  stage='A06';
  for(const [i,id] of [a,b,c].entries()){sql(add(id));check(count()===i+1);}
  denied(add(other),'최대 3명');pass('three administrators');
  stage='A07';sql(remove(c));await race(c,other);check(count()===3);pass('overlapping INSERT lock');
  stage='A08';sql(remove(c));denied(add(owner),'개발자는');
  denied(`update cms_developers set user_id='${a}'`,'outside');pass('cross-membership');
  stage='A09';sql(`update auth.users set email_confirmed_at=null where id='${unverified}'`);
  denied(add(unverified),'Auth');denied(`update cms_developers set user_id='${unverified}'`,'verified');pass('unconfirmed user');
  stage='A10';
  for(const stmt of [dev(other),'update cms_developers set singleton=true','delete from cms_developers',
    'select singleton from cms_developers','select created_at from cms_developers']){
    sql(identity(owner)+stmt,'42501');
  }
  pass('direct authenticated access denied');
  stage='A11';denied(identity(a)+remove(a),'본인');sql(remove(b));denied(identity(owner)+remove(a),'마지막');
  pass('self and last administrator');
  stage='A12';
  check(sql(policyList)===before[2]&&before[2].split('|').length===22,'policy compatibility');
  sql(identity(a)+"insert into cms_posts(kind,status,title,body) values ('notice','draft','Fixture draft','sample'),('notice','published','Fixture public','sample')");
  sql(identity(owner)+`update cms_posts set author_id='${owner}' where status='draft'`);
  check(sql(`select count(*) from cms_posts where author_id='${a}'`)==='2');
  const posts=sql(postState);pass('22 policies and author preservation');
  stage='A13';
  sql(`delete from cms_developers;insert into cms_admins(user_id,created_at) values ('${owner}','2000-01-01T00:00:00Z');`+remove(a));
  const move=target=>`begin;${lock}${remove(owner)}${dev(target)}commit;`;
  denied(move(owner),'마지막');
  check(count()===1);sql(add(a));denied(move(unverified),'verified');
  check(count()===2&&sql('select count(*) from cms_developers')==='0');
  const adminRows='select jsonb_agg(to_jsonb(a) order by user_id) from cms_admins a';
  const originalAdmins=sql(adminRows);
  const originalOwnerCreatedAt=sql(`select created_at from cms_admins where user_id='${owner}'`);
  sql(move(owner));check(count()===1&&sql(identity(owner)+'select count(user_id) from cms_developers')==='1');
  pass('atomic transfer, zero-admin and failed transfer rollback');
  stage='A14';
  sql(rollbackSql(original,owner,originalOwnerCreatedAt));verifyRestored();
  check(count()===2&&sql(adminRows)===originalAdmins&&sql(postState)===posts,'R1 full administrator rows including original created_at');
  sql(migration);sql(move(owner)+add(b)+add(c));
  const members=sql(adminRows);
  denied(rollbackSql(original,owner,originalOwnerCreatedAt),'최대 3명');
  sql(rollbackSql(original));verifyRestored();
  check(count()===3&&sql(adminRows)===members&&sql(postState)===posts,'R2 full retained administrator rows');
  sql(migration);sql(dev(owner));pass('R1 R2 preservation and reinstall · 14/14');
  return original;
}
async function request(base,path,token,body,extra={}){
  const headers={'Content-Type':'application/json',...extra};
  if(token)headers.Authorization='Bearer '+token;
  const res=await fetch(base+path,{method:body?'POST':'GET',headers,body:JSON.stringify(body),
    redirect:'error',signal:AbortSignal.timeout(5000)});
  const text=await res.text();
  return {status:res.status,data:text?JSON.parse(text):null};
}
async function signup(){
  const email=randomBytes(12).toString('hex')+'@example.com';
  const password=randomBytes(30).toString('base64url');
  const {data,status}=await request(auth,'/signup',null,{email,password});
  check(status===200&&data.access_token&&/^[a-f\d-]{36}$/.test(data.user?.id),'signup status '+status);
  return {id:data.user.id,token:data.access_token};
}
const rolePath='/cms_developers?select=user_id';
const rpcPath='/rpc/sfc_db_usage_bytes';
async function expect(path,user,status,body,code,headers){
  const r=await request(rest,path,user?.token,body,headers);
  const observed=String(r.data?.code??'').replace(/[^A-Z0-9]/g,'').slice(0,10);
  check(r.status===status&&(!code||observed===code),path.split('?')[0]+' expected '+status+' got '+r.status+' '+observed);
  return r.data;
}
const draft={kind:'notice',title:'Synthetic draft',body:'Synthetic',status:'draft'};
async function allowed(user,isDeveloper){
  const rows=await expect(rolePath,user,200);
  check(isDeveloper?rows.length===1&&rows[0].user_id===user.id:rows.length===0);
  await expect('/cms_developers',user,403,{user_id:user.id},'42501');
  check((await expect('/cms_admins?select=user_id',user,200)).length===3);
  check((await expect('/cms_posts?select=status&status=eq.draft',user,200)).length>0);
  await expect('/cms_posts',user,201,draft);
  const bytes=await expect(rpcPath,user,200,{});
  check(Number.isSafeInteger(bytes)&&bytes>0,'invalid RPC result');
}
async function deniedMember(user){
  await expect('/cms_developers',user,403,{user_id:user.id},'42501');
  check((await expect('/cms_admins?select=user_id',user,200)).length===0);
  check((await expect(rolePath,user,200)).length===0);
  check((await expect('/cms_posts?select=status&status=eq.draft',user,200)).length===0);
  await expect('/cms_posts',user,403,draft,'42501');
  await expect(rpcPath,user,403,{},'42501');
}
async function reload(installed,user){
  sql("notify pgrst,'reload schema'");
  const end=Date.now()+30000;
  while(Date.now()<end){
    const r=await request(rest,installed?rolePath:'/cms_developers',user.token);
    if(installed&&r.status===200){
      const options=await fetch(rest+"/cms_developers",{method:"OPTIONS",signal:AbortSignal.timeout(3000)});
      if(options.ok)return;
    }
    if(!installed&&r.status===404&&(await fetch(rest+"/cms_developers",{method:"OPTIONS",signal:AbortSignal.timeout(3000)})).status===404){
      // PostgREST 12 reports PostgreSQL undefined_table. PGRST205 is a newer API.
      check(r.data?.code==='42P01'||r.data?.code==='PGRST205','unexpected missing relation code');
      return r.data.code;
    }
    await sleep(200);
  }
  throw Error('schema reload timeout');
}
function expired(){
  const part=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url');
  const data=part({alg:'HS256',typ:'JWT'})+'.'+part({role:'authenticated',exp:Math.floor(Date.now()/1000)-600});
  return {token:data+'.'+createHmac('sha256',process.env.GOTRUE_JWT_SECRET).update(data).digest('base64url')};
}
async function partB([owner,a,b,c,other],original){
  stage='B01';await reload(true,owner);await allowed(owner,true);pass('developer');
  stage='B02';for(const admin of [a,b,c])await allowed(admin,false);pass('administrators 1–3');
  stage='B03';await deniedMember(other);pass('nonmember');
  stage='B04';
  const posts=await expect('/cms_posts?select=status',null,200);
  check(posts.length===1&&posts[0].status==='published');
  for(const path of [rolePath,'/cms_admins','/cms_post_revisions'])await expect(path,null,401,undefined,'42501');
  await expect(rpcPath,null,401,{},'42501');pass('anonymous');
  stage='B05';await allowed(owner,true);sql('delete from cms_developers');await deniedMember(owner);
  sql(dev(owner.id));pass('developer revoked, same unexpired token');
  stage='B06';await allowed(c,false);sql(remove(c.id));await deniedMember(c);
  sql(add(c.id));pass('administrator revoked, same unexpired token');
  stage='B07';
  const invalid=await expect(rpcPath,expired(),401,{},'PGRST301');
  check(invalid.message.includes('JWT expired'));pass('expired local_synthetic_hs256');
  stage='B08';
  for(const user of [owner,a]){
    await expect(rpcPath,user,200,{});
    const sessions=`select count(*) from auth.sessions where user_id='${user.id}'`;
    check(sql(sessions)==='1');
    check((await request(auth,'/logout?scope=local',user.token,{})).status===204);
    check(sql(sessions)==='0');
    const result=await expect(rpcPath,user,403,{},'42501');
    check(result.message==='active session required');
  }
  pass('developer and administrator local logout · 8/8');
  stage='profile';
  await expect(rpcPath,b,406,{},'PGRST106',{'Content-Profile':'sfc_private'});
  pass('private schema 406 PGRST106');
  stage='rollback';
  sql(rollbackSql(original));check(sql(absent)==='t');const code=await reload(false,b);
  pass('schema reload 404 '+code);
  if(code!=='PGRST205')console.log('PARTIAL requested PGRST205 unavailable on PostgREST 12.2.3');
}
async function main(){
  check(/^sfc-d4-\d+-[a-f0-9]{12}-pg$/.test(pg)&&[auth,rest].every(url=>/^http:\/\/127\.0\.0\.1:\d+$/.test(url)));
  const health=await (await fetch(auth+'/health',{signal:AbortSignal.timeout(5000)})).json();
  const version=(await fetch(rest,{signal:AbortSignal.timeout(5000)})).headers.get('server');
  console.log('RUNTIME GoTrue',health.version,'PostgREST',version);
  check(version==='postgrest/12.2.3','unexpected PostgREST runtime');
  const users=[];
  for(let i=0;i<6;i++)users.push(await signup());
  const original=await partA(users.map(u=>u.id));
  await partB(users,original);
}
// Never expose response bodies, query text, credentials or identifiers on failure.
main().catch(e=>{
  const safe=e.stack?.includes('at check (')||/^SQL [A-Z0-9]+$/.test(e.message);
  console.error('FAIL',stage,safe?e.message:'local verification error',e.stack?.match(/verify-d4-local.mjs:(\d+)/g)?.slice(-2));
  process.exitCode=1;
});
