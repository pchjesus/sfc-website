"use strict";
/* RH-C: bounded, local-only component editing. The article body stays the source of truth. */
(function(root){
  const rich=()=>root.SFC_RESEARCH_RICH;
  const names={table:"표",metrics:"핵심 지표",bars:"비교 그래프",note:"주의사항",quote:"인용",formula:"수식"};
  const marks={table:".sfc-rich-table-scroll",metrics:".sfc-rich-metrics",bars:".sfc-rich-bars",note:".sfc-rich-note",quote:".sfc-rich-quote",formula:".sfc-rich-formula"};
  const MAX_BODY=50000,MAX_COLS=8,MAX_ROWS=60,MAX_METRICS=8,MAX_BARS=16,MAX_TITLE=140,MAX_SECTION=3000;
  const kept=" 입력은 그대로입니다.";
  const series=type=>type==="metrics"||type==="bars";
  const gridded=type=>type==="table"||series(type);
  const rowLimit=type=>type==="table"?MAX_ROWS:type==="metrics"?MAX_METRICS:MAX_BARS;
  const final=word=>(word.charCodeAt(word.length-1)-0xAC00)%28;
  const object=word=>word+(final(word)?"을":"를");
  const toward=word=>word+(final(word)===0||final(word)===8?"로":"으로");
  const span=entry=>entry.line===entry.endLine?entry.line+"행":entry.line+"~"+entry.endLine+"행";
  function scalar(value){
    if(typeof value!=="string"||/[\r\n]/.test(value))throw Error("셀·제목은 한 줄로 입력하세요. 줄바꿈을 삭제하지 않았습니다.");
    return value;
  }
  const escape=value=>scalar(value).replace(/\\/g,"\\\\").replace(/\|/g,"\\|");
  function encode(block){
    if(!Object.hasOwn(names,block?.type))throw Error("지원하지 않는 요소입니다.");
    const title=scalar(block.title||"");let text;
    if(block.type==="table"){
      if(!Array.isArray(block.head)||!Array.isArray(block.rows))throw Error("표 제목과 행이 필요합니다.");
      if(block.head.length<2||block.head.length>8||!block.rows.length||block.rows.length>60)throw Error("표는 2~8열, 1~60행이어야 합니다.");
      if(block.head.some(v=>!scalar(v).trim()))throw Error("표의 열 제목을 입력하세요.");
      if(block.rows.some(row=>!Array.isArray(row)||row.length!==block.head.length))throw Error("모든 행의 열 수가 일치해야 합니다.");
      const row=values=>"| "+values.map(escape).join(" | ")+" |";
      text=[row(block.head),row(block.head.map(()=>"---")),...block.rows.map(row)].join("\n");
    }else if(block.type==="metrics"||block.type==="bars"){
      if(!Array.isArray(block.values))throw Error("항목과 값이 필요합니다.");
      text=[":::"+block.type+(title?" "+title:""),...block.values.map(v=>[v.label,v.rawValue??v.value,v.detail||""].map(escape).join(" | ")),":::end"].join("\n");
    }else{
      if(typeof block.text!=="string"||!block.text.trim())throw Error("내용을 입력하세요.");
      text=block.type==="quote"?block.text.split("\n").map(v=>"> "+v).join("\n"):[":::"+block.type+(title?" "+title:""),block.text,":::end"].join("\n");
    }
    const parsed=rich().parse(text);
    if(!parsed.ok)throw Error(parsed.issues.join(" / "));
    return text;
  }
  const pipe=line=>/^\s*\|.+\|\s*$/.test(line);
  const rule=line=>pipe(line)&&line.trim().slice(1,-1).split("|").every(cell=>/^:?-{3,}:?$/.test(cell.trim()));
  function components(raw){
    const lines=raw.split("\n"),found=[];let offset=0;
    for(let i=0;i<lines.length;i++){
      const start=offset;let end=i;
      if(/^:::(metrics|bars|note|formula)(?:\s|$)/.test(lines[i].trim())){
        end=i+1;while(end<lines.length&&lines[end].trim()!==":::end")end++;
        if(end>=lines.length){offset+=lines[i].length+1;continue;}
      }else if(pipe(lines[i])&&rule(lines[i+1]||"")){
        end=i+1;while(end+1<lines.length&&pipe(lines[end+1]))end++;
      }else if(/^>\s?/.test(lines[i])){
        while(end+1<lines.length&&/^>\s?/.test(lines[end+1]))end++;
      }else{offset+=lines[i].length+1;continue;}
      const source=lines.slice(i,end+1).join("\n"),parsed=rich().parse(source),kind=parsed.blocks[0]?.type;
      if(parsed.ok&&Object.hasOwn(names,kind)&&parsed.blocks.every(v=>v.type===kind)&&(kind==="quote"||parsed.blocks.length===1)){
        const block=parsed.blocks[0];
        if(kind==="quote")block.text=parsed.blocks.map(v=>v.text).join("\n");
        found.push({start,end:start+source.length,line:i+1,endLine:end+1,block});
      }
      offset+=source.length+1;i=end;
    }
    return found;
  }
  const matrixOf=block=>block.type==="table"
    ?[block.head.slice(),...block.rows.map(row=>row.slice())]
    :block.values.map(v=>[v.label||"",String(v.rawValue??v.value??""),v.detail||""]);
  const withMatrix=(block,matrix)=>block.type==="table"
    ?{...block,head:matrix[0],rows:matrix.slice(1)}
    :{...block,values:matrix.map(([label,value,detail])=>({label,value,detail}))};
  function insertRow(block,at){
    const matrix=matrixOf(block),head=block.type==="table"?1:0,limit=rowLimit(block.type);
    if(matrix.length-head>=limit)throw Error(names[block.type]+"는 최대 "+limit+(head?"행":"개 항목")+"입니다. 더 늘리지 않았고"+kept);
    matrix.splice(at+head,0,Array(matrix[0].length).fill(""));return withMatrix(block,matrix);
  }
  function removeRow(block,at){
    const matrix=matrixOf(block),head=block.type==="table"?1:0;
    if(matrix.length-head<=1)throw Error((head?"행":"항목")+"은 1개 이상 있어야 합니다."+kept);
    matrix.splice(at+head,1);return withMatrix(block,matrix);
  }
  function moveRow(block,at,delta){
    const matrix=matrixOf(block),head=block.type==="table"?1:0,from=at+head,to=from+delta;
    if(to<head||to>=matrix.length)throw Error("더 옮길 자리가 없습니다."+kept);
    [matrix[from],matrix[to]]=[matrix[to],matrix[from]];return withMatrix(block,matrix);
  }
  function insertColumn(block,at){
    if(block.type!=="table")throw Error("열은 표에서만 늘릴 수 있습니다.");
    if(block.head.length>=MAX_COLS)throw Error("표는 최대 "+MAX_COLS+"열입니다. 더 늘리지 않았고"+kept);
    const matrix=matrixOf(block);matrix.forEach(row=>row.splice(at,0,""));return withMatrix(block,matrix);
  }
  function removeColumn(block,at){
    if(block.type!=="table")throw Error("열은 표에서만 지울 수 있습니다.");
    if(block.head.length<=2)throw Error("표는 2열 이상이어야 합니다."+kept);
    const matrix=matrixOf(block);matrix.forEach(row=>row.splice(at,1));return withMatrix(block,matrix);
  }
  function split(text,delimiter){
    const rows=[];let row=[],i=0;
    for(;;){
      let cell,next;
      if(text[i]==='"'){
        let j=i+1,value="",closed=false;
        while(j<text.length){
          if(text[j]==='"'){if(text[j+1]==='"'){value+='"';j+=2;continue;}closed=true;j++;break;}
          value+=text[j++];
        }
        if(closed&&(j===text.length||text[j]==="\n"||text[j]===delimiter)){cell=value;next=j;}
      }
      if(cell===undefined){next=i;while(next<text.length&&text[next]!=="\n"&&text[next]!==delimiter)next++;cell=text.slice(i,next);}
      row.push(cell);
      if(next>=text.length){rows.push(row);return rows;}
      if(text[next]==="\n"){rows.push(row);row=[];}
      i=next+1;
    }
  }
  function parseClipboard(text){
    let value=typeof text==="string"?text.replace(/\r\n?/g,"\n"):"";
    if(value.endsWith("\n"))value=value.slice(0,-1);
    if(!/[\t\n]/.test(value))return {format:"text",rows:[[value]]};
    let format="tsv",rows;
    if(value.includes("\t"))rows=split(value,"\t");
    else{
      const csv=split(value,",");
      const grouped=value.split("\n").every(line=>!line.includes(",")||/^\s*[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?\s*%?\s*$/.test(line));
      if(!grouped&&csv.length>1&&csv[0].length>1&&csv.every(line=>line.length===csv[0].length)){format="csv";rows=csv;}
      else{format="lines";rows=split(value,"");}
    }
    while(rows.length>1&&rows[rows.length-1].every(cell=>!cell))rows.pop();
    const width=Math.max(...rows.map(line=>line.length));
    rows=rows.map(line=>line.concat(Array(width-line.length).fill("")));
    if(rows.length===1&&width===1&&!rows[0][0].includes("\n"))return {format:"text",rows};
    return {format,rows};
  }
  function paste(block,row,col,cells){
    const table=block.type==="table",matrix=matrixOf(block),head=table?1:0;
    const height=cells.length,width=Math.max(...cells.map(line=>line.length));
    cells.forEach((line,r)=>line.forEach((cell,c)=>{
      if(/[\r\n]/.test(cell))throw Error("붙여넣은 내용의 "+(r+1)+"행 "+(c+1)+"열 칸에 줄바꿈이 있습니다. 칸에는 한 줄만 넣을 수 있어 아무것도 붙여넣지 않았습니다. 원본 칸의 줄바꿈을 지운 뒤 다시 붙여넣으세요."+kept);
    }));
    const maxCols=table?MAX_COLS:3,maxRows=rowLimit(block.type),needCols=col+width,needRows=row+height-head;
    if(needCols>maxCols||needRows>maxRows)throw Error(table
      ?"붙여넣은 표는 "+width+"열 "+height+"행입니다. 지금 칸부터 넣으려면 "+needCols+"열·"+needRows+"행까지 필요한데 표는 최대 "+MAX_COLS+"열·"+MAX_ROWS+"행(제목 행 제외)입니다. 아무것도 붙여넣지 않았습니다. 범위를 줄이거나 표를 나눠 다시 붙여넣으세요."+kept
      :"붙여넣은 내용은 "+width+"열 "+height+"행입니다. "+names[block.type]+"는 항목·값·설명 3열, 최대 "+maxRows+"개 항목인데 지금 칸부터 넣으려면 "+needCols+"열·"+needRows+"개 항목까지 필요합니다. 아무것도 붙여넣지 않았습니다."+kept);
    const columns=Math.max(matrix[0].length,needCols),cols=columns-matrix[0].length,rows=Math.max(0,row+height-matrix.length);
    for(const line of matrix)while(line.length<columns)line.push("");
    while(matrix.length<row+height)matrix.push(Array(columns).fill(""));
    let replaced=0;
    cells.forEach((line,r)=>{for(let c=0;c<width;c++){
      const next=line[c]??"",previous=matrix[row+r][col+c];
      if(previous.trim()&&previous!==next)replaced++;
      matrix[row+r][col+c]=next;
    }});
    return {block:withMatrix(block,matrix),rows,cols,replaced,width,height};
  }
  function remove(raw,entry){
    const head=raw.slice(0,entry.start),tail=raw.slice(entry.end);
    const before=head.replace(/\n+$/,""),after=tail.replace(/^\n+/,"");
    const gap=Math.max(head.length-before.length,tail.length-after.length,2);
    return {value:before&&after?before+"\n".repeat(gap)+after:before||after,caret:before.length};
  }
  function place(raw,caret,entries){
    const inside=entries.find(entry=>caret>entry.start&&caret<entry.end);
    if(inside)return inside.end;
    if(caret===0||raw[caret-1]==="\n")return caret;
    const next=raw.indexOf("\n",caret);return next<0?raw.length:next;
  }
  const hollowEntry=entry=>!(entry.label||"").trim()&&!String(entry.rawValue??entry.value??"").trim()&&!(entry.detail||"").trim();
  function compact(block){
    if(!series(block.type))return block;
    const values=block.values.filter(entry=>!hollowEntry(entry));
    return values.length&&values.length<block.values.length?{...block,values}:block;
  }
  function numeric(value){
    if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value))return false;
    const number=Number(value);
    return Number.isFinite(number)&&Math.abs(number)<=Number.MAX_SAFE_INTEGER&&(number!==0||!/[1-9]/.test(value));
  }
  function numberAdvice(value){
    if(/[−–—]/.test(value))return "음수 기호는 키보드의 빼기(-)로 입력하세요.";
    if(/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(value))return "쉼표 없이 숫자만 입력하세요. 예: "+value.replace(/,/g,"");
    const found=/^([^\d+\-.]*)([+-]?(?:\d+(?:\.\d*)?|\.\d+))(.*)$/.exec(value);
    if(found&&(found[1].trim()||found[3].trim())&&numeric(found[2]))return "그래프 값은 단위 없는 숫자만 됩니다. "+found[2]+" 만 남기고, 단위("+(found[1]+found[3]).trim()+")는 제목이나 설명에 적어 주세요.";
    return "그래프 값은 숫자여야 합니다. 음수(-3.2)와 소수(0.25)는 쓸 수 있습니다. 값이 없으면 0으로 바꾸지 말고 이 항목을 지운 뒤 사유를 본문에 적어 주세요.";
  }
  function problems(block){
    const found=[],add=(message,row,col,field)=>found.push({message,row,col,field});
    const title=(block.title||"").trim();
    if(block.type!=="table"&&block.type!=="quote"&&title.length>MAX_TITLE)add("제목은 "+MAX_TITLE+"자 이하여야 합니다. 지금 "+title.length+"자입니다.",-1,-1,"title");
    if(block.type==="table")block.head.forEach((value,col)=>{if(!value.trim())add("열 제목을 입력하세요.",0,col);});
    else if(series(block.type))block.values.forEach((entry,row)=>{
      const label=(entry.label||"").trim(),value=String(entry.rawValue??entry.value??"").trim();
      if(hollowEntry(entry)&&compact(block)!==block)return;
      if(!label)add("항목 이름을 입력하세요.",row,0);
      if(!value)add("값을 입력하세요.",row,1);
      else if(block.type==="bars"&&!numeric(value))add(numberAdvice(value),row,1);
    });
    else{
      const text=block.text||"";
      if(!text.trim())add("내용을 입력하세요.",-1,-1,"text");
      else if(block.type!=="quote"&&text.length>MAX_SECTION)add("내용은 "+MAX_SECTION.toLocaleString("en-US")+"자 이하여야 합니다. 지금 "+text.length.toLocaleString("en-US")+"자입니다.",-1,-1,"text");
    }
    return found;
  }
  function locate(raw,container){
    const entries=components(raw),found=[];
    for(const [type,selector] of Object.entries(marks)){
      const nodes=[...container.querySelectorAll(selector)],group=entries.filter(entry=>entry.block.type===type);
      const owners=type==="quote"?group.flatMap(entry=>entry.block.text.split("\n").map(()=>entry)):group;
      if(nodes.length===owners.length)nodes.forEach((element,i)=>found.push({element,entry:owners[i]}));
    }
    return found.sort((a,b)=>a.entry.start-b.entry.start);
  }
  function attach({field,button,validation,allowed,context,commit,onClose}){
    const doc=field.ownerDocument,idle=button.textContent;
    const n=(tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
    const action=(id,caption,fn,cls="secondary")=>{const b=n("button",cls,caption);if(id)b.id=id;b.type="button";b.addEventListener("click",fn);return b;};
    const labelled=(caption,input)=>{const l=n("label","",caption);l.append(input);return l;};
    const noted=(caption,input,id)=>{
      const wrap=n("div","component-field"),note=n("small","component-field-note");
      note.id=id;input.setAttribute("aria-describedby",id);wrap.append(labelled(caption,input),note);return [wrap,note];
    };
    const group=(caption,...buttons)=>{
      const wrap=n("div","component-tools-group"),label=n("span","component-tools-label",caption);
      wrap.setAttribute("role","group");wrap.setAttribute("aria-label",caption);wrap.append(label,...buttons);return [wrap,label];
    };
    const dialog=n("dialog","component-editor");dialog.id="richEditorDialog";
    const heading=n("h2","","연구 요소 편집");heading.id="richEditorTitle";dialog.setAttribute("aria-labelledby",heading.id);
    const where=n("p","component-editor-where");where.id="richWhere";dialog.setAttribute("aria-describedby",where.id);
    const form=n("form","component-editor-form");form.noValidate=true;form.addEventListener("submit",event=>event.preventDefault());
    const existing=n("select");existing.id="richExisting";
    const type=n("select");type.id="richType";
    for(const [value,caption] of Object.entries(names)){const o=n("option","",caption);o.value=value;type.append(o);}
    const title=n("input");title.id="richTitle";title.placeholder="예: 영업이익률 · % · 2022~2024";title.autocomplete="off";
    const [titleField,titleNote]=noted("제목 · 단위 · 기간",title,"richTitleNote");
    const text=n("textarea");text.id="richText";text.rows=6;
    const [textField,textNote]=noted("내용",text,"richTextNote");
    const rowAbove=action("richRowAbove","위에 추가",()=>addRow(false),"");
    const rowBelow=action("richAddRow","아래에 추가",()=>addRow(true),"");
    const rowUp=action("richRowUp","위로",()=>shiftRow(-1),"");
    const rowDown=action("richRowDown","아래로",()=>shiftRow(1),"");
    const rowDrop=action("richRemoveRow","삭제",dropRow,"");
    const colLeft=action("richColLeft","왼쪽에 추가",()=>addColumn(false),"");
    const colRight=action("richAddCol","오른쪽에 추가",()=>addColumn(true),"");
    const colDrop=action("richRemoveCol","삭제",dropColumn,"");
    const undoButton=action("richUndo","되돌리기",undo,"");
    const [rowTools,rowsLabel]=group("행",rowAbove,rowBelow,rowUp,rowDown,rowDrop);
    const [colTools]=group("열",colLeft,colRight,colDrop);
    colLeft.setAttribute("aria-label","선택한 칸 왼쪽에 열 추가");colRight.setAttribute("aria-label","선택한 칸 오른쪽에 열 추가");colDrop.setAttribute("aria-label","선택한 칸의 열 삭제");
    const tools=n("div","component-tools");tools.id="richTools";tools.append(rowTools,colTools);
    const meta=n("p","component-grid-meta");meta.id="richGridMeta";
    const grid=n("div","component-grid");grid.id="richGrid";
    const gridStatus=n("p","component-grid-status");gridStatus.id="richGridStatus";gridStatus.setAttribute("role","status");
    const hollowText=n("span"),hollowDrop=action("richDropEmpty","빈 행 지우기",dropHollow,"");
    const hollow=n("p","component-grid-status component-grid-hollow");hollow.id="richEmptyRows";hollow.append(hollowText,hollowDrop);
    const gridHint=n("p","editor-hint");gridHint.id="richGridHint";
    const feedback=n("div","component-grid-feedback");feedback.append(gridStatus,undoButton);
    const gridSection=n("div","component-grid-section");gridSection.append(tools,meta,grid,feedback,hollow,gridHint);
    const previewTitle=n("h3","","미리보기");previewTitle.id="richPreviewTitle";
    const preview=n("div","cms-richtext studio-reader-body");preview.id="richPreview";
    const previewFrame=n("div","preview-panel component-preview-frame");previewFrame.append(preview);
    const previewEmpty=n("div","component-preview-empty");previewEmpty.id="richPreviewIssues";
    const previewSection=n("section","component-preview");previewSection.setAttribute("aria-labelledby",previewTitle.id);
    previewSection.append(previewTitle,n("p","editor-hint","공개 Reader와 같은 렌더러로 그립니다. 적용한 뒤 Studio '미리보기'에서도 같은 모양으로 보입니다."),previewFrame,previewEmpty);
    const message=n("p","component-editor-status");message.id="richEditorStatus";message.setAttribute("role","alert");
    const removeButton=action("richDelete","이 요소 삭제",deleteBlock,"component-delete");
    const cancel=action("richCancel","취소",()=>requestClose());
    const apply=action("richApply","본문에 적용",applyBlock,"primary");
    const actions=n("div","component-editor-actions");actions.append(removeButton,cancel,apply);
    const foot=n("div","component-editor-foot");foot.append(message,actions);
    const pick=n("div","component-editor-pick");pick.append(labelled("고칠 요소 또는 새 요소",existing),labelled("종류",type));
    const body=n("div","component-editor-body");
    body.append(pick,titleField,gridSection,textField,previewSection,
      n("p","editor-hint","단위·기간·원문 위치는 제목이나 항목 설명에 적고 원문과 대조하세요. 결측값을 0으로 바꾸지 마세요. '본문에 적용'을 누르기 전에는 본문이 바뀌지 않고, 적용 전 입력은 저장되지 않습니다."));
    form.append(body,foot);
    const head=n("header","component-editor-head");head.append(heading,where);
    dialog.append(head,form);doc.body.append(dialog);
    let base="",token=null,range=null,entries=[],model=null,insertion=0,anchor=0,pristine="",back=null;
    let cursor=null,history=[],typed=false,attempted=false,drawing=false,lastFocus=null,seen=null,known=[];
    const touched=new Set();
    const blank=kind=>kind==="table"?{type:kind,head:["",""],rows:[["",""]]}:series(kind)?{type:kind,title:"",values:[{label:"",value:"",detail:""}]}:{type:kind,title:"",text:""};
    const offset=()=>model.type==="table"?1:0;
    const unit=()=>model.type==="table"?"행":"항목";
    const cellAt=(row,col)=>grid.querySelector('input[data-row="'+row+'"][data-col="'+col+'"]');
    const clip=value=>{const v=value.trim();return v.length>22?v.slice(0,22)+"…":v;};
    function read(){
      const result={...model,title:title.value,text:text.value};
      if(!gridded(model.type))return result;
      return withMatrix(result,[...grid.querySelectorAll("tr")].map(row=>[...row.querySelectorAll("input")].map(e=>e.value)).filter(row=>row.length));
    }
    function signature(){
      const block=read();
      return JSON.stringify([block.type,block.type==="table"||block.type==="quote"?"":block.title,gridded(block.type)?matrixOf(block):block.text]);
    }
    const unapplied=()=>Boolean(model)&&signature()!==pristine;
    function say(value,warn=false){gridStatus.textContent=value;gridStatus.classList.toggle("is-warning",warn);}
    function cellInput(value,row,col,caption){
      const input=n("input"),note=n("small","component-cell-note");
      input.value=value;input.dataset.row=String(row);input.dataset.col=String(col);input.autocomplete="off";input.setAttribute("aria-label",caption);
      note.id="richNote-"+row+"-"+col;note.hidden=true;return [input,note];
    }
    function drawGrid(){
      drawing=true;grid.replaceChildren();drawing=false;
      if(!gridded(model.type))return;
      const tab=model.type==="table",matrix=matrixOf(model),table=n("table"),thead=n("thead"),tbody=n("tbody"),top=n("tr");
      const captions=["항목",model.type==="bars"?"값 (숫자만 · 음수·소수 가능)":"값 (단위 포함 가능)","설명 · 단위 · 기간 · 원문 위치"];
      top.append(n("th","component-grid-corner",tab?"제목":"번호"));
      (tab?matrix[0]:captions).forEach((value,col)=>{
        const cell=n("th");cell.scope="col";
        if(tab)cell.append(...cellInput(value,0,col,"열 "+(col+1)+" 제목"));else cell.textContent=value;
        top.append(cell);
      });
      thead.append(top);
      matrix.slice(tab?1:0).forEach((values,index)=>{
        const row=n("tr"),number=n("th","component-grid-number",String(index+1));number.scope="row";row.append(number);
        values.forEach((value,col)=>{
          const cell=n("td");
          cell.append(...cellInput(value,index+(tab?1:0),col,tab?(index+1)+"행 "+(col+1)+"열":(index+1)+"번 항목 "+["이름","값","설명"][col]));
          row.append(cell);
        });
        tbody.append(row);
      });
      table.append(thead,tbody);grid.append(table);
    }
    function whereText(){
      if(range)return "본문 "+span(range)+"에 있는 "+(model.type===range.block.type
        ?object(names[model.type])+" 고칩니다. 적용하면 이 요소만 바뀌고 나머지 본문은 그대로입니다."
        :names[range.block.type]+" 자리에 "+object(names[model.type])+" 대신 넣습니다. 적용하기 전까지 본문은 그대로입니다.");
      if(!base.trim())return "본문이 비어 있어 맨 앞에 들어갑니다.";
      const line=base.slice(0,insertion).split("\n").length,start=insertion?base.lastIndexOf("\n",insertion-1)+1:0;
      const stop=base.indexOf("\n",insertion),near=clip(base.slice(start,stop<0?base.length:stop));
      return "새 요소는 본문 "+line+"행"+(near?" 「"+near+"」 바로 "+(insertion===start?"위":"아래"):" (빈 줄)")+"에 들어갑니다. 적용한 뒤 '미리보기'에서 같은 자리에 보입니다.";
    }
    function describe(){
      heading.textContent=!range?"새 "+names[model.type]+" 넣기":model.type===range.block.type?names[model.type]+" 편집":names[range.block.type]+" → "+names[model.type]+" 교체";
      where.textContent=whereText();removeButton.hidden=!range;
      undoButton.hidden=!history.length;
      if(!gridded(model.type))return;
      const tab=model.type==="table",matrix=matrixOf(read()),rows=matrix.length-offset(),cols=matrix[0].length;
      const chosen=cursor?(tab?(cursor.row?cursor.row+"행 ":"제목 행 ")+(cursor.col+1)+"열":(cursor.row+1)+"번 항목"):"";
      meta.textContent=(tab?"표 크기 "+cols+"열 × "+rows+"행 (최대 "+MAX_COLS+"열 × "+MAX_ROWS+"행)":"항목 "+rows+"개 (최대 "+rowLimit(model.type)+"개)")
        +(chosen?" · 선택한 칸: "+chosen:" · 칸을 누르면 그 칸을 기준으로 "+(tab?"행과 열":"항목")+"을 넣고 지웁니다.");
      const full=rows>=rowLimit(model.type);
      rowAbove.setAttribute("aria-disabled",String(full));rowBelow.setAttribute("aria-disabled",String(full));rowDrop.setAttribute("aria-disabled",String(rows<=1));
      colLeft.setAttribute("aria-disabled",String(cols>=MAX_COLS));colRight.setAttribute("aria-disabled",String(cols>=MAX_COLS));colDrop.setAttribute("aria-disabled",String(cols<=2));
      for(const cell of grid.querySelectorAll(".is-current"))cell.classList.remove("is-current");
      const input=cursor&&cellAt(cursor.row,cursor.col);
      if(input){input.parentElement.classList.add("is-current");input.closest("tr").firstElementChild.classList.add("is-current");}
    }
    function flag(input,note,value){
      note.textContent=value;note.hidden=!value;
      if(value){input.setAttribute("aria-invalid","true");input.setAttribute("aria-describedby",note.id);}
      else{input.removeAttribute("aria-invalid");input.removeAttribute("aria-describedby");}
    }
    function review(){
      const block=read(),found=problems(block);let titleIssue="",textIssue="";
      for(const input of grid.querySelectorAll("input"))flag(input,input.nextElementSibling,"");
      for(const item of found){
        if(item.field==="title"){titleIssue=item.message;continue;}
        if(item.field==="text"){textIssue=item.message;continue;}
        const input=cellAt(item.row,item.col);
        if(input&&(attempted||input.value.trim()||touched.has(item.row+":"+item.col)))flag(input,input.nextElementSibling,item.message);
      }
      titleNote.textContent=titleIssue||title.value.trim().length+"/"+MAX_TITLE+"자";titleNote.classList.toggle("is-error",Boolean(titleIssue));
      if(titleIssue)title.setAttribute("aria-invalid","true");else title.removeAttribute("aria-invalid");
      const shown=textIssue&&(attempted||text.value.trim()||touched.has("text"))?textIssue:"";
      textNote.textContent=shown||(block.type==="quote"?"":text.value.length.toLocaleString("en-US")+"/"+MAX_SECTION.toLocaleString("en-US")+"자");textNote.classList.toggle("is-error",Boolean(shown));
      if(shown)text.setAttribute("aria-invalid","true");else text.removeAttribute("aria-invalid");
      const tab=block.type==="table",total=tab?block.rows.length:series(block.type)?block.values.length:0;
      const empty=tab?block.rows.filter(row=>row.every(v=>!v.trim())).length:total?total-compact(block).values.length:0;
      hollow.hidden=!(empty&&empty<total);hollowDrop.textContent="빈 "+unit()+" 지우기";
      hollowText.textContent=tab?"빈 행이 "+empty+"개 있습니다. 그대로 적용하면 빈 행으로 보입니다.":"빈 항목 "+empty+"개는 적용할 때 넣지 않습니다.";
      let encoded=null,failure="";
      if(!found.length)try{encoded=encode(compact(block));}catch(error){failure=error.message;}
      preview.replaceChildren();previewEmpty.replaceChildren();previewFrame.hidden=encoded===null;previewEmpty.hidden=encoded!==null;
      if(encoded!==null){rich().render(preview,encoded);return;}
      const list=n("ul");
      for(const item of found.slice(0,8))list.append(n("li","",(item.field==="title"?"제목":item.field==="text"?"내용":tab?(item.row?item.row+"행 ":"제목 행 ")+(item.col+1)+"열":(item.row+1)+"번 항목 "+["이름","값","설명"][item.col])+": "+item.message));
      if(found.length>8)list.append(n("li","","그 밖에 "+(found.length-8)+"곳"));
      if(failure)list.append(n("li","",failure));
      previewEmpty.append(n("p","",found.length?"아래 "+found.length+"곳을 채우거나 고치면 여기에 실제 모습이 보입니다.":"아직 그릴 수 없습니다."),list);
    }
    function paint(){
      const kind=model.type,tab=kind==="table";
      type.value=kind;title.value=model.title||"";text.value=model.text||"";message.textContent="";say("");
      titleField.hidden=tab||kind==="quote";textField.hidden=gridded(kind);gridSection.hidden=!gridded(kind);dialog.classList.toggle("is-split",!tab);
      colTools.hidden=!tab;rowUp.hidden=rowDown.hidden=tab;rowsLabel.textContent=unit();rowTools.setAttribute("aria-label",unit());
      rowAbove.setAttribute("aria-label","선택한 칸 위에 "+unit()+" 추가");rowBelow.setAttribute("aria-label","선택한 칸 아래에 "+unit()+" 추가");
      rowUp.setAttribute("aria-label","선택한 항목을 위로 이동");rowDown.setAttribute("aria-label","선택한 항목을 아래로 이동");rowDrop.setAttribute("aria-label","선택한 칸의 "+unit()+" 삭제");
      gridHint.textContent=tab
        ?"스프레드시트에서 복사한 범위를 칸에 붙여넣으면 그 칸부터 채우고 모자란 행·열을 늘립니다. Tab·Enter·화살표로 칸을 옮기고, 마지막 칸에서 Tab을 누르면 행이 늘어납니다. Ctrl(⌘)+Enter는 본문에 적용입니다."
        :kind==="bars"
          ?"그래프 값은 단위 없는 숫자만 받습니다. 음수(-3.2)와 소수(0.25)를 쓸 수 있고, 단위와 기준 기간은 제목이나 설명에 적습니다. 스프레드시트의 2~3열을 그대로 붙여넣을 수 있습니다."
          :"값에는 단위를 함께 적을 수 있습니다(예: 12.5%). 스프레드시트의 2~3열을 그대로 붙여넣을 수 있습니다.";
      cursor=null;history=[];typed=false;attempted=false;touched.clear();
      drawGrid();describe();review();
    }
    function load(entry){
      range=entry;model=entry?structuredClone(entry.block):blank(type.value);insertion=place(base,anchor,entries);
      paint();pristine=signature();
    }
    function spot(){
      const matrix=matrixOf(read()),rows=matrix.length,cols=matrix[0].length;
      return {row:Math.min(cursor?.row??rows-1,rows-1),col:Math.min(cursor?.col??cols-1,cols-1),rows,cols,matrix};
    }
    function mutate(label,change,next,question){
      const before=read();let after;
      try{after=change(before);}catch(error){say(error.message,true);return false;}
      if(question&&!root.confirm(question))return false;
      history.push({label,block:before,cursor});if(history.length>30)history.shift();
      model=after;cursor=next;typed=false;touched.clear();message.textContent="";drawGrid();describe();review();return true;
    }
    function addRow(below){
      const at=spot(),index=below?at.row-offset()+1:Math.max(at.row-offset(),0);
      if(mutate(unit()+" 추가",block=>insertRow(block,index),{row:index+offset(),col:at.col}))say((index+1)+"번째 자리에 빈 "+object(unit())+" 넣었습니다.");
    }
    function dropRow(){
      const at=spot(),index=at.row-offset(),name=model.type==="table"?"행":"번 항목";
      if(index<0){say("제목 행은 지울 수 없습니다. 지울 행의 칸을 먼저 누르세요.",true);return;}
      const question=at.matrix[at.row].some(v=>v.trim())?(index+1)+name+"에 입력한 내용이 있습니다. 지울까요? '되돌리기'로 복구할 수 있습니다.":"";
      if(mutate(unit()+" 삭제",block=>removeRow(block,index),{row:Math.min(at.row,at.rows-2),col:at.col},question))say((index+1)+name+"을 지웠습니다. '되돌리기'로 복구할 수 있습니다.");
    }
    function shiftRow(delta){
      const at=spot();
      if(mutate("순서 이동",block=>moveRow(block,at.row-offset(),delta),{row:at.row+delta,col:at.col}))say((at.row-offset()+1)+"번 항목을 "+(at.row-offset()+1+delta)+"번으로 옮겼습니다.");
    }
    function addColumn(right){
      const at=spot(),index=right?at.col+1:at.col;
      if(mutate("열 추가",block=>insertColumn(block,index),{row:at.row,col:index}))say((index+1)+"번째 자리에 빈 열을 넣었습니다.");
    }
    function dropColumn(){
      const at=spot(),question=at.matrix.some(row=>row[at.col].trim())?(at.col+1)+"열에 입력한 내용이 있습니다. 지울까요? '되돌리기'로 복구할 수 있습니다.":"";
      if(mutate("열 삭제",block=>removeColumn(block,at.col),{row:at.row,col:Math.min(at.col,at.cols-2)},question))say((at.col+1)+"열을 지웠습니다. '되돌리기'로 복구할 수 있습니다.");
    }
    function dropHollow(){
      if(mutate("빈 "+unit()+" 지우기",block=>block.type==="table"?{...block,rows:block.rows.filter(row=>row.some(v=>v.trim()))}:compact(block),null))say("빈 "+object(unit())+" 지웠습니다. '되돌리기'로 복구할 수 있습니다.");
    }
    function undo(){
      const last=history[history.length-1];
      if(!last||typed&&!root.confirm("'"+last.label+"' 뒤에 입력한 내용도 함께 되돌아갑니다. 계속할까요?"))return;
      history.pop();model={...last.block,title:title.value,text:text.value};cursor=last.cursor;typed=false;touched.clear();
      drawGrid();describe();review();say("'"+last.label+"' 전으로 되돌렸습니다.");
      if(undoButton.hidden)(cursor&&cellAt(cursor.row,cursor.col)||grid.querySelector("input")).focus();
    }
    function focusCell(row,col,edge){
      const input=cellAt(row,col);if(!input)return;
      input.focus();
      if(edge==="start")input.setSelectionRange(0,0);else if(edge==="end")input.setSelectionRange(input.value.length,input.value.length);else input.select();
    }
    function extend(col,explain){
      const at=spot(),rows=at.rows-offset();
      if(!at.matrix[at.rows-1].some(v=>v.trim())){if(explain)say("빈 "+unit()+"에서는 Enter로 늘리지 않습니다. 내용을 넣은 뒤 다시 누르세요.");return false;}
      return mutate(unit()+" 추가",block=>insertRow(block,rows),{row:at.rows,col});
    }
    grid.addEventListener("focusin",event=>{
      const input=event.target.closest("input[data-row]");if(!input)return;
      cursor={row:Number(input.dataset.row),col:Number(input.dataset.col)};describe();
    });
    grid.addEventListener("focusout",event=>{
      const input=event.target.closest("input[data-row]");if(!input||!model||drawing)return;
      touched.add(input.dataset.row+":"+input.dataset.col);review();
    });
    grid.addEventListener("keydown",event=>{
      const input=event.target.closest("input[data-row]");
      if(!input||event.isComposing||event.keyCode===229||event.altKey||event.ctrlKey||event.metaKey)return;
      const row=Number(input.dataset.row),col=Number(input.dataset.col),at=spot(),last=at.rows-1;
      const caret=input.selectionStart===input.selectionEnd?input.selectionStart:-1;
      if(event.key==="Enter"){
        event.preventDefault();
        if(row<last||extend(col,true))focusCell(row+1,col);
      }else if(event.key==="Tab"){
        if(!event.shiftKey&&row===last&&col===at.cols-1&&extend(0,false)){event.preventDefault();focusCell(row+1,0);}
      }else if(event.shiftKey)return;
      else if(event.key==="ArrowUp"&&row>0){event.preventDefault();focusCell(row-1,col);}
      else if(event.key==="ArrowDown"&&row<last){event.preventDefault();focusCell(row+1,col);}
      else if(event.key==="ArrowLeft"&&caret===0&&col>0){event.preventDefault();focusCell(row,col-1,"start");}
      else if(event.key==="ArrowRight"&&caret===input.value.length&&col<at.cols-1){event.preventDefault();focusCell(row,col+1,"end");}
    });
    grid.addEventListener("paste",event=>{
      const input=event.target.closest("input[data-row]");if(!input)return;
      const data=parseClipboard(event.clipboardData?.getData("text/plain")??"");
      if(data.format==="text")return;
      event.preventDefault();
      const row=Number(input.dataset.row),col=Number(input.dataset.col);let result;
      try{result=paste(read(),row,col,data.rows);}catch(error){say(error.message,true);return;}
      if(result.replaced&&!root.confirm("붙여넣으면 이미 입력한 칸 "+result.replaced+"개의 내용이 바뀝니다. 계속할까요? '되돌리기'로 복구할 수 있습니다.")){say("붙여넣지 않았습니다."+kept);return;}
      mutate("붙여넣기",()=>result.block,{row,col});focusCell(row,col);
      say(result.width+"열 "+result.height+"행을 붙여넣었습니다."+(result.cols||result.rows?" 모자란 "+[result.cols?"열 "+result.cols+"개":"",result.rows?unit()+" "+result.rows+"개":""].filter(Boolean).join("와 ")+"를 늘렸습니다.":"")+(data.format==="csv"?" 쉼표를 칸 구분으로 읽었습니다.":"")+" '되돌리기'로 복구할 수 있습니다.");
    });
    text.addEventListener("blur",()=>{if(model){touched.add("text");review();}});
    form.addEventListener("input",event=>{
      if(!model||event.target===existing||event.target===type)return;
      typed=true;message.textContent="";say("");review();
    });
    function guard(){
      if(token!==context()||field.value!==base){message.textContent="편집 대상 본문이 이 창을 연 뒤에 바뀌었습니다. 입력은 지우지 않았습니다. 필요한 내용을 복사해 둔 뒤 닫고 최신 본문에서 다시 열어 주세요.";return false;}
      if(!allowed()){message.textContent="저장 또는 검수가 진행 중입니다. 잠시 뒤 다시 눌러 주세요."+kept;return false;}
      return true;
    }
    function close(reset=false){
      const restore=back;
      base="";token=null;range=null;entries=[];model=null;back=null;cursor=null;history=[];typed=false;attempted=false;pristine="";lastFocus=null;touched.clear();
      if(reset){seen=null;known=[];}
      if(dialog.open)dialog.close();
      grid.replaceChildren();preview.replaceChildren();previewEmpty.replaceChildren();existing.replaceChildren();
      text.value="";title.value="";message.textContent="";where.textContent="";say("");
      if(!reset){if(restore)restore();else button.focus();onClose?.();}
    }
    function requestClose(){
      if(unapplied()&&!root.confirm("적용하지 않은 입력이 있습니다. 버리고 닫을까요?"))return;
      close();
    }
    function finish(){const restore=back;close();if(!restore)field.focus();refresh();}
    function applyBlock(){
      if(!model||!guard())return;
      try{
        const encoded=encode(compact(read())),from=range?range.start:insertion,to=range?range.end:from;
        const before=base.slice(0,from),after=base.slice(to);
        const prefix=range||!before?"":before.endsWith("\n\n")?"":before.endsWith("\n")?"\n":"\n\n";
        const suffix=range||!after?"":after.startsWith("\n\n")?"":after.startsWith("\n")?"\n":"\n\n";
        const result=before+prefix+encoded+suffix+after;
        if(result.length>MAX_BODY)throw Error("본문 50,000자 제한을 초과합니다. 편집 입력은 유지됩니다.");
        commit(result,from+prefix.length+encoded.length);
      }catch(error){
        attempted=true;review();message.textContent=error.message;
        const first=problems(read())[0];
        if(first)(first.field==="title"?title:first.field==="text"?text:cellAt(first.row,first.col))?.focus();
        return;
      }
      finish();
    }
    function deleteBlock(){
      if(!range||!guard())return;
      if(!root.confirm("본문 "+span(range)+"의 "+object(names[range.block.type])+" 본문에서 지울까요? 본문 도구의 '서식 취소'로 되돌릴 수 있습니다."))return;
      const result=remove(base,range);
      try{commit(result.value,result.caret);}catch(error){message.textContent=error.message;return;}
      finish();
    }
    function open(request){
      if(model||!allowed()||!rich())return false;
      base=field.value;token=context();entries=components(base);
      const caret=request?request.start:field.selectionStart;
      const active=entries.find(entry=>caret>=entry.start&&caret<entry.end)||null;
      if(request&&!active){base="";token=null;entries=[];return false;}
      anchor=request?active.end:caret;back=request?.restore||null;
      existing.replaceChildren();
      const fresh=n("option","","새 요소 넣기");fresh.value="";existing.append(fresh);
      entries.forEach((entry,index)=>{
        const option=n("option","","본문 "+span(entry)+" · "+names[entry.block.type]+(entry.block.title?" · "+entry.block.title:""));
        option.value=String(index);existing.append(option);
      });
      existing.value=active?String(entries.indexOf(active)):"";type.value="table";
      load(active);dialog.showModal();
      (request?(gridded(model.type)?grid.querySelector("input"):text):existing).focus();
      return true;
    }
    existing.addEventListener("change",()=>{
      if(unapplied()&&!root.confirm("적용하지 않은 입력이 있습니다. 버리고 다른 요소로 옮길까요?")){existing.value=range?String(entries.indexOf(range)):"";return;}
      load(existing.value===""?null:entries[Number(existing.value)]);
    });
    type.addEventListener("change",()=>{
      const before=read(),next=blank(type.value),dirty=unapplied();let carried=false;
      if(series(before.type)&&series(next.type)){next.title=before.title;next.values=before.values;carried=true;}
      else if(!gridded(before.type)&&!gridded(next.type)){next.title=before.title;next.text=before.text;carried=true;}
      const filled=gridded(before.type)?matrixOf(before).some(row=>row.some(v=>v.trim())):Boolean(before.text.trim());
      if(!carried&&dirty&&filled&&!root.confirm("입력한 내용을 비우고 "+toward(names[next.type])+" 바꿀까요? 본문은 '본문에 적용'을 누르기 전까지 바뀌지 않습니다.")){type.value=model.type;return;}
      if(range&&!carried&&next.type===range.block.type){load(range);return;}
      model=next;paint();
      if(!(carried&&dirty))pristine=signature();
    });
    dialog.addEventListener("cancel",event=>{event.preventDefault();requestClose();});
    dialog.addEventListener("close",()=>{
      if(!model)return;
      const target=lastFocus;dialog.showModal();(target&&dialog.contains(target)?target:cancel).focus();
    });
    dialog.addEventListener("focusin",event=>{lastFocus=event.target;});
    dialog.addEventListener("keydown",event=>{
      if(event.key==="Enter"&&(event.ctrlKey||event.metaKey)&&!event.isComposing){event.preventDefault();applyBlock();}
    });
    button.addEventListener("click",()=>open());
    function relabel(){
      let entry=null;
      if(!button.hidden&&rich()){
        if(field.value!==seen){seen=field.value;known=components(seen);}
        const caret=field.selectionStart;entry=known.find(item=>caret>=item.start&&caret<item.end)||null;
      }
      const caption=entry?"이 "+names[entry.block.type]+" 편집":idle;
      if(button.textContent!==caption)button.textContent=caption;
    }
    for(const name of ["keyup","mouseup","focus","select"])field.addEventListener(name,relabel);
    doc.addEventListener("selectionchange",()=>{if(doc.activeElement===field)relabel();});
    function refresh(){
      button.hidden=doc.getElementById("postKind").value!=="research";
      validation.replaceChildren();validation.hidden=!allowed()&&!field.value;
      if(doc.getElementById("postKind").value!=="research"){validation.hidden=true;relabel();return;}
      button.disabled=!rich();
      if(!rich()){validation.hidden=false;validation.textContent="연구 본문 검증기를 불러오지 못했습니다. 입력은 유지되며 발행은 차단됩니다.";relabel();return;}
      const parsed=rich().parse(field.value);validation.hidden=parsed.ok;
      for(const issue of parsed.diagnostics){const b=action("","본문 "+issue.line+"~"+issue.endLine+"행: "+issue.message,()=>{field.focus();const from=field.value.split("\n").slice(0,issue.line-1).join("\n").length+(issue.line>1?1:0);field.setSelectionRange(from,from);});validation.append(b);}
      relabel();
    }
    function links(container){
      if(!rich())return [];
      return locate(field.value,container).map(({element,entry})=>({element,start:entry.start,label:"본문 "+span(entry)+" · "+names[entry.block.type]+(entry.block.title?" · "+clip(entry.block.title):"")}));
    }
    return {close,refresh,pending:unapplied,links,edit:(start,restore)=>open({start,restore})};
  }
  root.SFC_RESEARCH_EDITOR=Object.freeze({encode,components,parseClipboard,paste,insertRow,removeRow,moveRow,insertColumn,removeColumn,compact,remove,place,problems,locate,attach});
})(typeof window==="object"?window:globalThis);
