import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const scope={};for(const name of ['research-rich','research-importer','research-editor'])vm.runInNewContext(readFileSync('js/'+name+'.js','utf8'),scope);
const cases=JSON.parse(readFileSync('tests/fixtures/research-cases.json','utf8'));
assert.equal(cases.length,6);
for(const test of cases){
 const input=JSON.stringify(test.payload),result=scope.SFC_RESEARCH_IMPORTER.parse(input);
 assert.equal(result.ok,true,test.type);
 assert.equal(result.article.body,test.payload.article.body);
 const rich=scope.SFC_RESEARCH_RICH.parse(result.article.body);assert.equal(rich.ok,true,test.type);
 const components=scope.SFC_RESEARCH_EDITOR.components(result.article.body);
 assert.deepEqual(Array.from(components,x=>x.block.type),test.expected_components);
 for(const item of components)assert.equal(scope.SFC_RESEARCH_RICH.parse(scope.SFC_RESEARCH_EDITOR.encode(item.block)).ok,true);
 assert.equal(JSON.stringify(scope.SFC_RESEARCH_IMPORTER.reviewExport(result)),JSON.stringify({
  schema_version:'0.1',kind:'research',source:result.source,article:result.article,evidence:result.evidence,references:result.references,issues:result.issues
 }));
 assert.equal(JSON.stringify(test.payload),input,'validation must not mutate input');
 if(['qualitative','sparse'].includes(test.type))assert.ok(!components.some(x=>['bars','metrics'].includes(x.block.type)));
 console.log('PASS RH-E synthetic '+test.type+': exact body, optional components and unverified review provenance');
}
