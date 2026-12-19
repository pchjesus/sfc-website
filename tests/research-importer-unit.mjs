import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const scope={};vm.runInNewContext(readFileSync('js/research-importer.js','utf8'),scope);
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

const reviewed=parse(JSON.stringify({...valid,source:{written_date:'2026-02-30'},evidence:[{claim:'ratio',locator:'p.1',value:'20%',unit:'KRW'}]}));
assert.equal(reviewed.ok,true);assert.ok(reviewed.warnings.some(x=>x.includes('날짜')));assert.ok(reviewed.warnings.some(x=>x.includes('단위')));
assert.equal(ri.selectFields(reviewed,[]).title,valid.article.title);
assert.equal(ri.selectFields(reviewed,[]).research_author,'');
assert.equal(parse(JSON.stringify(ri.reviewExport(reviewed))).ok,true);
console.log('PASS R3 prompt types, dates, units, field selection and review reimport');

const inconsistent=parse(JSON.stringify({...valid,evidence:[{claim:'ratio',locator:'p.1',period:'2026',unit:'%',value:'20'},{claim:'ratio',locator:'p.1',period:'2026',unit:'%',value:'30'}]}));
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
vm.runInNewContext(readFileSync('js/research-rich.js','utf8'),scope);
const malformed=parse(JSON.stringify({...valid,article:{...valid.article,body:':::bars Invalid\nA | NaN\n:::end'}}));
assert.equal(malformed.ok,true);assert.ok(malformed.warnings.some(v=>v.includes('본문 1행')));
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
