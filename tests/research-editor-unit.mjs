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

same(editor.parseClipboard('A\t"\tC\nB\t"\tD'),{format:'tsv',rows:[['A','"','C'],['B','"','D']]},'cross-row ditto marks cannot merge rows');
same(editor.parseClipboard('A\t"\nB\t"'),{format:'tsv',rows:[['A','"'],['B','"']]},'last-column ditto marks remain literal');
same(editor.parseClipboard('A\tB\n"TEST"\t1'),{format:'tsv',rows:[['A','B'],['"TEST"','1']]},'literal word quotes preserved');
same(editor.parseClipboard('A\tB\n"said ""hi"""\t1'),{format:'tsv',rows:[['A','B'],['said "hi"','1']]},'spreadsheet escaped quotes still decode');
assert.throws(()=>editor.parseClipboard('A\t"\nline\nB\t"'),/안전하게/,'ambiguous ragged quote input fails closed');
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
same(advice('1,200'),[]);
assert.match(advice('1,20')[0].message,/천 단위/);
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

const LS=String.fromCharCode(0x2028),PS=String.fromCharCode(0x2029);
const column=lines=>({format:'lines',rows:lines.map(line=>[line])});
for(const lines of [['1,200억','3,400억','5,600억'],['(1,200)','(3,400)'],['$1,200','$3,400','$5,600'],['1,200%','3,400%'],['1,234,567원','2,345,678원'],['-1,200.50','+3,400']])
 same(editor.parseClipboard(lines.join('\n')),column(lines),'one copied column of grouped figures stays one column: '+lines[0]);
same(editor.parseClipboard('1,200\n3,400\nN/A, 미공시'),{...column(['1,200','3,400','N/A, 미공시']),alternative:[['1','200'],['3','400'],['N/A',' 미공시']]},'mixed lines stay one column; comma split is only offered');
same(editor.parseClipboard('TEST 도시, KR\nTEST 도시, JP'),{...column(['TEST 도시, KR','TEST 도시, JP']),alternative:[['TEST 도시',' KR'],['TEST 도시',' JP']]});
same(editor.parseClipboard('a,b\nc,d\n\n'),{...column(['a,b','c,d']),alternative:[['a','b'],['c','d']]});
same(editor.parseClipboard('"가상 A사",100,200\n"가상 B사",300,400'),{...column(['"가상 A사",100,200','"가상 B사",300,400']),alternative:[['가상 A사','100','200'],['가상 B사','300','400']]},'quoted CSV with a possible grouped number is not split silently');
same(editor.parseClipboard('"가상 A사","1,200",5\n"가상 B사","3,400",6'),{format:'csv',rows:[['가상 A사','1,200','5'],['가상 B사','3,400','6']]},'quoted figures keep their commas');
same(editor.parseClipboard('a,b\nc'),column(['a,b','c']),'uneven comma counts are never offered as columns');
const trio={type:'metrics',title:'',values:['가상 A사','가상 B사','가상 C사'].map(label=>({label,value:'',detail:''}))};
const units=editor.paste(trio,0,1,editor.parseClipboard('1,200억\n3,400억\n5,600억').rows);
same(units.block.values.map(v=>[v.label,v.value,v.detail]),[['가상 A사','1,200억',''],['가상 B사','3,400억',''],['가상 C사','5,600억','']],'the reviewed P1 case: values keep their meaning');
same([units.cols,units.rows,units.replaced],[0,0,0]);
const flood=editor.parseClipboard(Array.from({length:130000},(_,i)=>'r'+i+'\tx').join('\n'));
assert.equal(flood.rows.length,130000);
const untouched=plain(grid);
assert.throws(()=>editor.paste(grid,1,0,flood.rows),/2열 130000행.*최대 8열·60행/s);
same(grid,untouched);
assert.throws(()=>editor.paste(grid,1,0,[['ok','line'+LS+'two']]),/1행 2열 칸에 보이지 않는 줄 나눔 문자/);
assert.throws(()=>editor.paste(grid,1,0,[['para'+PS+'graph','ok']]),/1행 1열 칸에 보이지 않는 줄 나눔 문자/);

for(const value of ['|','||','x|','\\\\|','x\\|','a|b','a\\|b','a\\','\\','|x']){
 for(const block of [
  {type:'table',head:['H1','H2'],rows:[[value,'k']]},{type:'table',head:['H1','H2'],rows:[['k',value]]},
  {type:'metrics',title:'',values:[{label:value,value:'1',detail:''}]},{type:'metrics',title:'',values:[{label:'L',value,detail:''}]},
  {type:'metrics',title:'',values:[{label:'L',value:'1',detail:value}]},{type:'bars',title:'',values:[{label:'L',value:'1',detail:value}]}]){
  const back=stable(block),cells=back.type==='table'?back.rows[0]:[back.values[0].label,back.values[0].rawValue??back.values[0].value,back.values[0].detail];
  assert.ok(cells.includes(value.trim()),'reads back as typed: '+JSON.stringify(value)+' in '+block.type);
 }
}
same(editor.components(editor.encode({type:'table',head:['H1','H2'],rows:[[' x ','k']]}))[0].block.rows,[['x','k']],'surrounding spaces are the only thing a cell loses');
assert.equal(editor.encode({type:'metrics',title:'',values:[{label:'가상 지표',value:'12.5%',detail:'출처 p.3 |'}]}),':::metrics\n가상 지표 | 12.5% | 출처 p.3 \\| |\n:::end');
assert.throws(()=>editor.encode({type:'table',head:['A'+LS+'x','B'],rows:[['1','2']]}),/제목 행 1열: .*U\+2028/);
assert.throws(()=>editor.encode({type:'table',head:['A','B'],rows:[['1','2'],['3'+LS,'4']]}),/2행 1열: /);
assert.throws(()=>editor.encode({type:'table',head:['A','B'],rows:[['1 '+PS+'z','2']]}),/1행 1열: /);
assert.throws(()=>editor.encode({type:'metrics',title:'',values:[{label:'A'+LS,value:'1',detail:''}]}),/1번 항목 이름: /);
assert.throws(()=>editor.encode({type:'bars',title:'TEST'+LS+'title',values:[{label:'A',value:'1',detail:''}]}),/제목: /);
assert.throws(()=>editor.encode({type:'quote',text:'first'+LS+'second'}),/다른 모양으로 읽힙니다/);
same(editor.problems({type:'table',head:['A','B'],rows:[['1'+LS+'2','3']]}).map(v=>[v.row,v.col,/줄 나눔 문자/.test(v.message)]),[[1,0,true]]);
same(editor.problems({type:'bars',title:'T'+PS,values:[{label:'A',value:'1'+LS,detail:''}]}).map(v=>[v.field||v.row+':'+v.col]),[['title'],['0:1']]);
const drift={};
drift.SFC_RESEARCH_RICH={parse:()=>({ok:true,issues:[],blocks:[{type:'table',head:['A','B'],rows:[['changed','2']]}]})};
vm.runInNewContext(readFileSync('js/research-editor.js','utf8'),drift);
assert.throws(()=>drift.SFC_RESEARCH_EDITOR.encode({type:'table',head:['A','B'],rows:[['1','2']]}),/1행 1열 칸을 저장 형식으로 그대로 옮길 수 없습니다.*「1」.*「changed」/s);
drift.SFC_RESEARCH_RICH={parse:()=>({ok:true,issues:[],blocks:[{type:'paragraph',text:'x'}]})};
assert.throws(()=>drift.SFC_RESEARCH_EDITOR.encode({type:'table',head:['A','B'],rows:[['1','2']]}),/다른 모양으로 읽힙니다/);

const lineup=raw=>plain(editor.components(raw).flatMap(v=>v.block.type==='quote'?v.block.text.split('\n').map(text=>({type:'quote',text})):[v.block]));
const drawn=raw=>plain(rich.parse(raw).blocks.filter(v=>['table','metrics','bars','note','quote','formula'].includes(v.type)));
const broken=' > 들여쓴 인용\n\n본문 문단\n\n:::note 닫지 않은 주의\n> 블록 안의 줄\n| A | B |\n| --- | --- |\n| 1 | 2 |';
same(editor.components(broken).map(v=>[v.block.type,v.line,v.block.text]),[['quote',1,'들여쓴 인용']],'nothing below an unclosed block is offered for editing');
const shifted='| 한 칸 |\n| --- |\n| 유효 A | 유효 B |\n| --- | --- |\n| 1 | 2 |\n\n문단\n\n:::formula 닫지 않음\n| 안쪽 A | 안쪽 B |\n| --- | --- |\n| 9 | 8 |';
same(editor.components(shifted).map(v=>[v.line,v.endLine,v.block.head]),[[3,5,['유효 A','유효 B']]],'a rejected heading pair does not hide the table the renderer draws next');
for(const raw of [article,broken,shifted,ragged,'> a\n>\n > b\n\n:::bars TEST\nA | x\n:::end\n\n:::metrics\nA | 1\n:::end\n| A | B |\n| --- | --- |\n| 1 | 2 |\n| 3 |\n\n:::note\nTEST\n:::end','| A | B |\n| --- | --- |\n'+Array.from({length:61},()=>'| 1 | 2 |').join('\n')+'\n\n> TEST','  :::formula TEST\n| a | b |\n| --- | --- |\n  :::end\n> q'])
 same(lineup(raw),drawn(raw),'editable elements are exactly the ones the renderer draws, in order');

const faulty='앞 문단\n\n:::bars TEST\nA | 12%\nB | 15%\n:::end\n\n뒤 문단';
assert.equal(editor.components(faulty).length,0);
same(editor.occupied(faulty).map(v=>[v.line,v.endLine,v.open]),[[3,6,false]]);
assert.equal(editor.place(faulty,faulty.indexOf('A | 12%')+2),faulty.indexOf(':::end')+6,'a new element goes below an invalid block, not into it');
const unclosed='앞 문단\n\n:::note 닫지 않음\n첫 줄\n둘째 줄';
same(editor.occupied(unclosed).map(v=>[v.line,v.open,v.end]),[[3,true,unclosed.length]]);
assert.equal(editor.place(unclosed,unclosed.length),unclosed.indexOf(':::note'),'an unclosed block is left intact: insert above it');
assert.equal(editor.place(unclosed,unclosed.indexOf('첫 줄')+1),unclosed.indexOf(':::note'));
assert.equal(editor.place(unclosed,3),4,'text above an unclosed block is placed as usual');
const rows='| 한 칸 |\n| --- |\n| x | y |\n\n> one\n> two\n\ntail';
assert.equal(editor.place(rows,rows.indexOf('| x')+2),rows.indexOf('| x | y |')+9,'rows the renderer rejects are still not split');
assert.equal(editor.place(rows,rows.indexOf('> one')+3),rows.indexOf('> two')+5);
console.log('PASS RH-C B+ review: one-column paste, huge clipboards, read-back check, renderer-aligned elements and safe placement');


const styledTable={type:"table",layout:"column",head:["TEST 항목","2024","2025"],rows:[["매출","100","125"],["이익","-2","+3.50"]]};
const styledBars={type:"bars",orientation:"vertical",title:"TEST · % · 2025",values:[{label:"가상 A",value:"-3.200",detail:"p.TEST"},{label:"가상 B",value:"+4.50",detail:"p.TEST"}]};
const styledTableRaw=editor.encode(styledTable),styledBarsRaw=editor.encode(styledBars);
assert.ok(styledTableRaw.startsWith(":::table-column\n"));
assert.ok(styledBarsRaw.startsWith(":::bars-vertical TEST"));
for(const [block,raw] of [[styledTable,styledTableRaw],[styledBars,styledBarsRaw]]){
 const article="INTRO\n\n"+raw+"\n\nOUTRO";
 const items=editor.components(article);
 assert.equal(items.length,1,block.type+" source range");
 assert.equal(article.slice(items[0].start,items[0].end),raw,"exact wrapper range");
 assert.equal(editor.encode(items[0].block),raw,"style survives parse/edit/save");
 assert.equal(editor.remove(article,items[0]).value,"INTRO\n\nOUTRO","delete affects only styled element");
}
assert.equal(editor.insertRow(styledTable,1).layout,"column","row operations keep presentation");
assert.equal(editor.removeColumn(styledTable,1).layout,"column","column operations keep presentation");
assert.equal(editor.moveRow(styledBars,0,1).orientation,"vertical","chart reorder keeps orientation");
assert.throws(()=>editor.encode({...styledTable,layout:"unexpected"}),/강조 방향/);
assert.throws(()=>editor.encode({...styledBars,orientation:"unexpected"}),/그래프 방향/);
const mixedStyled="앞 문단\n\n"+styledTableRaw+"\n\n"+styledBarsRaw+"\n\n뒤 문단";
same(editor.components(mixedStyled).map(x=>x.block.type),["table","bars"]);
assert.equal(editor.components(mixedStyled)[0].block.layout,"column");
assert.equal(editor.components(mixedStyled)[1].block.orientation,"vertical");
console.log("PASS Studio presentation: persisted style, editable source ranges, signed numbers and safe operations");

const rp3Bars={
 type:"bars",orientation:"vertical",title:"TEST · RP-3",
 reference:{rawValue:"100",value:100,label:"기준선 예시"},
 values:[{label:"항목 A",value:"220",detail:"유의"},{label:"항목 B",value:"-45",detail:"비유의",muted:true}]
};
const rp3Raw=editor.encode(rp3Bars);
assert.ok(rp3Raw.includes("::ref | 100 | 기준선 예시 | reference"));
assert.ok(rp3Raw.includes("| muted"));
const rp3Comps=editor.components("머리\n\n"+rp3Raw+"\n\n꼬리");
assert.equal(rp3Comps.length,1);
assert.equal(editor.encode(rp3Comps[0].block),rp3Raw,"RP-3 ::ref + muted exact round-trip");
const movedRp3=editor.moveRow(rp3Bars,0,1);
assert.equal(movedRp3.values[0].muted,true,"moveRow preserves muted flag");
assert.equal(movedRp3.values[1].muted,undefined,"moveRow preserves non-muted flag");
assert.throws(()=>editor.encode({...rp3Bars,reference:{rawValue:"100",label:""}}),/모두 입력/);
console.log("PASS RP-3 Studio editor: ::ref reference line and muted bar exact round-trip & row-op preservation");

const unusualRp3={...rp3Bars,reference:{rawValue:"-200",label:"기준 | \\ |"},values:[{label:"::ref",value:"10",detail:"설명",muted:true},{label:"B",value:"0",detail:""}]};
const unusualRaw=editor.encode(unusualRp3);
assert.equal(editor.encode(editor.components(unusualRaw)[0].block),unusualRaw);
assert.equal(editor.components(unusualRaw)[0].block.reference.label,unusualRp3.reference.label);
const insertedRp3=editor.insertRow(unusualRp3,0);
assert.equal(insertedRp3.values[0].muted,undefined);assert.equal(insertedRp3.values[1].muted,true);
const removedRp3=editor.removeRow(insertedRp3,0);
assert.equal(editor.encode(removedRp3),unusualRaw);
assert.equal(editor.encode(editor.moveRow(editor.moveRow(unusualRp3,0,1),1,-1)),unusualRaw);
console.log("PASS RP-3 reference escaping, legacy labels and insert/delete/move metadata");

for(const kind of ["bars","bars-vertical"]){
 const source=":::"+kind+" TEST\n::ref | 1,111 | limit | reference\nA | 22,222\nB | -3,333.5 | TEST | muted\n:::end";
 const graph=editor.components(source)[0].block;
 assert.equal(graph.reference.value,1111);
 assert.equal(graph.values[1].value,-3333.5);
 assert.equal(graph.values[1].rawValue,"-3,333.5");
 same(rich.parse(editor.encode(graph)).blocks[0],graph);
 for(const bad of ["1,23","1,000,","12,3456","1,,234","1,000%","Infinity","1,000e900"]){
  assert.equal(rich.parse(source.replace("22,222",bad)).ok,false,bad);
  assert.equal(rich.parse(source.replace("1,111",bad)).ok,false,bad);
 }
}
for(const kind of ["table","table-column"]){
 const source=":::"+kind+"\n::caption TEST\n::source TEST ONLY\n::highlight 2\n| A | B |\n| --- | --- |\n| X | 1 |\n| Y | 2 |\n:::end";
 const part=editor.components("before\n"+source+"\nafter")[0];
 assert.equal(part.line,2);assert.equal(part.endLine,10);
 const table=part.block;
 assert.equal(editor.encode(table),source);
 same(editor.insertRow(table,0).highlight,[3]);
 same(editor.removeRow(table,0).highlight,[1]);
 same(editor.moveRow(table,1,-1).highlight,[1]);
 assert.equal(rich.parse(source.replace("highlight 2","highlight 3")).ok,false);
}
console.log("PASS RP-4H4 grouped numbers and explicit table metadata roundtrip");
