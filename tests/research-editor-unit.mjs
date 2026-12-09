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
const plain=value=>JSON.parse(JSON.stringify(value));
const same=(actual,expected,label)=>assert.deepEqual(plain(actual),plain(expected),label);
const stable=block=>{const raw=editor.encode(block),found=editor.components(raw);assert.equal(found.length,1);assert.equal(editor.encode(found[0].block),raw);return found[0].block;};
const blankTable=()=>({type:'table',head:['',''],rows:[['','']]});
const blankBars=()=>({type:'bars',title:'',values:[{label:'',value:'',detail:''}]});

same(editor.parseClipboard('TEST A\tTEST B\r\n1\t-2.5\r\n'),{format:'tsv',rows:[['TEST A','TEST B'],['1','-2.5']]},'spreadsheet rows');
same(editor.parseClipboard('"TEST, city",12\n"said ""hi""",3'),{format:'csv',rows:[['TEST, city','12'],['said "hi"','3']]},'quoted CSV');
same(editor.parseClipboard('1,200\n3,400'),{format:'lines',rows:[['1,200'],['3,400']]},'grouped numbers stay one column');
same(editor.parseClipboard('TEST sentence, with comma'),{format:'text',rows:[['TEST sentence, with comma']]},'ordinary text is left to the browser');
same(editor.parseClipboard('single cell\n'),{format:'text',rows:[['single cell']]},'one copied cell');
same(editor.parseClipboard('A\t"line one\nline two"\n1\t2'),{format:'tsv',rows:[['A','line one\nline two'],['1','2']]},'multiline cell is detected, not flattened');
same(editor.parseClipboard('A\tB\tC\n1\n\n'),{format:'tsv',rows:[['A','B','C'],['1','','']]},'ragged rows padded, trailing empty rows dropped');
same(editor.parseClipboard('"TEST" unbalanced\nnext'),{format:'lines',rows:[['"TEST" unbalanced'],['next']]},'literal quote characters survive');
same(editor.parseClipboard(null),{format:'text',rows:[['']]},'non-text clipboard');

const sheet=editor.parseClipboard('TEST\t2022\t2023\t2024\nA\t4.2\t5.1\t6.3\nB\t-1.5\t0.8\t2.4\nC\t3.0\t2.2\t-0.6').rows;
const pasted=editor.paste(blankTable(),0,0,sheet);
same([pasted.cols,pasted.rows,pasted.replaced,pasted.width,pasted.height],[2,2,0,4,4],'growth report');
same(stable(pasted.block),{type:'table',head:['TEST','2022','2023','2024'],rows:[['A','4.2','5.1','6.3'],['B','-1.5','0.8','2.4'],['C','3.0','2.2','-0.6']]},'3x4 table from a spreadsheet');
const offsetPaste=editor.paste(pasted.block,2,1,[['x','y','z'],['p','q','r'],['s','t','u']]);
same([offsetPaste.rows,offsetPaste.cols,offsetPaste.replaced],[1,0,6],'offset paste counts replaced cells');
same(offsetPaste.block.rows[3],['','s','t','u']);
const kept=plain(pasted.block);
assert.throws(()=>editor.paste(pasted.block,0,0,[Array(9).fill('x')]),/9열 1행.*최대 8열·60행/s);
assert.throws(()=>editor.paste(pasted.block,1,6,[['a','b','c']]),/9열/);
assert.throws(()=>editor.paste(pasted.block,1,0,Array.from({length:61},()=>['x'])),/61행/);
assert.throws(()=>editor.paste(pasted.block,1,0,[['ok','line one\nline two']]),/1행 2열 칸에 줄바꿈/);
same(pasted.block,kept,'rejected paste leaves the block untouched');
assert.equal(editor.paste(blankTable(),1,0,Array.from({length:60},()=>['a','b'])).block.rows.length,60);
const bars=editor.paste(blankBars(),0,0,[['A','6.3','FY TEST'],['B','-0.6',''],['C','-1.25','n=12'],['D','.5','']]);
same([bars.rows,bars.cols],[3,0]);
same(stable(bars.block).values.map(v=>[v.label,v.rawValue,v.value,v.detail]),[['A','6.3',6.3,'FY TEST'],['B','-0.6',-0.6,''],['C','-1.25',-1.25,'n=12'],['D','.5',0.5,'']],'signed decimal chart');
assert.throws(()=>editor.paste(blankBars(),0,0,[['a','1','x','extra']]),/4열 1행.*3열/s);
assert.throws(()=>editor.paste(blankBars(),0,0,Array.from({length:17},()=>['a','1'])),/최대 16개/);
assert.throws(()=>editor.paste({type:'metrics',title:'',values:[{label:'',value:'',detail:''}]},0,0,Array.from({length:9},()=>['a','1'])),/최대 8개/);

const grid={type:'table',head:['H1','H2','H3'],rows:[['a','b','c'],['d','e','f']]};
const frozen=plain(grid);
same(stable(editor.insertRow(grid,0)).rows,[['','',''],['a','b','c'],['d','e','f']]);
same(stable(editor.insertRow(grid,1)).rows,[['a','b','c'],['','',''],['d','e','f']]);
same(stable(editor.insertRow(grid,2)).rows,[['a','b','c'],['d','e','f'],['','','']]);
same(stable(editor.removeRow(grid,0)).rows,[['d','e','f']]);
same(stable(editor.moveRow(grid,0,1)).rows,[['d','e','f'],['a','b','c']]);
const widened=editor.insertColumn(grid,1);
same([widened.head,widened.rows],[['H1','','H2','H3'],[['a','','b','c'],['d','','e','f']]]);
assert.throws(()=>editor.encode(widened),/열 제목/);
same(stable({...widened,head:['H1','NEW','H2','H3']}).rows,[['a','','b','c'],['d','','e','f']]);
same(editor.insertColumn(grid,0).head,['','H1','H2','H3']);
same(editor.insertColumn(grid,3).head,['H1','H2','H3','']);
same(stable(editor.removeColumn(grid,1)),{type:'table',head:['H1','H3'],rows:[['a','c'],['d','f']]});
same(grid,frozen,'grid operations never mutate their input');
assert.throws(()=>editor.removeRow({type:'table',head:['A','B'],rows:[['1','2']]},0),/1개 이상/);
assert.throws(()=>editor.removeColumn({type:'table',head:['A','B'],rows:[['1','2']]},0),/2열 이상/);
assert.throws(()=>editor.insertColumn({type:'table',head:Array(8).fill('A'),rows:[Array(8).fill('1')]},8),/최대 8열/);
assert.throws(()=>editor.insertRow({type:'table',head:['A','B'],rows:Array(60).fill(['1','2'])},60),/최대 60행/);
assert.throws(()=>editor.insertRow({type:'bars',values:Array(16).fill({label:'A',value:'1',detail:''})},16),/최대 16개/);
assert.throws(()=>editor.moveRow(grid,0,-1),/옮길 자리/);
assert.throws(()=>editor.insertColumn(blankBars(),0));
const reordered=editor.moveRow(editor.components(':::bars TEST\nA | -0.2500 | first\nB | +3. | second\n:::end')[0].block,0,1);
assert.equal(editor.encode(reordered),':::bars TEST\nB | +3. | second\nA | -0.2500 | first\n:::end','moving keeps the exact number spelling');

const article='Intro TEST\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\nMiddle TEST\n:::bars TEST\nA | -1\n:::end\n\n> quoted TEST\n\nTail TEST';
const parts=editor.components(article);
same(parts.map(v=>[v.block.type,v.line,v.endLine]),[['table',3,5],['bars',8,10],['quote',12,12]]);
same(editor.remove(article,parts[0]),{value:'Intro TEST\n\nMiddle TEST\n:::bars TEST\nA | -1\n:::end\n\n> quoted TEST\n\nTail TEST',caret:10});
assert.equal(editor.remove(article,parts[1]).value,'Intro TEST\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\nMiddle TEST\n\n> quoted TEST\n\nTail TEST');
assert.equal(editor.remove(article,parts[2]).value,'Intro TEST\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\nMiddle TEST\n:::bars TEST\nA | -1\n:::end\n\nTail TEST');
for(const part of parts){
 const left=editor.components(editor.remove(article,part).value);
 same(left.map(v=>v.block.type),parts.filter(v=>v!==part).map(v=>v.block.type),'only the chosen component disappears');
}
const only=editor.components('| A | B |\n| --- | --- |\n| 1 | 2 |')[0];
same(editor.remove('| A | B |\n| --- | --- |\n| 1 | 2 |',only),{value:'',caret:0});
same(editor.remove('\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\nTail',{start:2,end:only.end+2}),{value:'Tail',caret:0});
same(editor.remove('Head\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n',{start:6,end:only.end+6}),{value:'Head',caret:4});

assert.equal(editor.place('Opening TEST\n\nClosing TEST',4,[]),12,'a caret inside a sentence moves to the end of that line');
assert.equal(editor.place('Opening TEST\n\nClosing TEST',14,[]),14,'line start is kept');
assert.equal(editor.place('Opening TEST',12,[]),12);
assert.equal(editor.place(article,parts[0].start+5,parts),parts[0].end,'a new component never splits an existing one');
assert.equal(editor.place(article,parts[0].start,parts),parts[0].start);

const ragged='| A | B |\n| --- | --- |\n| 1 | 2 |\n| trailing author text without a closing delimiter';
const exact=editor.components(ragged);
assert.equal(exact.length,1);
assert.equal(ragged.slice(exact[0].start,exact[0].end),'| A | B |\n| --- | --- |\n| 1 | 2 |','the editable range excludes text the table renderer does not own');
assert.equal(editor.components('| A | B |\n| text | text |\n| 1 | 2 |').length,0);

const advice=value=>plain(editor.problems({type:'bars',title:'',values:[{label:'TEST',value,detail:''}]}));
for(const value of ['-0.25','.5','+3.','0','12'])same(advice(value),[],value);
assert.match(advice('12.5%')[0].message,/12\.5 만 남기고, 단위\(%\)는 제목이나 설명/);
assert.match(advice('1,200')[0].message,/쉼표 없이.*1200/);
assert.match(advice('−3.2')[0].message,/빼기/);
assert.match(advice('NaN')[0].message,/0으로 바꾸지 말고/);
same(advice('12.5%').map(v=>[v.row,v.col]),[[0,1]]);
same(editor.problems({type:'metrics',title:'',values:[{label:'TEST',value:'12.5%',detail:''}]}),[]);
same(editor.problems({type:'metrics',title:'',values:[{label:'',value:'',detail:''},{label:'TEST',value:'',detail:''}]}).map(v=>[v.row,v.col]),[[1,1]],'an untouched empty item is skipped, not reported');
same(editor.problems({type:'metrics',title:'',values:[{label:'',value:'',detail:''}]}).map(v=>[v.row,v.col]),[[0,0],[0,1]]);
same(editor.problems({type:'bars',title:'',values:[{label:'',value:'',detail:'detail only'}]}).map(v=>[v.row,v.col]),[[0,0],[0,1]],'a detail without label and value is still author input');
const sparse={type:'bars',title:'TEST',values:[{label:'',value:'',detail:''},{label:'A',value:'-1',detail:''},{label:' ',value:'',detail:' '},{label:'B',value:'2',detail:'x'}]};
same(editor.compact(sparse).values.map(v=>v.label),['A','B']);
assert.equal(editor.encode(editor.compact(sparse)),':::bars TEST\nA | -1 | \nB | 2 | x\n:::end');
assert.equal(sparse.values.length,4);
const allEmpty=blankBars();assert.equal(editor.compact(allEmpty),allEmpty);assert.equal(editor.compact(grid),grid);
same(editor.problems({type:'table',head:['A',' '],rows:[['','']]}).map(v=>[v.row,v.col]),[[0,1]]);
same(editor.problems({type:'note',title:'T'.repeat(141),text:''}).map(v=>v.field),['title','text']);
same(editor.problems({type:'formula',title:'',text:'x'.repeat(3001)}).map(v=>v.field),['text']);
same(editor.problems({type:'quote',title:'',text:'TEST quotation'}),[]);
console.log('PASS RH-C B+: clipboard formats, lossless paste limits, row/column edits, exact removal and inline number guidance');
