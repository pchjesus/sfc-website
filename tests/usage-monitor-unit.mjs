import assert from 'node:assert/strict';
import '../js/cms-usage.js';

const usage = globalThis.SFC_USAGE;

const MB = 1000 * 1000; // Decimal SI (Supabase Billing/Usage standard)
const GB = 1000 * MB;
const now = Date.parse('2026-12-20T00:00:00Z');
const projectUrl = 'https://sfc-test.supabase.co';
const baseUrl = projectUrl + '/storage/v1/object/public/sfc-media/';
const otherProjectUrl = 'https://other-club.supabase.co/storage/v1/object/public/sfc-media/';

// 1. Decimal SI unit consistency, 0 bytes, abnormal values, and project-scoped URL extraction
assert.equal(usage.STORAGE_LIMIT_BYTES, GB);
assert.equal(usage.DB_LIMIT_BYTES, 500 * MB);
assert.equal(usage.formatBytes(0), '0 B');
assert.equal(usage.formatBytes(500), '500 B');
assert.equal(usage.formatBytes(1500), '1.5 KB');
assert.equal(usage.formatBytes(500 * MB), '500.0 MB');
assert.equal(usage.formatBytes(1 * GB), '1.00 GB');
assert.equal(usage.formatBytes(-1), '—');
assert.equal(usage.formatBytes(NaN), '—');

assert.equal(usage.parseByteCount(0), 0);
assert.equal(usage.parseByteCount('27867857'), 27867857);
assert.equal(usage.parseByteCount(-5), null);
assert.equal(usage.parseByteCount('abc'), null);
assert.equal(usage.parseByteCount(null), null);

assert.equal(usage.extractMediaPath(baseUrl + 'reports/2026/sample%20report.pdf?download=1#p=1', projectUrl), 'reports/2026/sample report.pdf');
assert.equal(usage.extractMediaPath(otherProjectUrl + 'reports/2026/sample.pdf', projectUrl), '');
assert.equal(usage.extractMediaPath('https://example.invalid/file.pdf', projectUrl), '');

// 2. DB unmeasured (RPC not installed): NEVER shows 0% or uses content estimate for status/banner
const unmeasured = usage.classifyUsage({
  now, projectUrl,
  files: [],
  dbStatus: 'unmeasured',
  dbContentEstimateBytes: 490 * MB, // Huge estimate must NEVER trigger DB ok/warn/danger or banner
});
assert.equal(unmeasured.db.status, 'unmeasured');
assert.equal(unmeasured.db.displayCenter, '—');
assert.equal(unmeasured.db.level, 'unmeasured');
assert.equal(unmeasured.db.percent, null);
assert.equal(unmeasured.db.arcPercent, 0);
assert.equal(unmeasured.db.contentEstimateBytes, 490 * MB);
assert.equal(unmeasured.bannerNeeded, false);

// 3. DB error / permission denied
const denied = usage.classifyUsage({
  now, projectUrl,
  dbStatus: 'error',
  dbError: '권한 거부',
});
assert.equal(denied.db.status, 'error');
assert.equal(denied.db.displayCenter, '—');
assert.equal(denied.db.levelLabel, '확인 불가');
assert.equal(denied.bannerNeeded, false);

// 4. DB actual with numeric string bigint + exact 70/80/85/95/100/>100% boundary thresholds
for (const [bytes, expectedLevel, expectedBanner, expectedArc] of [
  ['0', 'ok', false, 0],
  ['349999999', 'ok', false, 69.9999998],
  ['350000000', 'warn', false, 70],
  ['400000000', 'warn', true, 80],
  ['425000000', 'danger', true, 85],
  ['475000000', 'critical', true, 95],
  ['525000000', 'critical', true, 100], // >100%: actual percent shown, arc clamped to 100
]) {
  const res = usage.classifyUsage({ now, projectUrl, dbStatus: 'actual', dbActualBytes: bytes });
  assert.equal(res.db.status, 'actual');
  assert.equal(res.db.level, expectedLevel, `bytes=${bytes}`);
  assert.equal(res.bannerNeeded, expectedBanner, `banner bytes=${bytes}`);
  assert.ok(Math.abs(res.db.arcPercent - expectedArc) < 0.01, `arc bytes=${bytes}`);
  if (bytes === '525000000') {
    assert.equal(res.db.percent, 105);
    assert.equal(res.db.displayCenter, '105%');
    assert.equal(res.db.remainingBytes, 0);
  }
}

// 5. Reference protection: revisions snapshot, body URL, shared file dedup, external project URL ignored
const protectedRefs = usage.classifyUsage({
  now, projectUrl,
  files: [
    { path: 'reports/shared.pdf', size: 12 * MB },
    { path: 'reports/shared.pdf', size: 12 * MB }, // Duplicate page entry must be counted ONCE
    { path: 'reports/revision-only.pdf', size: 8 * MB },
    { path: 'reports/body-embedded.png', size: 2 * MB },
    { path: 'reports/trashed-only.pdf', size: 4 * MB },
    { path: 'reports/unreferenced.pdf', size: 5 * MB },
  ],
  posts: [
    { id: 'p1', kind: 'research', status: 'published', title: 'Published 1', attachment_url: baseUrl + 'reports/shared.pdf', body: `See figure ${baseUrl}reports/body-embedded.png and external ${otherProjectUrl}reports/unreferenced.pdf.`, published_at: '2023-05-01T00:00:00Z', deleted_at: null },
    { id: 'p2', kind: 'research', status: 'published', title: 'Published 2', attachment_url: baseUrl + 'reports/shared.pdf', body: '', published_at: '2026-11-01T00:00:00Z', deleted_at: null },
    { id: 'p3', kind: 'research', status: 'draft', title: 'Old Trash', attachment_url: baseUrl + 'reports/trashed-only.pdf', body: '', deleted_at: '2026-10-01T00:00:00Z' },
  ],
  revisions: [
    { id: 'r1', post_id: 'p1', snapshot: { attachment_url: baseUrl + 'reports/revision-only.pdf', body: '' } },
  ],
  dbStatus: 'actual',
  dbActualBytes: 27867857,
});

assert.equal(protectedRefs.storage.fileCount, 5); // Duplicate path deduplicated
assert.equal(protectedRefs.storage.bytes, 31 * MB);
assert.equal(protectedRefs.storage.breakdown.activeCount, 2); // shared.pdf + body-embedded.png
assert.equal(protectedRefs.storage.breakdown.revisionCount, 1); // revision-only.pdf preserved!
assert.equal(protectedRefs.storage.breakdown.trashedCount, 1);
assert.equal(protectedRefs.storage.breakdown.unreferencedCount, 1); // external project URL did NOT falsely reference unreferenced.pdf
assert.deepEqual(
  protectedRefs.recommendations.map(r => r.code),
  ['trash-old', 'unreferenced-files', 'old-or-large-reports', 'free-tier-pause']
);

// 6. Partial Storage / missing metadata / reference query failure MUST block unreferenced-file cleanup recommendation
const partialRefs = usage.classifyUsage({
  now, projectUrl,
  files: [{ path: 'reports/maybe-orphan.pdf', size: 50 * MB }],
  refsComplete: false,
  refsIssues: ['수정 이력 조회 실패'],
});
assert.equal(partialRefs.storage.breakdown.unreferencedCount, 0);
assert.equal(partialRefs.storage.breakdown.unknownCount, 1);
assert.ok(partialRefs.recommendations.some(r => r.code === 'incomplete-scan'));
assert.ok(!partialRefs.recommendations.some(r => r.code === 'unreferenced-files'));

const partialStorage = usage.classifyUsage({
  now, projectUrl,
  files: [
    { path: 'reports/big.pdf', size: 820 * MB },
    { path: 'reports/no-meta.pdf', size: null },
  ],
  storageComplete: false,
  storageTruncatedReasons: ['파일 수 상한(2000개) 도달'],
});
assert.equal(partialStorage.storage.state, 'partial');
assert.equal(partialStorage.storage.percent, null); // Never claims full bucket %
assert.equal(partialStorage.storage.displayCenter, '≥82%');
assert.equal(partialStorage.bannerNeeded, true); // Confirmed floor >= 80% triggers advisory banner
assert.match(partialStorage.bannerMessage, /최소 82%/);
assert.ok(!partialStorage.recommendations.some(r => r.code === 'unreferenced-files'));

console.log('PASS v3.0.2 free-tier usage calculator: DB states, SI units, thresholds, revision/body refs, partial-scan guards');

// Exercise the actual private Studio readers without exposing a production test API.
const {readFileSync}=await import('node:fs');
const {runInNewContext}=await import('node:vm');
const source=readFileSync(new URL('../js/cms-studio.js',import.meta.url),'utf8');
let storageList,selectPage;
const client=()=>({
 storage:{from:()=>({list:(prefix,opts)=>storageList(prefix,opts)})},
 from:table=>({select:(columns,options)=>({
  order(key){this.key=key;return this;},
  range(from,to){return selectPage({table,columns,options,key:this.key,from,to});}
 })})
});
const readers=runInNewContext(`(()=>{
 ${source.match(/const missingPhotoColumn=.*;/)[0]}
 ${source.slice(source.indexOf('  const USAGE_TIMEOUT_MS'),source.indexOf('  function setDonut'))}
 return {listStorageFiles,readRefRows,usageRequest};
})()`,{window:{SFC_USAGE:usage},client,setTimeout,clearTimeout,AbortController});
const active=Object.assign(()=>true,{request:factory=>factory()});
const file=i=>({name:'file-'+i,id:'id-'+i,metadata:{size:1}});
const folder=i=>({name:'dir-'+i,id:null,metadata:null});
async function list(items,pageSize=100){
 storageList=typeof items==='function'?items:(_,o)=>({data:items.slice(o.offset,o.offset+o.limit)});
 return readers.listStorageFiles(active,pageSize);
}
const fixture=n=>Array.from({length:n},(_,i)=>file(i));
for(const n of [1999,2000,2001]){
 const r=await list(fixture(n));
 assert.equal(r.complete,n<2000,'file cap '+n);
 assert.equal(r.files.length,Math.min(n,2000));
 if(!r.complete)assert.match(r.truncatedReasons.join(),/파일/);
}
// Two-item pages isolate the request limit from the lower production file cap.
for(const n of [97,98,99,100,101]){
 const r=await list(fixture(n),2);
 assert.equal(r.complete,n<100,'request cap '+n);
 if(!r.complete)assert.match(r.truncatedReasons.join(),/요청/);
}
for(const n of [19,20]){
 const r=await list(prefix=>({data:prefix?[]:Array.from({length:n},(_,i)=>folder(i))}));
 assert.equal(r.complete,n===19); // root counts as one
}
for(const n of [4,5]){
 const r=await list(prefix=>({data:prefix.split('/').filter(Boolean).length<n?[folder(0)]:[]}));
 assert.equal(r.complete,n===4);
}
assert.equal((await list([])).complete,true);
for(const response of [{data:null},{data:{}},{data:[{}]},{data:[{name:'bad'}]}, {data:[file(1),file(1)]}]){
 assert.equal((await list(()=>response)).complete,false);
}
for(const next of [{error:{message:'failed'}},{data:fixture(100)}]){
 const r=await list((_,o)=>o.offset?next:{data:fixture(100)});
 assert.equal(r.complete,false);assert.equal(r.files.length,100);
}
const read=fn=>{selectPage=fn;return readers.readRefRows('cms_people','id,photo_url',active,'id');};
for(const response of [{data:null,error:null},{data:{}},{data:[null],count:1},{data:[{}],count:1},{data:[],count:1}]){
 assert.equal((await read(()=>response)).complete,false);
}
for(const code of ['42501','42703','PGRST204']){
 const r=await read(({columns,key,options})=>{
  assert.equal(key,'id');assert.equal(options.count,'exact');
  return columns==='id'?{data:[],count:0}:{error:{code,message:code==='PGRST204'?"Could not find the 'photo_url' column of 'cms_people' in the schema cache":'column cms_people.photo_url does not exist'}};
 });
 assert.equal(r.complete,code!=='42501');
}
for(const [last,count,ok] of [[500,501,true],[0,501,false],[500,502,false]]){
 const r=await read(({from})=>from?{data:[{id:last,photo_url:null}],count}:
  {data:fixture(500).map((_,id)=>({id,photo_url:null})),count:501});
 assert.equal(r.complete,ok);
}
for(const n of [null,NaN,Infinity,-1,0.5,Number.MAX_SAFE_INTEGER+1,'9007199254740992']){
 assert.equal(usage.parseByteCount(n),null);assert.equal(usage.formatBytes(n),'—');
}
const classify=options=>usage.classifyUsage({projectUrl,now,files:[{path:'a (b)+#.pdf',size:1}],...options});
const deepUrl=baseUrl+'a%20(b)%2B%23.pdf?download=1';
let deep={url:deepUrl};
for(let i=0;i<30;i++)deep={children:[deep]};
assert.equal(classify({settings:[{value:deep}]}).storage.breakdown.activeCount,1);
assert.equal(classify({revisions:[{snapshot:deep}]}).storage.breakdown.revisionCount,1);
assert.equal(classify({posts:[{body:'See '+deepUrl}]}).storage.breakdown.activeCount,1);
for(const options of [{projectUrl:''},{settings:[{value:Array(110000).fill('')}]},{settings:[{value:'x'.repeat(2000001)}]}]){
 const r=classify(options);assert.equal(r.refsComplete,false);
 assert.equal(r.storage.breakdown.unreferencedCount,0);
}
const floor=classify({files:[{path:'a',size:806*MB},{path:'b',size:null}],storageMissingSizeCount:1});
assert.equal(floor.storage.missingSizeCount,1);
assert.equal(floor.storage.displayCenter,'≥80%');assert.match(floor.bannerMessage,/최소 80%/);
assert.equal(classify({files:[{path:'a',size:Number.MAX_SAFE_INTEGER},{path:'b',size:1}]}).storage.complete,false);
for(const percent of [70,80,85,95,100,101]){
 const r=classify({files:[{path:'a',size:percent*GB/100}],dbStatus:'actual',dbActualBytes:percent*5*MB});
 assert.equal(r.storage.percent,percent);assert.equal(r.db.percent,percent);
 assert.equal(r.storage.arcPercent,Math.min(percent,100));assert.equal(r.bannerNeeded,percent>=80);
}
const report={kind:'research',status:'published',published_at:'2024-12-20',attachment_url:baseUrl+'a.pdf'};
const reports=posts=>classify({posts,files:[{path:'a.pdf',size:11*MB}]}).recommendations.find(r=>r.code==='old-or-large-reports');
assert.equal(reports([{...report,status:'draft'},{...report,scheduled_at:'2030-01-01'},{...report,published_at:'2030-01-01'}]),undefined);
assert.equal(reports([report,report]).items.filter(i=>i.detail.includes('11.0 MB')).length,1);
for(const count of [2000,2001]){
 const result=await read(({from})=>({data:Array.from({length:500},(_,i)=>({id:i+from,photo_url:null})),count}));
 assert.equal(result.complete,count===2000);
}
const controller=new AbortController();
let aborted=false;
const stalled=readers.usageRequest(controller.signal,Date.now()+10000,()=>({
 abortSignal(signal){signal.addEventListener("abort",()=>{aborted=true;});return new Promise(()=>{});}
}));
await Promise.resolve();
controller.abort();
await assert.rejects(stalled);
assert.equal(aborted,true);
await assert.rejects(readers.usageRequest(new AbortController().signal,Date.now()-1,()=>assert.fail()));
assert.equal(classify({files:[{path:"a",size:1}],storageComplete:false}).storage.remainingBytes,null);
assert.equal(classify({posts:[{deleted_at:new Date(now-30*86400000).toISOString()}]}).recommendations[0].code,"trash-old");
assert.equal(classify({posts:[{...report,published_at:"2024-12-21"}]}).recommendations.some(r=>r.code==="old-or-large-reports"),false);
assert.equal(classify({posts:[report]}).recommendations.find(r=>r.code==="old-or-large-reports").code,"old-or-large-reports");
console.log('PASS independent usage limits, paging, references, byte safety, floors and retention');
