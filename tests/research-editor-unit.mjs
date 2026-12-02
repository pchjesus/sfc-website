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
console.log('PASS RH-C: six component roundtrips, exact ranges, escaped values, rejected malformed/oversized inputs');
