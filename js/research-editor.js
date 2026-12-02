"use strict";
/* RH-C: bounded, local-only component editing. The article body stays the source of truth. */
(function(root){
  const rich=()=>root.SFC_RESEARCH_RICH;
  const names={table:"표",metrics:"핵심 지표",bars:"비교 그래프",note:"주의사항",quote:"인용",formula:"수식"};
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
  function components(raw){
    const lines=raw.split("\n"),found=[];let offset=0;
    for(let i=0;i<lines.length;i++){
      const start=offset;let end=i;
      if(/^:::(metrics|bars|note|formula)(?:\s|$)/.test(lines[i].trim())){
        end=i+1;while(end<lines.length&&lines[end].trim()!==":::end")end++;
        if(end>=lines.length){offset+=lines[i].length+1;continue;}
      }else if(/^\s*\|/.test(lines[i])&&/^\s*\|\s*:?-/.test(lines[i+1]||"")){
        end=i+1;while(end+1<lines.length&&/^\s*\|/.test(lines[end+1]))end++;
      }else if(/^>\s?/.test(lines[i])){
        while(end+1<lines.length&&/^>\s?/.test(lines[end+1]))end++;
      }else{offset+=lines[i].length+1;continue;}
      const source=lines.slice(i,end+1).join("\n"),parsed=rich().parse(source);
      if(parsed.ok&&parsed.blocks.length&&Object.hasOwn(names,parsed.blocks[0].type)){
        const block=parsed.blocks[0];
        if(block.type==="quote")block.text=parsed.blocks.map(v=>v.text).join("\n");
        found.push({start,end:start+source.length,line:i+1,block});
      }
      offset+=source.length+1;i=end;
    }
    return found;
  }
  function attach({field,button,validation,allowed,context,commit,onClose}){
    const doc=field.ownerDocument;
    const n=(tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
    const dialog=n("dialog","rich-editor-dialog");dialog.id="richEditorDialog";
    const heading=n("h2","","연구 요소 편집");heading.id="richEditorTitle";dialog.setAttribute("aria-labelledby",heading.id);
    const form=n("form");form.addEventListener("submit",event=>event.preventDefault());
    const existing=n("select");existing.id="richExisting";
    const type=n("select");type.id="richType";
    for(const [value,label] of Object.entries(names)){const o=n("option","",label);o.value=value;type.append(o);}
    const title=n("input");title.id="richTitle";title.maxLength=140;title.placeholder="제목 · 단위 · 기간 (확인된 경우)";
    const grid=n("div","rich-editor-grid");grid.id="richGrid";
    const text=n("textarea");text.id="richText";text.rows=6;
    const message=n("p","rich-editor-status");message.id="richEditorStatus";message.setAttribute("role","alert");
    const label=(caption,input)=>{const l=n("label","",caption);l.append(input);return l;};
    const titleLabel=label("제목·단위·기간",title),textLabel=label("내용",text);
    const controls=n("div","rich-editor-controls");
    const action=(id,caption,fn)=>{const b=n("button","secondary",caption);if(id)b.id=id;b.type="button";b.addEventListener("click",fn);return b;};
    const apply=action("richApply","본문에 적용",applyBlock),cancel=action("richCancel","취소",()=>close());
    const addRow=action("richAddRow","행 추가",()=>resize("row",1)),removeRow=action("richRemoveRow","마지막 행 삭제",()=>resize("row",-1));
    const addCol=action("richAddCol","열 추가",()=>resize("col",1)),removeCol=action("richRemoveCol","마지막 열 삭제",()=>resize("col",-1));
    controls.append(addRow,removeRow,addCol,removeCol);
    form.append(label("기존 요소 수정 또는 새 요소",existing),label("요소 종류",type),titleLabel,grid,controls,textLabel,
      n("p","editor-hint","단위·기간·원문 위치는 제목 또는 항목 설명에 적고 원문과 대조하세요. 결측값을 0으로 바꾸지 마세요. 본문에 적용하기 전 입력은 저장되지 않습니다."),message,apply,cancel);
    dialog.append(heading,form);doc.body.append(dialog);
    let base="",token=null,range=null,entries=[],model=null,changed=false,insertion=0;
    function blank(kind){return kind==="table"?{type:kind,head:["",""],rows:[["",""]]}:["metrics","bars"].includes(kind)?{type:kind,title:"",values:[{label:"",value:"",detail:""}]}:{type:kind,title:"",text:""};}
    function input(value,labelText){const e=n("input");e.value=value;e.setAttribute("aria-label",labelText);return e;}
    function paint(){
      grid.replaceChildren();message.textContent="";type.value=model.type;title.value=model.title||"";text.value=model.text||"";
      const tab=model.type==="table",series=["metrics","bars"].includes(model.type);
      titleLabel.hidden=tab||model.type==="quote";textLabel.hidden=tab||series;controls.hidden=!tab&&!series;addCol.hidden=removeCol.hidden=!tab;
      if(tab||series){
        const columns=tab?model.head:["항목","값 (그래프는 단위 없는 숫자)","설명·단위·기간·원문 위치"];
        const table=n("table");const head=n("tr");
        columns.forEach((value,i)=>{const cell=n("th");cell.append(tab?input(value,"열 "+(i+1)+" 제목"):n("span","",value));head.append(cell);});
        const thead=n("thead");thead.append(head);table.append(thead);
        const rows=n("tbody");const data=tab?model.rows:model.values.map(v=>[v.label,v.rawValue??v.value,v.detail]);
        data.forEach((values,i)=>{const row=n("tr");values.forEach((value,j)=>{const cell=n("td");cell.append(input(value||"",(i+1)+"행 "+(j+1)+"열"));row.append(cell);});rows.append(row);});
        table.append(rows);grid.append(table);
      }
    }
    function read(){
      const result={...model,title:title.value,text:text.value};
      const rows=[...grid.querySelectorAll("tbody tr")].map(row=>[...row.querySelectorAll("input")].map(e=>e.value));
      if(model.type==="table"){result.head=[...grid.querySelectorAll("th input")].map(e=>e.value);result.rows=rows;}
      else if(["metrics","bars"].includes(model.type))result.values=rows.map(([label,value,detail])=>({label,value,detail}));
      return result;
    }
    function resize(axis,delta){
      model=read();const tab=model.type==="table",limit=tab?60:model.type==="metrics"?8:16;
      const data=tab?model.rows:model.values;const size=axis==="col"?model.head.length:data.length;
      if(size+delta<(axis==="col"?2:1)||size+delta>(axis==="col"?8:limit)){message.textContent="행·열 허용 범위를 초과했습니다. 입력은 유지됩니다.";return;}
      if(delta<0&&!root.confirm("마지막 "+(axis==="col"?"열":"행")+"의 입력을 삭제할까요?"))return;
      if(axis==="col"){if(delta>0){model.head.push("");data.forEach(row=>row.push(""));}else{model.head.pop();data.forEach(row=>row.pop());}}
      else if(delta>0)data.push(tab?model.head.map(()=>""):{label:"",value:"",detail:""});else data.pop();
      changed=true;paint();
    }
    function close(reset=false){if(dialog.open)dialog.close();base="";token=null;range=null;entries=[];model=null;changed=false;grid.replaceChildren();text.value="";title.value="";message.textContent="";existing.replaceChildren();if(!reset){button.focus();onClose?.();}}
    function applyBlock(){
      if(!allowed()||token!==context()||field.value!==base){message.textContent="편집 대상이 변경되었거나 저장 중입니다. 입력을 보존한 채 최신 본문을 다시 확인하세요.";return;}
      let result;
      try{
        const encoded=encode(read());
        const from=range?.start??insertion,to=range?.end??from;
        const prefix=from&&base[from-1]!=="\n"?"\n\n":"",suffix=to<base.length&&base[to]!=="\n"?"\n\n":"";
        result=base.slice(0,from)+prefix+encoded+suffix+base.slice(to);
        if(result.length>50000)throw Error("본문 50,000자 제한을 초과합니다. 편집 입력은 유지됩니다.");
        commit(result,from+prefix.length+encoded.length);
      }catch(error){message.textContent=error.message;return;}
      close();field.focus();refresh();
    }
    function open(){
      if(!allowed())return;
      base=field.value;insertion=field.selectionStart;token=context();range=null;entries=components(base);changed=false;model=blank("table");
      existing.replaceChildren();const option=n("option","","새 요소 · 커서 위치에 삽입");option.value="";existing.append(option);
      entries.forEach((entry,i)=>{const o=n("option","",entry.line+"행 · "+names[entry.block.type]+" "+(entry.block.title||""));o.value=String(i);existing.append(o);});
      const active=entries.findIndex(entry=>field.selectionStart>=entry.start&&field.selectionStart<entry.end);
      if(active>=0){existing.value=String(active);range=entries[active];model=structuredClone(range.block);}
      paint();dialog.showModal();existing.focus();
    }
    existing.addEventListener("change",()=>{if(changed&&!root.confirm("이 요소에 적용하지 않은 입력을 버리고 이동할까요?")){existing.value=range?String(entries.indexOf(range)):"";return;}range=existing.value===""?null:entries[Number(existing.value)];model=range?structuredClone(range.block):blank(type.value);changed=false;paint();});
    type.addEventListener("change",()=>{if(changed&&!root.confirm("입력 중인 요소의 종류를 변경할까요?")){type.value=model.type;return;}model=blank(type.value);changed=true;paint();});
    form.addEventListener("input",()=>changed=true);dialog.addEventListener("cancel",e=>{e.preventDefault();close();});button.addEventListener("click",open);
    function refresh(){
      button.hidden=doc.getElementById("postKind").value!=="research";
      validation.replaceChildren();validation.hidden=!allowed()&&!field.value;
      if(doc.getElementById("postKind").value!=="research"){validation.hidden=true;return;}
      button.disabled=!rich();
      if(!rich()){validation.hidden=false;validation.textContent="연구 본문 검증기를 불러오지 못했습니다. 입력은 유지되며 발행은 차단됩니다.";return;}
      const parsed=rich().parse(field.value);validation.hidden=parsed.ok;
      for(const issue of parsed.diagnostics){const b=action("","본문 "+issue.line+"~"+issue.endLine+"행: "+issue.message,()=>{field.focus();const from=field.value.split("\n").slice(0,issue.line-1).join("\n").length+(issue.line>1?1:0);field.setSelectionRange(from,from);});validation.append(b);}
    }
    return {close,refresh};
  }
  root.SFC_RESEARCH_EDITOR=Object.freeze({encode,components,attach});
})(typeof window==="object"?window:globalThis);
