"use strict";
/* SFC Research Harness — optional, data-only article components.
   No HTML, script, URL, file or network content is evaluated. */
(function(root){
  const VERSION="0.1";
  const MAX_BODY=50000, MAX_TABLE_COLS=8, MAX_TABLE_ROWS=60, MAX_BARS=16, MAX_METRICS=8;
  const isPipe=line=>/^\s*\|.+\|\s*$/.test(line);
  // Escape only backslash and pipe; never discard other author characters.
  function cells(line){
    let value=line.trim();
    if(value.startsWith("|"))value=value.slice(1);
    if(value.endsWith("|"))value=value.slice(0,-1);
    const result=[];let cell="";
    for(let i=0;i<value.length;i++){
      const ch=value[i];
      if(ch==="\\"&&(value[i+1]==="|"||value[i+1]==="\\")){cell+=value[++i];}
      else if(ch==="|"){result.push(cell.trim());cell="";}
      else cell+=ch;
    }
    result.push(cell.trim());return result;
  }
  function numeric(value){
    if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value))return false;
    const number=Number(value);
    return Number.isFinite(number)&&Math.abs(number)<=Number.MAX_SAFE_INTEGER
      &&(number!==0||!/[1-9]/.test(value));
  }
  // Classify display tokens only. Keep chart validation and original text independent.
  const amount=String.raw`[+−-]?(?:\d[\d,]*(?:\.\d+)?|\.\d+)(?:\s*(?:%p?|bps?|[조억만천백]?원|배))?`;
  const tableNumber=new RegExp(String.raw`^(?:[-–—−]|N/A|\(?\s*${amount}(?:\s*[-~–—〜～]\s*${amount})?\s*\)?\**)`+"$","i");
  const separator=line=>isPipe(line)&&cells(line).every(x=>/^:?-{3,}:?$/.test(x));
  // Keep a valid table after a rejected heading pair available to the editor.
  function tableEnd(lines,start){
    const head=cells(lines[start]);
    const broken=separator(lines[start])||!separator(lines[start+1])||head.length<2||
      head.length>MAX_TABLE_COLS||cells(lines[start+1]).length!==head.length;
    let end=start+1;
    while(end+1<lines.length&&isPipe(lines[end+1])){
      if(broken&&separator(lines[end+2]||""))break;
      end++;
    }
    return end;
  }
  const add=(parent,tag,cls,value)=>{
    const node=parent.ownerDocument.createElement(tag);
    if(cls)node.className=cls;
    if(value!==undefined)node.textContent=String(value);
    parent.append(node);
    return node;
  };
  function parse(raw){
    if(typeof raw!=="string")return {version:VERSION,source:"",ok:false,blocks:[],issues:["본문은 문자열이어야 합니다."],diagnostics:[{line:1,endLine:1,message:"본문은 문자열이어야 합니다."}]};
    const input=raw.replace(/\r\n?/g,"\n");
    const blocks=[],issues=[],diagnostics=[];
    const issue=(message,line,endLine=line)=>{issues.push(message);diagnostics.push({line,endLine,message});};
    const MAX_SECTION=3000,MAX_TITLE=140;
    if(input.length>MAX_BODY){
      // Never publish an incomplete version of the report, even if a caller bypassed textarea maxlength.
      const message="본문이 "+MAX_BODY.toLocaleString("en-US")+"자 제한을 초과합니다. 원문은 보존되며 분할 또는 축약 후 다시 검수해야 합니다.";
      issue(message,1,input.split("\n").length);
      return {version:VERSION,source:raw,ok:false,blocks:[{type:"paragraph",text:input}],issues,diagnostics};
    }
    const lines=input.split("\n");
    let paragraph=[];
    const flush=()=>{if(paragraph.length){blocks.push({type:"paragraph",text:paragraph.join("\n")});paragraph=[];}};
    let startLine=1;
    const invalid=(original,message)=>{flush();issue(message,startLine,startLine+original.split("\n").length-1);blocks.push({type:"paragraph",text:original});};
    for(let i=0;i<lines.length;i++){
      const line=lines[i],trim=line.trim();startLine=i+1;
      if(!trim){flush();continue;}
      const directive=/^:::(metrics|bars|bars-vertical|note|formula|table-column)(?:\s+(.+))?$/.exec(trim);
      if(directive){
        let end=i+1;
        while(end<lines.length&&lines[end].trim()!==":::end")end++;
        if(end>=lines.length){invalid(lines.slice(i).join("\n"),"닫히지 않은 콘텐츠 블록: "+directive[1]+". :::end를 추가해 주세요.");break;}
        const original=lines.slice(i,end+1).join("\n"),type=directive[1],title=directive[2]||"";
        const linesInBlock=lines.slice(i+1,end),rows=linesInBlock.filter(x=>x.trim());
        i=end;
        if(title.length>MAX_TITLE){invalid(original,"블록 제목은 "+MAX_TITLE+"자 이하여야 합니다.");continue;}
        if(linesInBlock.some(x=>x.trim().startsWith(":::"))){invalid(original,"콘텐츠 블록은 중첩할 수 없습니다. 각 블록을 따로 닫아 주세요.");continue;}
        if(type==="table-column"){
          // Explicit layout wrapper. Old Markdown tables keep their original appearance.
          if(title||linesInBlock.length<3||linesInBlock.some(row=>!isPipe(row))){
            invalid(original,"좌측 강조 표는 :::table-column 다음에 표 제목 행, | --- | 구분선, 본문 행을 넣고 :::end로 닫아야 합니다.");continue;
          }
          const head=cells(linesInBlock[0]),dashes=cells(linesInBlock[1]),body=linesInBlock.slice(2).map(cells);
          if(!separator(linesInBlock[1])||head.length<2||head.length>MAX_TABLE_COLS||dashes.length!==head.length
            ||body.length>MAX_TABLE_ROWS||body.some(row=>row.length!==head.length)){
            invalid(original,"좌측 강조 표는 2~"+MAX_TABLE_COLS+"열, 최대 "+MAX_TABLE_ROWS+"행이며 제목·구분선·각 행의 열 수가 일치해야 합니다.");continue;
          }
          flush();blocks.push({type:"table",head,rows:body,layout:"column"});continue;
        }
        if(type==="metrics"||type==="bars"||type==="bars-vertical"){
          const limit=type==="metrics"?MAX_METRICS:MAX_BARS;
          let reference=null,refError="";
          const dataRows=[];
          for(const row of rows){
            const parts=cells(row);
            // Four-column explicit marker cannot collide with any pre-RP-3 valid row.
            const explicit=parts[0]==="::ref"&&parts.length===4&&parts[3]==="reference";
            const legacy=parts.length>=2&&parts.length<=3&&parts[0]&&parts[1]&&(type==="metrics"||numeric(parts[1]));
            const mutedRow=type!=="metrics"&&parts.length===4&&parts[0]&&numeric(parts[1])&&(parts[3]==="muted"||parts[3]==="");
            const draftAlias=type!=="metrics"&&!legacy&&!mutedRow&&/^::ref(?:\s|$)/.test(row.trim());
            if(explicit||draftAlias){
              if(type==="metrics"){refError="기준선(::ref)은 막대그래프에서만 사용할 수 있습니다.";break;}
              if(reference){refError="기준선(::ref)은 그래프당 1개만 지정할 수 있습니다.";break;}
              const refParts=explicit?parts.slice(1,3):cells(row.trim().slice(5));
              if(refParts.length!==2||!numeric(refParts[0])||!refParts[1]||refParts[1].length>80){
                refError="기준선은 '::ref | 숫자 | 설명(80자 이하) | reference' 형식이어야 합니다.";break;
              }
              reference={value:Number(refParts[0]),rawValue:refParts[0],label:refParts[1]};
            }else dataRows.push(row);
          }
          if(refError){invalid(original,refError);continue;}
          const entries=dataRows.map(cells);
          if(entries.length===0||entries.length>limit){
            invalid(original,(type==="metrics"?"핵심 수치":"막대그래프")+"는 1~"+limit+"개 항목이 필요합니다. 원본 항목은 생략하지 않았습니다.");continue;
          }
          const maxCols=type==="metrics"?3:4;
          if(entries.some(x=>x.length<2||x.length>maxCols||!x[0]||!x[1])){
            invalid(original,"수치/그래프 항목의 형식이 올바르지 않습니다. '항목 | 값 | 설명' 형식을 확인해 주세요.");continue;
          }
          if(type==="metrics"){
            flush();
            blocks.push({type,title,values:entries.map(x=>({label:x[0],value:x[1],detail:x[2]||""}))});
          }else{
            if(entries.some(x=>!numeric(x[1]))){
              invalid(original,"막대그래프 값은 단위가 없는 유한 숫자여야 합니다. 단위·기간·유의성은 제목이나 설명에 기록해 주세요.");continue;
            }
            if(entries.some(x=>x.length===4&&x[3]!==""&&x[3]!=="muted")){
              invalid(original,"막대그래프 4번째 항목은 비유의/참고 구분용 'muted'만 허용합니다.");continue;
            }
            flush();
            const graph={type:"bars",title,values:entries.map(x=>{
              const item={label:x[0],value:Number(x[1]),rawValue:x[1],detail:x[2]||""};
              if(x[3]==="muted")item.muted=true;
              return item;
            })};
            if(type==="bars-vertical")graph.orientation="vertical";
            if(reference)graph.reference=reference;
            blocks.push(graph);
          }
        }else{
          const full=linesInBlock.join("\n");
          if(full.length>MAX_SECTION){invalid(original,"주의사항/수식 블록은 "+MAX_SECTION+"자 이하여야 합니다. 내용은 보존됩니다.");continue;}
          flush();
          blocks.push({type,title:type==="note"?(title||"해석 시 유의"):title,text:full});
        }
        continue;
      }
      if(trim.startsWith(":::")){
        issue("알 수 없거나 닫힘 위치가 잘못된 블록 표기입니다: "+trim.slice(0,80),i+1);
        paragraph.push(line);continue;
      }
      if(isPipe(line)&&isPipe(lines[i+1]||"")){
        const start=i;
        i=tableEnd(lines,start);
        const group=lines.slice(start,i+1),original=group.join("\n");
        if(separator(line)||!separator(group[1])){
          invalid(original,"표 제목 행과 바로 다음 구분선(| --- | --- |)을 확인해 주세요.");continue;
        }
        const head=cells(line),dashes=cells(group[1]);
        if(head.length<2||head.length>MAX_TABLE_COLS||dashes.length!==head.length){
          invalid(original,"표 제목 행은 2~"+MAX_TABLE_COLS+"열이며 구분선의 열 수와 일치해야 합니다.");continue;
        }
        const rows=group.slice(2).map(cells);
        if(rows.length>MAX_TABLE_ROWS){
          invalid(original,"표 행 개수가 "+MAX_TABLE_ROWS+"행을 초과합니다. 모든 행은 원문으로 보존되며 표를 나누어야 합니다.");continue;
        }
        if(rows.some(x=>x.length!==head.length)){
          invalid(original,"표 본문과 제목의 열 개수가 일치하지 않습니다. 원문 내용은 보존됩니다.");continue;
        }
        flush();blocks.push({type:"table",head,rows});continue;
      }
      const heading=/^(#{1,3})\s+(.+)$/.exec(trim);
      if(heading){flush();blocks.push({type:"heading",level:heading[1].length,text:heading[2]});continue;}
      const quote=/^>\s?(.*)$/.exec(trim);
      if(quote){flush();blocks.push({type:"quote",text:quote[1]});continue;}
      const item=/^(?:[-*]\s+|(\d+)[.)]\s+)(.+)$/.exec(trim);
      if(item){flush();blocks.push({type:item[1]?"ordered-item":"item",text:item[2]});continue;}
      paragraph.push(line);
    }
    flush();
    return {version:VERSION,source:raw,ok:issues.length===0,blocks,issues,diagnostics};
  }
  function render(target,raw){
    if(!target||!target.ownerDocument)throw Error("DOM target required");
    const result=parse(typeof raw==="string"?raw:raw?.source);
    target.replaceChildren();
    if(result.issues?.length){
      const warning=add(target,"aside","sfc-rich-validation");
      warning.setAttribute("role","alert");
      add(warning,"strong","","연구 본문 검토 필요 ("+result.issues.length+"건)");
      const list=add(warning,"ul");
      result.issues.slice(0,20).forEach(msg=>add(list,"li","",msg));
      if(result.issues.length>20)add(list,"li","","추가 오류 "+(result.issues.length-20)+"건. 저장 전 전체 원고를 확인해 주세요.");
    }
    let list=null,listType="";
    for(const block of result.blocks){
      if(block.type==="item"||block.type==="ordered-item"){
        const tag=block.type==="item"?"ul":"ol";
        if(!list||listType!==tag){list=add(target,tag,"sfc-rich-list");listType=tag;}
        add(list,"li","",block.text);continue;
      }
      list=null;listType="";
      if(block.type==="heading")add(target,block.level===1?"h2":"h3","",block.text);
      else if(block.type==="paragraph")add(target,"p","",block.text);
      else if(block.type==="quote")add(target,"blockquote","sfc-rich-quote",block.text);
      else if(block.type==="note"){
        const box=add(target,"aside","sfc-rich-note");
        add(box,"strong","",block.title);add(box,"p","",block.text);
      }else if(block.type==="formula"){
        const box=add(target,"figure","sfc-rich-formula");
        if(block.title)add(box,"figcaption","",block.title);
        add(box,"pre","",block.text);
      }else if(block.type==="metrics"){
        const section=add(target,"section","sfc-rich-metrics");
        if(block.title)add(section,"h3","",block.title);
        const grid=add(section,"dl","sfc-rich-metrics-grid");
        for(const entry of block.values){
          const card=add(grid,"div","sfc-rich-metric");
          add(card,"dt","",entry.label);add(card,"dd","",entry.value);
          if(entry.detail)add(card,"small","",entry.detail);
        }
      }else if(block.type==="table"){
        const box=add(target,"div","sfc-rich-table-scroll");
        box.setAttribute("role","region");box.setAttribute("aria-label","연구 데이터 표");box.tabIndex=0;
        const isColumn=block.layout==="column";
        const table=add(box,"table","sfc-rich-table"+(isColumn?" is-column-highlight":"")),thead=add(table,"thead");
        const tr=add(thead,"tr");block.head.forEach(x=>add(tr,"th",tableNumber.test(x)?"is-numeric":"",x).setAttribute("scope","col"));
        const tbody=add(table,"tbody");
        for(const data of block.rows){
          const row=add(tbody,"tr");
          data.forEach((x,i)=>{const cell=add(row,isColumn&&i===0?"th":"td",tableNumber.test(x)?"is-numeric":"",x);if(isColumn&&i===0)cell.setAttribute("scope","row");});
        }
      }else if(block.type==="bars"){
        const vertical=block.orientation==="vertical";
        const ref=block.reference||null;
        const figure=add(target,"figure","sfc-rich-bars"+(vertical?" is-vertical":"")+(ref?" has-reference":""));
        if(block.title)add(figure,"figcaption","",block.title);
        if(ref)add(figure,"p","sfc-rich-ref-legend","점선 기준선: "+ref.label+" ("+ref.rawValue+")");
        const max=Math.max(...block.values.map(x=>Math.abs(x.value)),ref?Math.abs(ref.value):0)||1;
        const refPos=ref?(50+(ref.value/max)*49.5).toFixed(2)+"%":null;
        if(vertical){
          const scroller=add(figure,"div","sfc-rich-vertical-scroll");
          scroller.setAttribute("role","region");scroller.setAttribute("aria-label","세로 막대그래프");scroller.tabIndex=0;
          const columns=add(scroller,"div","sfc-rich-vertical-grid");
          columns.style.setProperty("--sfc-series-count",String(block.values.length));
          for(const item of block.values){
            const col=add(columns,"div","sfc-rich-vertical-item"+(item.muted?" is-muted":""));
            if(item.muted)col.dataset.muted="true";
            add(col,"strong","sfc-rich-vertical-value",item.rawValue);
            const track=add(col,"div","sfc-rich-vertical-track");
            track.setAttribute("aria-hidden","true");
            add(track,"span","sfc-rich-vertical-zero");
            if(refPos){const line=add(track,"span","sfc-rich-vertical-ref");line.style.bottom=refPos;}
            const bar=add(track,"span","sfc-rich-vertical-bar "+(item.value<0?"is-negative":"is-positive")+(item.muted?" is-muted":""));
            bar.style.height=(Math.abs(item.value)/max*49.5).toFixed(2)+"%";
            add(col,"span","sfc-rich-vertical-label",item.label);
            if(item.detail||item.muted)add(col,"small","sfc-rich-vertical-detail",(item.muted?"[비강조] ":"")+(item.detail||""));
          }
        }else{
          for(const item of block.values){
            const row=add(figure,"div","sfc-rich-bar-row"+(item.muted?" is-muted":""));
            if(item.muted)row.dataset.muted="true";
            add(row,"span","sfc-rich-bar-label",item.label);
            const track=add(row,"div","sfc-rich-bar-track");
            track.setAttribute("aria-hidden","true");
            add(track,"span","sfc-rich-bar-mid");
            if(refPos){const line=add(track,"span","sfc-rich-bar-ref");line.style.left=refPos;}
            const bar=add(track,"span","sfc-rich-bar "+(item.value<0?"is-negative":"is-positive")+(item.muted?" is-muted":""));
            bar.style.width=(Math.abs(item.value)/max*49.5).toFixed(2)+"%";
            add(row,"span","sfc-rich-bar-value",item.rawValue);
            if(item.detail||item.muted)add(row,"small","sfc-rich-bar-detail",(item.muted?"[비강조] ":"")+(item.detail||""));
          }
        }
        const hasMuted=block.values.some(x=>x.muted);
        const scaleNote=ref?"표시된 항목과 비교 기준선 중 절댓값이 가장 큰 값":"표시된 항목 중 절댓값이 가장 큰 값";
        add(figure,"p","sfc-rich-chart-note",(vertical?"막대 높이는 ":"막대 길이는 ")+scaleNote+"을 기준으로 비교합니다. "
          +(vertical?"가운데 기준선은 0이며 위쪽은 양수, 아래쪽은 음수입니다. 정확한 값은 각 막대 위의 숫자를 참조하세요.":"정확한 값은 각 행 오른쪽 숫자를 참조하세요.")
          +(hasMuted?" 회색 막대는 작성자가 비강조한 항목입니다. 구체적인 의미는 항목 설명을 참조하세요.":""));
      }
    }
    return result;
  }
  root.SFC_RESEARCH_RICH=Object.freeze({version:VERSION,parse,render,tableEnd,limits:Object.freeze({MAX_BODY,MAX_TABLE_COLS,MAX_TABLE_ROWS,MAX_BARS,MAX_METRICS})});
})(typeof window==="object"?window:globalThis);
