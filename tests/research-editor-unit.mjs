import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const scope={};
for(const file of ['research-rich','research-editor'])vm.runInNewContext(readFileSync(`js/${file}.js`,'utf8'),scope);
const editor=scope.SFC_RESEARCH_EDITOR,rich=scope.SFC_RESEARCH_RICH;
const blocks=[
 {type:'table',head:['TEST A','TEST B'],rows:[['pipe | and \\','0'],['-1.200','missing']]},
 {type:'metrics',title:'TEST ONLY · % · 2020',values:[{label:'TEST',value:'1.200%',detail:'synthetic p.TEST'}]},
 {type:'bars',title:'TEST ONLY · units · 2020',values:[{label:'TEST',value:'-0.2500',detail:'synthetic p.TEST'}]},
 {type:'note',title:'TEST ONLY',text:'Caveat\nNo causal conclusion'},
 {type:'quote',text:'TEST ONLY quotation\nsecond line'},
 {type:'formula',title:'TEST ONLY',text:'x = a + b\nnot a verified calculation'}
];
for(const block of blocks){
 const raw=editor.encode(block);assert.equal(rich.parse(raw).ok,true,block.type);
 const document='Intro\n\n'+raw+'\n\nTail';
 const found=editor.components(document);assert.equal(found.length,1,block.type);
 assert.equal(document.slice(found[0].start,found[0].end),raw);
 const again=editor.encode(found[0].block);assert.equal(again,raw,block.type);
}
for(const block of [
 {type:'table',head:['A\nB','C'],rows:[['1','2']]},
 {type:'table',head:['A','B'],rows:[['1']]},
 {type:'table',head:['A','B'],rows:Array(61).fill(['1','2'])},
 {type:'bars',values:[{label:'A',value:'NaN'}]},
 {type:'bars',values:Array(17).fill({label:'A',value:'1'})},
 {type:'metrics',values:Array(9).fill({label:'A',value:'1'})},
 {type:'note',text:':::end\nMust not terminate hidden content'},
 {type:'unknown',text:'TEST'}
])assert.throws(()=>editor.encode(block));
const tsvTable=editor.parseDelimited('항목\t2024\t2025\n매출\t100\t120\n영업이익\t10\t-5\n순이익\t8\t-7','table');
assert.equal(tsvTable.head.length,3);assert.equal(tsvTable.rows.length,3);assert.equal(tsvTable.rows[1][2],'-5');
const csvQuoted=editor.parseDelimited('"구분, 단위",값\n"A, B",1.25\nC,-0.5','table');
assert.deepEqual([...csvQuoted.head],['구분, 단위','값']);assert.deepEqual([...csvQuoted.rows[0]],['A, B','1.25']);
const barsPaste=editor.parseDelimited('시나리오 A\t12.5\t기준\n시나리오 B\t-4.2\t하방\n시나리오 C\t0\t중립\n시나리오 D\t6.8\t상방','bars');
assert.equal(barsPaste.values.length,4);assert.equal(barsPaste.values[1].value,'-4.2');
for(const [raw,kind] of [
 ['','table'],
 ['단일행\t값','table'],
 ['A\tB\n1','table'],
 ['1\t2\t3\t4\t5\t6\t7\t8\t9\n1\t2\t3\t4\t5\t6\t7\t8\t9','table'],
 ['"unclosed,quote\n1,2','table'],
 ['항목\tNaN\t오류','bars'],
 ['단일열','metrics'],
 ['A\tB','note']
])assert.throws(()=>editor.parseDelimited(raw,kind),kind+':'+raw);
console.log('PASS RH-C / Studio B+: six component roundtrips, TSV/CSV paste, exact ranges, escaped values, rejected malformed/oversized inputs');
