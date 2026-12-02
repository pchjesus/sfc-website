"use strict";
/* SFC Research Harness — optional, data-only article components.
   No HTML, script, URL, file or network content is evaluated. */
(function(root){
  const VERSION="0.1";
  const MAX_BODY=50000, MAX_TABLE_COLS=8, MAX_TABLE_ROWS=60, MAX_BARS=16, MAX_METRICS=8;
  const isPipe=line=>/^\s*\|.+\|\s*$/.test(line);
  const cells=line=>line.trim().replace(/^\||\|$/g,"").split(/(?<!\\)\|/).map(x=>x.trim().replace(/\\\|/g,"|"));
  const separator=line=>isPipe(line)&&cells(line).every(x=>/^:?-{3,}:?$/.test(x));
  const add=(parent,tag,cls,value)=>{
    const node=parent.ownerDocument.createElement(tag);
    if(cls)node.className=cls;
    if(value!==undefined)node.textContent=String(value);
    parent.append(node);
    return node;
  };
  function parse(raw){
    const input=String(raw||"").replace(/\r\n?/g,"\n").slice(0,MAX_BODY);
    const lines=input.split("\n");
    const blocks=[],issues=[];
    let paragraph=[];
    const flush=()=>{if(paragraph.length){blocks.push({type:"paragraph",text:paragraph.join("\n")});paragraph=[];}};
    for(let i=0;i<lines.length;i++){
      const line=lines[i],trim=line.trim();
      if(!trim){flush();continue;}
      const directive=/^:::(metrics|bars|note|formula)(?:\s+(.+))?$/.exec(trim);
      if(directive){
        let end=i+1;
        while(end<lines.length&&lines[end].trim()!==":::end")end++;
        if(end>=lines.length){issues.push("닫히지 않은 콘텐츠 블록: "+directive[1]);paragraph.push(line);continue;}
        flush();
        const type=directive[1],title=(directive[2]||"").slice(0,140);
        const rows=lines.slice(i+1,end).filter(x=>x.trim());
        if(type==="metrics"){
          const values=rows.slice(0,MAX_METRICS).map(cells).filter(x=>x.length>=2&&x[0]&&x[1]).map(x=>({label:x[0],value:x[1],detail:x[2]||""}));
          if(values.length)blocks.push({type,title,values});
          if(rows.length>MAX_METRICS)issues.push("핵심 수치 표시 개수 제한을 초과했습니다.");
        }else if(type==="bars"){
          const values=rows.slice(0,MAX_BARS).map(cells).filter(x=>x.length>=2&&x[0]&&/^[+-]?\d+(?:\.\d+)?$/.test(x[1])).map(x=>({label:x[0],value:Number(x[1]),detail:x[2]||""}));
          if(values.length)blocks.push({type,title,values});
          else issues.push("막대그래프에 숫자 데이터가 없습니다.");
          if(rows.length>MAX_BARS)issues.push("막대그래프 항목 수 제한을 초과했습니다.");
        }else if(type==="note"){
          blocks.push({type,title:title||"해석 시 유의",text:rows.join("\n").slice(0,3000)});
        }else{
          blocks.push({type,text:rows.join("\n").slice(0,3000),title});
        }
        i=end;continue;
      }
      if(isPipe(line)&&i+1<lines.length&&separator(lines[i+1])){
        const head=cells(line);
        if(head.length>=2&&head.length<=MAX_TABLE_COLS&&cells(lines[i+1]).length===head.length){
          flush();
          const rows=[];
          i+=2;
          while(i<lines.length&&isPipe(lines[i])){
            const row=cells(lines[i]);
            if(row.length!==head.length){issues.push("표의 열 개수가 일치하지 않습니다.");break;}
            if(rows.length<MAX_TABLE_ROWS)rows.push(row);
            else if(rows.length===MAX_TABLE_ROWS){issues.push("표 행 개수 제한을 초과했습니다.");rows.push(null);}
            i++;
          }
          if(rows.at(-1)===null)rows.pop();
          i--;
          blocks.push({type:"table",head,rows});
          continue;
        }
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
    return {version:VERSION,blocks,issues};
  }
  function render(target,raw){
    if(!target||!target.ownerDocument)throw Error("DOM target required");
    const result=typeof raw==="string"?parse(raw):raw;
    target.replaceChildren();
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
        const table=add(box,"table","sfc-rich-table"),thead=add(table,"thead");
        const tr=add(thead,"tr");block.head.forEach(x=>add(tr,"th","",x).setAttribute("scope","col"));
        const tbody=add(table,"tbody");
        for(const data of block.rows){const row=add(tbody,"tr");data.forEach(x=>add(row,"td","",x));}
      }else if(block.type==="bars"){
        const figure=add(target,"figure","sfc-rich-bars");
        if(block.title)add(figure,"figcaption","",block.title);
        const max=Math.max(1,...block.values.map(x=>Math.abs(x.value)));
        for(const item of block.values){
          const row=add(figure,"div","sfc-rich-bar-row");
          add(row,"span","sfc-rich-bar-label",item.label);
          const track=add(row,"div","sfc-rich-bar-track");
          track.setAttribute("aria-hidden","true");
          add(track,"span","sfc-rich-bar-mid");
          const bar=add(track,"span","sfc-rich-bar "+(item.value<0?"is-negative":"is-positive"));
          bar.style.width=(Math.abs(item.value)/max*49.5).toFixed(2)+"%";
          add(row,"span","sfc-rich-bar-value",(item.value>0?"+":"")+item.value);
          if(item.detail)add(row,"small","sfc-rich-bar-detail",item.detail);
        }
        add(figure,"p","sfc-rich-chart-note","막대 길이는 표시된 항목 중 절댓값이 가장 큰 값을 기준으로 비교합니다. 정확한 값은 각 행 오른쪽 숫자를 참조하세요.");
      }
    }
    return result;
  }
  root.SFC_RESEARCH_RICH=Object.freeze({version:VERSION,parse,render});
})(typeof window==="object"?window:globalThis);
