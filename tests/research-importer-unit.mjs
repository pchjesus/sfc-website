import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const scope={crypto:globalThis.crypto,TextEncoder};
vm.runInNewContext(readFileSync('js/research-rich.js','utf8'),scope);
vm.runInNewContext(readFileSync('js/research-importer.js','utf8'),scope);
const parse=scope.SFC_RESEARCH_IMPORTER.parse;
const valid={schema_version:'0.1',kind:'research',source:{filename:'TEST ONLY'},article:{title:'TEST ONLY report',body:'Synthetic content'},evidence:[{claim:'Test claim',locator:'p.1',review_status:'unverified'}],references:[],issues:[]};
const cases=[
 ['valid',valid,true],['bad version',{...valid,schema_version:'2'},false],
 ['public status',{...valid,status:'published'},false],
 ['attachment',{...valid,article:{...valid.article,attachment_url:'https://example.invalid'}},false],
 ['HTML',{...valid,article:{...valid.article,body:'<script>alert(1)</script>'}},false],
 ['unsafe URL',{...valid,article:{...valid.article,body:'javascript:alert(1)'}},false],
 ['verified claim',{...valid,evidence:[{claim:'x',review_status:'verified'}]},false],
 ['missing body',{...valid,article:{title:'Test title'}},false],
 ['oversized title',{...valid,article:{...valid.article,title:'x'.repeat(181)}},false],
 ['too many evidence',{...valid,evidence:Array(101).fill({claim:'x'})},false]
];
for(const [name,value,expected] of cases){assert.equal(parse(JSON.stringify(value)).ok,expected,name);console.log('PASS importer '+name);}
// Studio B+ integration: only a whole-document JSON fence is stripped.
assert.equal(parse('```json\n'+JSON.stringify(valid)+'\n```').ok,true,'JSON fenced answer');
assert.equal(parse('```\n'+JSON.stringify(valid)+'\n```').ok,true,'unlabelled fenced answer');
assert.equal(parse('```javascript\n'+JSON.stringify(valid)+'\n```').ok,false,'other languages rejected');
assert.equal(parse('```json\n'+JSON.stringify(valid)+'\n```\nATTACK').ok,false,'trailing content rejected');
assert.equal(parse('```json\n'+JSON.stringify({...valid,status:'published'})+'\n```').ok,false,'fenced content still subject to publish guard');
assert.equal(parse('{broken').ok,false);
assert.equal(parse('x'.repeat(600001)).ok,false);
assert.equal(parse(JSON.stringify(valid)).article.title,valid.article.title);
assert.equal(parse('{"schema_version":"0.1","__proto__":{},"kind":"research"}').ok,false);
console.log('PASS importer malformed/oversized/prototype inputs and mapping');

const ri=scope.SFC_RESEARCH_IMPORTER;
assert.notEqual(ri.promptFor('company'),ri.promptFor('macro'));
assert.match(ri.promptFor('general'),/:::metrics/);
assert.match(ri.promptFor('company'),/:::bars/);
assert.match(ri.promptFor('macro'),/원문 위치/);

const reviewed=parse(JSON.stringify({...valid,source:{written_date:'2026-02-30'},evidence:[{review_status:'unverified',claim:'ratio',locator:'p.1',value:'20%',unit:'KRW'}]}));
assert.equal(reviewed.ok,true);assert.ok(reviewed.warnings.some(x=>x.includes('날짜')));assert.ok(reviewed.warnings.some(x=>x.includes('단위')));
assert.equal(ri.selectFields(reviewed,[]).title,valid.article.title);
assert.equal(ri.selectFields(reviewed,[]).research_author,'');
assert.equal(parse(JSON.stringify(ri.reviewExport(reviewed))).ok,true);
console.log('PASS R3 prompt types, dates, units, field selection and review reimport');

const inconsistent=parse(JSON.stringify({...valid,evidence:[{review_status:'unverified',claim:'ratio',locator:'p.1',period:'2026',unit:'%',value:'20'},{review_status:'unverified',claim:'ratio',locator:'p.1',period:'2026',unit:'%',value:'30'}]}));
assert.ok(inconsistent.warnings.some(x=>x.includes('서로 다릅니다')));

for(const type of ['company','industry','macro','qualitative','mixed','sparse']){
 assert.match(ri.promptFor(type),/원문/);
 assert.match(ri.promptFor(type),/issues/);
 const original={...valid,article:{...valid.article,body:'TEST ONLY '+type+'\n질문과 한계만 확인된 연구'},issues:[{category:'editorial',message:'원문 대조 필요',locator:'p.TEST'}]};
 const result=parse(JSON.stringify(original));assert.equal(result.ok,true);
 assert.equal(result.article.body,original.article.body);
 const roundtrip=parse(JSON.stringify(ri.reviewExport(result)));
 assert.deepEqual(roundtrip.article,result.article);assert.deepEqual(roundtrip.issues,result.issues);
 assert.ok(result.warnings.some(v=>v.includes('원저자 주장')));
}
assert.notEqual(ri.promptFor('qualitative'),ri.promptFor('company'));
assert.match(ri.promptFor('sparse'),/결측값을 0으로/);
const later=parse(JSON.stringify({...valid,source:{written_date:'2025-01-01',data_date:'2025-02-01'}}));
assert.ok(later.warnings.some(v=>v.includes('사후 자료')));
const malformed=parse(JSON.stringify({...valid,article:{...valid.article,body:':::bars Invalid\nA | NaN\n:::end'}}));
assert.equal(malformed.ok,true);assert.equal(malformed.structureErrors[0].line,1);
assert.equal(ri.reviewExport(malformed).article.body,':::bars Invalid\nA | NaN\n:::end');
console.log('PASS RH-B: six research types, unverified evidence, source dates and lossless review roundtrip');


assert.match(ri.promptFor("company"),/:::table-column/);
assert.match(ri.promptFor("company"),/:::bars-vertical/);
const variantJson={...valid,article:{...valid.article,body:":::table-column\n| 항목 | 값 |\n| --- | --- |\n| 테스트 | 12 |\n:::end\n\n:::bars-vertical TEST\nA | -1.500 | TEST\n:::end"}};
const variantResult=parse(JSON.stringify(variantJson));
assert.equal(variantResult.ok,true,"styled AI result still follows RI 0.1");
assert.equal(ri.selectFields(variantResult,["research_author"]).body,variantJson.article.body,"styled text is not modified");
assert.equal(ri.reviewExport(variantResult).article.body,variantJson.article.body,"styled source preserved on export");
console.log("PASS Importer: optional visual format instructions and lossless RI 0.1 JSON roundtrip");

const withBody=body=>parse(JSON.stringify({...valid,article:{...valid.article,body}}));
for(const body of ['Data: DART','p<0.05','a<b<c','A < B 및 C > D','x<y && z>0','매출 < 비용, 부채 > 자산']){
 assert.equal(withBody(body).ok,true,body);
}
for(const body of ['<img src=x onerror=alert(1)>','<!-- test -->','<svg/onload=x>','ONCLICK = x','JaVa\nScRipt :x','vbscript:x','java&#x73;cript&colon;x','d&#97;ta:text/html,x','DATA : image/svg+xml,x','data:,x','data:;base64,QQ==','&lt;script&gt;','< script >','<script x="<">','java&Tab;script&#58;x','Vb ScrIpt&colon;x','java\u0000script:x']){
 assert.equal(withBody(body).ok,false,body);
}
const syntax=parse('{\n"PRIVATE": 1,}').errors.join();
assert.match(syntax,/2행 14열/);
assert.doesNotMatch(syntax,/PRIVATE/);
for(const message of [syntax,withBody("<b>PRIVATE</b>").errors.join(),withBody("PRIVATE".repeat(8000)).errors.join()]){
 assert.match(message,/결과 검토/);
 assert.doesNotMatch(message,/PRIVATE/);
}
const unknown=parse(JSON.stringify({...valid,PRIVATE:"PRIVATE"})).errors.join();
assert.match(unknown,/허용되지 않는 필드/);
assert.doesNotMatch(unknown,/PRIVATE/);
assert.match(parse('```json\n{\n"PRIVATE": 1,}\n```').errors.join(),/3행 14열/);
assert.doesNotMatch(parse('{\n"PRIVATE": }').errors.join(),/PRIVATE/);
const badTable=withBody('| A | B |\n| X | Y |');
assert.equal(badTable.ok,true);
assert.equal(badTable.structureErrors[0].endLine,2);
assert.equal(ri.selectFields(badTable,[]).body,'| A | B |\n| X | Y |');
for(const key of ['references','issues','evidence']){
 const list=n=>parse(JSON.stringify({...valid,[key]:Array(n).fill(key==='evidence'?{review_status:'needs_review'}:{})}));
 assert.equal(list(100).ok,true);
 const over=list(101);
 assert.equal(over.ok,false);
 assert.match(over.errors.join(),/100개/);
 if(key==='references')assert.doesNotMatch(over.warnings.join(),/참고문헌 목록이 없습니다/);
 if(key==='evidence')assert.doesNotMatch(over.warnings.join(),/근거 목록이 없습니다/);
}
for(const [key,max] of Object.entries({body:50000,research_method:2000,research_limitations:2000})){
 const limited=n=>parse(JSON.stringify({...valid,article:{...valid.article,[key]:'X'.repeat(n)}}));
 assert.equal(limited(max).ok,true);
 assert.ok(limited(max+1).errors.join().includes(String(max)));
}
for(const term of ['600,000','8열','60행','16개','8개','100개','동의','익명'])assert.ok(ri.prompt.includes(term),term);
for(const [kind,max] of [['metrics',8],['bars',16]]){
 const block=n=>withBody(':::'+kind+' TEST\n'+'X | 1\n'.repeat(n)+':::end');
 assert.equal(block(max).structureErrors.length,0);
 assert.ok(block(max+1).structureErrors[0].message.includes(String(max)));
}
console.log('PASS B04/B07/B12/B13 synthetic import boundaries');

for(const review_status of [undefined,""," ","verified"]){
 const rejected=parse(JSON.stringify({...valid,evidence:[{claim:"TEST",review_status}]}));
 assert.equal(rejected.ok,false);
 assert.match(rejected.errors.join(),/review_status/);
}
const dated={...valid,source:{written_date:"",data_date:"2030-01-01"},
 article:{...valid.article,body:"Forecast 2040, 2040-01-02"},
 references:[{citation:"TEST 2040, 2030-02-30"}],
 evidence:[{...valid.evidence[0],period:"2030-01-01"}]};
const dates=value=>parse(JSON.stringify(value)).warnings.filter(x=>x.includes("retrospective")).length;
assert.equal(dates(dated),0);
const laterDates={...dated,references:[{citation:"TEST 2030-01-02"}],evidence:[{...dated.evidence[0],locator:"2031-01-01"}]};
assert.equal(dates(laterDates),2);
assert.equal(dates({...laterDates,source:{data_date:""}}),0);
const data=ri.reviewExport(parse(JSON.stringify({...laterDates,issues:[{severity:"info",category:"TEST"}]})));
const record={ri:data,edition:"TEST",sourceSha:"a".repeat(64),items:ri.reviewItems(data),
 rights:{scope:"full",web:true,names:true,pdf:true,thirdParty:true,original:true,approver:"TEST",date:"2030-01-01",note:"TEST"}};
assert.equal(record.items[0].group,"check");
assert.ok(ri.reviewBlock(record));
for(const item of record.items)Object.assign(item,{decision:"resolved",owner:"TEST",note:"TEST",at:new Date().toISOString()});
assert.equal(ri.reviewBlock(record),"");
const draft=data.article;
const file=x=>({name:"TEST",type:"application/pdf",arrayBuffer:async()=>new Uint8Array([x]).buffer});
const reviewFile=JSON.stringify(await ri.makeBundle(record,"TEST",draft,[file(1)]));
const restored=await ri.readBundle(reviewFile,"TEST",draft,[file(1)]);
assert.equal(restored.stale,false);
assert.equal(JSON.stringify(restored.bundle.record),JSON.stringify(record));
for(const changed of [{...draft,body:"edited"},{...draft,research_author:"changed"}])
 assert.equal((await ri.readBundle(reviewFile,"TEST",changed,[file(1)])).stale,true);
assert.equal((await ri.readBundle(reviewFile,"TEST",draft,[file(2)])).stale,true);
await assert.rejects(ri.readBundle(reviewFile,"COPY",draft,[file(1)]));
await assert.rejects(ri.readBundle(reviewFile.replace("resolved","deferred"),"TEST",draft,[file(1)]));
console.log("PASS RP-4H3 status, precise dates, private review roundtrip and invalidation");

const minimal=structuredClone(record);
minimal.edition="";minimal.rights.note="";
for(const item of minimal.items){item.note="";item.owner="";}
assert.equal(ri.reviewBlock(minimal),"");
for(const key of ["web","names","pdf","thirdParty","original","approver","date"]){
 const rights={...minimal.rights,[key]:key==="date"?"2030-02-30":key==="approver"?" ":false};
 assert.ok(ri.reviewBlock({...minimal,rights}),key);
}
for(const group of ["block","check"]){
 for(const decision of ["pending","deferred"]){
  assert.match(ri.reviewBlock({...minimal,items:[{...minimal.items[0],group,decision}]}),/미해결/);
 }
}
console.log("PASS optional review notes, mandatory decisions and publication rights");
