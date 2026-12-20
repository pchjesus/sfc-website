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
  const breaks=/[\r\n\u2028\u2029]/;
  const cellName=(type,row,col)=>type==="table"?(row?row+"행 ":"제목 행 ")+(col+1)+"열":(row+1)+"번 항목 "+["이름","값","설명"][col];
  function scalar(value,where){
    if(typeof value!=="string"||breaks.test(value))throw Error((where?where+": ":"")+"셀·제목은 한 줄로 입력하세요. 줄바꿈과 보이지 않는 줄 나눔 문자(U+2028·U+2029)는 넣을 수 없고, 삭제하지 않았습니다.");
    return value;
  }
  const escape=value=>value.replace(/\\/g,"\\\\").replace(/\|/g,"\\|");
  function faithful(block,title,blocks){
    const type=block.type;
    const shape=()=>Error(object(names[type])+" 저장 형식으로 옮기면 다른 모양으로 읽힙니다. 줄 첫머리의 기호나 보이지 않는 문자를 확인해 주세요."+kept);
    const cell=(row,col,wanted,got)=>Error(cellName(type,row,col)+" 칸을 저장 형식으로 그대로 옮길 수 없습니다. 입력한 「"+wanted+"」가 저장하면 「"+got+"」로 읽힙니다. 칸 끝의 | 와 \\ 를 확인해 주세요."+kept);
    if(type==="quote"){
      const lines=block.text.split("\n");
      if(blocks.length!==lines.length||blocks.some((item,i)=>item.type!=="quote"||item.text!==("> "+lines[i]).trim().slice(2)))throw shape();
      return;
    }
    const got=blocks[0];
    if(blocks.length!==1||got.type!==type)throw shape();
    if(type==="table"){
      const wanted=[block.head,...block.rows],read=[got.head,...got.rows];
      if(read.length!==wanted.length||(got.layout||"row")!==(block.layout||"row"))throw shape();
      wanted.forEach((line,row)=>line.forEach((value,col)=>{if(read[row][col]!==value.trim())throw cell(row,col,value,read[row][col]);}));
    }else if(series(type)){
      if(got.values.length!==block.values.length||got.title!==title.trim()||(type==="bars"&&(got.orientation||"horizontal")!==(block.orientation||"horizontal")))throw shape();
      if(type==="bars"){
        const wantRef=block.reference&&((block.reference.rawValue??block.reference.value)!==undefined||block.reference.label)?block.reference:null;
        const gotRef=got.reference||null;
        if(Boolean(wantRef)!==Boolean(gotRef))throw shape();
        if(wantRef&&(gotRef.rawValue!==String(wantRef.rawValue??wantRef.value).trim()||gotRef.label!==String(wantRef.label||"").trim()))throw shape();
      }
      block.values.forEach((entry,row)=>{
        const read=[got.values[row].label,type==="bars"?got.values[row].rawValue:got.values[row].value,got.values[row].detail];
        [entry.label,entry.rawValue??entry.value,entry.detail||""].forEach((value,col)=>{if(read[col]!==value.trim())throw cell(row,col,value,read[col]);});
        if(type==="bars"&&Boolean(got.values[row].muted)!==Boolean(entry.muted))throw shape();
      });
    }else if(got.text!==block.text||title.trim()&&got.title!==title.trim())throw shape();
  }
  function encode(block){
    if(!Object.hasOwn(names,block?.type))throw Error("지원하지 않는 요소입니다.");
    const type=block.type,title=scalar(block.title||"","제목");let text;
    if(type==="table"){
      if(!Array.isArray(block.head)||!Array.isArray(block.rows))throw Error("표 제목과 행이 필요합니다.");
      if(block.head.length<2||block.head.length>8||!block.rows.length||block.rows.length>60)throw Error("표는 2~8열, 1~60행이어야 합니다.");
      if(block.rows.some(row=>!Array.isArray(row)||row.length!==block.head.length))throw Error("모든 행의 열 수가 일치해야 합니다.");
      [block.head,...block.rows].forEach((line,row)=>line.forEach((value,col)=>scalar(value,cellName(type,row,col))));
      if(block.head.some(v=>!v.trim()))throw Error("표의 열 제목을 입력하세요.");
      const row=values=>"| "+values.map(escape).join(" | ")+" |";
      text=[row(block.head),row(block.head.map(()=>"---")),...block.rows.map(row)].join("\n");
      if(![undefined,"row","column"].includes(block.layout))throw Error("표 강조 방향이 올바르지 않습니다.");
      const meta=[];
      for(const key of ["caption","source"])if(block[key])meta.push("::"+key+" "+scalar(block[key],key));
      if(block.highlight?.length)meta.push("::highlight "+block.highlight.join(","));
      if(block.layout==="column"||meta.length){
        text=[block.layout==="column"?":::table-column":":::table",...meta,text,":::end"].join("\n");
      }
    }else if(series(type)){
      if(!Array.isArray(block.values))throw Error("항목과 값이 필요합니다.");
      const lines=[];
      if(type==="bars"&&block.reference){
        const rv=scalar(String(block.reference.rawValue??block.reference.value??""),"기준선 값").trim();
        const rl=scalar(String(block.reference.label??""),"기준선 설명").trim();
        if(rv||rl){
          if(!rv||!rl)throw Error("기준선을 쓰려면 기준선 값(숫자)과 설명을 모두 입력하세요."+kept);
          lines.push("::ref | "+escape(rv)+" | "+escape(rl)+" | reference");
        }
      }
      block.values.forEach((v,row)=>{
        const cells=[v.label,v.rawValue??v.value,v.detail||""];
        cells.forEach((value,col)=>scalar(value,cellName(type,row,col)));
        const baseLine=cells.map(escape).join(" | ");
        if(type==="bars"&&v.muted)lines.push(baseLine+" | muted");
        else lines.push(baseLine+(cells[2].trim().endsWith("|")?" |":""));
      });
      if(type==="bars"&&![undefined,"horizontal","vertical"].includes(block.orientation))throw Error("그래프 방향이 올바르지 않습니다.");
      text=[":::"+(type==="bars"&&block.orientation==="vertical"?"bars-vertical":type)+(title?" "+title:""),...lines,":::end"].join("\n");
    }else{
      if(typeof block.text!=="string"||!block.text.trim())throw Error("내용을 입력하세요.");
      text=type==="quote"?block.text.split("\n").map(v=>"> "+v).join("\n"):[":::"+type+(title?" "+title:""),block.text,":::end"].join("\n");
    }
    const parsed=rich().parse(text);
    if(!parsed.ok)throw Error(parsed.issues.join(" / "));
    faithful(block,title,parsed.blocks);
    return text;
  }
  const pipe=line=>/^\s*\|.+\|\s*$/.test(line);
  const quoting=line=>/^>\s?(.*)$/.test(line.trim());
  const opener=/^:::(metrics|bars|bars-vertical|note|formula|table|table-column)(?:\s+(.+))?$/;
  function scan(raw){
    const lines=raw.split("\n"),found=[];let offset=0;
    for(let i=0;i<lines.length;i++){
      const start=offset;let end=i,kind="";
      if(opener.test(lines[i].trim())){
        end=i+1;while(end<lines.length&&lines[end].trim()!==":::end")end++;
        if(end>=lines.length){found.push({kind:"open",start,end:raw.length,line:i+1,endLine:lines.length});break;}
        kind="block";
      }else if(pipe(lines[i])&&i+1<lines.length&&pipe(lines[i+1])){
        end=rich().tableEnd(lines,i);
        kind="table";
      }else if(quoting(lines[i])){kind="quote";while(end+1<lines.length&&quoting(lines[end+1]))end++;}
      const length=lines.slice(i,end+1).join("\n").length;
      if(kind)found.push({kind,start,end:start+length,line:i+1,endLine:end+1});
      offset+=length+1;i=end;
    }
    return found;
  }
  function components(raw){
    const found=[];
    for(const part of scan(raw)){
      if(part.kind==="open")continue;
      const parsed=rich().parse(raw.slice(part.start,part.end)),kind=parsed.blocks[0]?.type;
      if(!parsed.ok||!Object.hasOwn(names,kind)||parsed.blocks.some(v=>v.type!==kind)||kind!=="quote"&&parsed.blocks.length!==1)continue;
      const block=parsed.blocks[0];
      if(kind==="quote")block.text=parsed.blocks.map(v=>v.text).join("\n");
      found.push({start:part.start,end:part.end,line:part.line,endLine:part.endLine,block});
    }
    return found;
  }
  function occupied(raw){
    const zones=scan(raw).filter(part=>part.kind!=="table").map(part=>({start:part.start,end:part.end,line:part.line,endLine:part.endLine,open:part.kind==="open"}));
    const lines=raw.split("\n");let offset=0;
    for(let i=0;i<lines.length;i++){
      let end=i;while(pipe(lines[end])&&end+1<lines.length&&pipe(lines[end+1]))end++;
      const length=lines.slice(i,end+1).join("\n").length;
      if(end>i)zones.push({start:offset,end:offset+length,line:i+1,endLine:end+1,open:false});
      offset+=length+1;i=end;
    }
    return zones;
  }
  const zoneAt=(raw,caret)=>occupied(raw).find(zone=>caret>zone.start&&(zone.open?caret<=zone.end:caret<zone.end))||null;
  const matrixOf=block=>block.type==="table"
    ?[block.head.slice(),...block.rows.map(row=>row.slice())]
    :block.values.map(v=>[v.label||"",String(v.rawValue??v.value??""),v.detail||""]);
  const withMatrix=(block,matrix)=>block.type==="table"
    ?{...block,head:matrix[0],rows:matrix.slice(1)}
    :{...block,values:matrix.map(([label,value,detail],i)=>{
      const item={label,value,detail};
      if(block.type==="bars"&&block.values?.[i]?.muted)item.muted=true;
      return item;
    })};
  function remapRows(block,indices){
    if(!block.highlight)return block;
    const highlight=indices.flatMap((old,i)=>block.highlight.includes(old)?[i+1]:[]);
    return {...block,highlight};
  }
  function insertRow(block,at){
    const matrix=matrixOf(block),head=block.type==="table"?1:0,limit=rowLimit(block.type);
    if(matrix.length-head>=limit)throw Error(names[block.type]+"는 최대 "+limit+(head?"행":"개 항목")+"입니다. 더 늘리지 않았고"+kept);
    matrix.splice(at+head,0,Array(matrix[0].length).fill(""));
    if(block.type==="bars"){
      const nextValues=(block.values||[]).slice();nextValues.splice(at,0,{label:"",value:"",detail:""});
      return withMatrix({...block,values:nextValues},matrix);
    }
    if(block.highlight){
      const indices=block.rows.map((_,i)=>i+1);
      indices.splice(at,0,null);
      block=remapRows(block,indices);
    }
    return withMatrix(block,matrix);
  }
  function removeRow(block,at){
    const matrix=matrixOf(block),head=block.type==="table"?1:0;
    if(matrix.length-head<=1)throw Error((head?"행":"항목")+"은 1개 이상 있어야 합니다."+kept);
    matrix.splice(at+head,1);
    if(block.type==="bars"){
      const nextValues=(block.values||[]).slice();nextValues.splice(at,1);
      return withMatrix({...block,values:nextValues},matrix);
    }
    if(block.highlight){
      const indices=block.rows.map((_,i)=>i+1);
      indices.splice(at,1);
      block=remapRows(block,indices);
    }
    return withMatrix(block,matrix);
  }
  function moveRow(block,at,delta){
    const matrix=matrixOf(block),head=block.type==="table"?1:0,from=at+head,to=from+delta;
    if(to<head||to>=matrix.length)throw Error("더 옮길 자리가 없습니다."+kept);
    [matrix[from],matrix[to]]=[matrix[to],matrix[from]];
    if(block.type==="bars"){
      const nextValues=(block.values||[]).slice();[nextValues[at],nextValues[at+delta]]=[nextValues[at+delta],nextValues[at]];
      return withMatrix({...block,values:nextValues},matrix);
    }
    if(block.highlight){
      const indices=block.rows.map((_,i)=>i+1);
      [indices[at],indices[at+delta]]=[indices[at+delta],indices[at]];
      block=remapRows(block,indices);
    }
    return withMatrix(block,matrix);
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
    const rows=[];let row=[],i=0,quoted=false;
    for(;;){
      let cell,next;
      // A standalone ditto mark is a literal TSV cell, not an opener.
      const ditto=delimiter==="\t"&&text[i]==='"'&&(i+1===text.length||text[i+1]==="\t"||text[i+1]==="\n");
      if(text[i]==='"'&&!ditto){
        let j=i+1,value="",closed=false,escaped=false;
        while(j<text.length){
          if(text[j]==='"'){if(text[j+1]==='"'){value+='"';escaped=true;j+=2;continue;}closed=true;j++;break;}
          value+=text[j++];
        }
        const spreadsheetQuote=delimiter!=="\t"||escaped||value.includes("\n")||value.includes("\t");
        if(closed&&spreadsheetQuote&&(j===text.length||text[j]==="\n"||text[j]===delimiter)){cell=value;next=j;quoted=true;}
      }
      if(cell===undefined){next=i;while(next<text.length&&text[next]!=="\n"&&text[next]!==delimiter)next++;cell=text.slice(i,next);}
      row.push(cell);
      if(next>=text.length){rows.push(row);break;}
      if(text[next]==="\n"){rows.push(row);row=[];}
      i=next+1;
    }
    while(rows.length>1&&rows[rows.length-1].every(cell=>!cell))rows.pop();
    return {rows,quoted};
  }
  function widest(rows){let width=0;for(const line of rows)if(line.length>width)width=line.length;return width;}
  function parseClipboard(text){
    let value=typeof text==="string"?text.replace(/\r\n?/g,"\n"):"";
    if(value.endsWith("\n"))value=value.slice(0,-1);
    if(!/[\t\n]/.test(value))return {format:"text",rows:[[value]]};
    const tab=value.includes("\t");
    // Ambiguous standalone quote plus ragged physical rows could be a
    // multiline spreadsheet cell. Reject rather than silently merge/flatten.
    if(tab&&/(?:^|[\t\n])"(?=[\t\n]|$)/.test(value)){
      const widths=value.split("\n").filter(line=>line.length).map(line=>line.split("\t").length);
      if(widths.some(w=>w!==widths[0]))throw Error("따옴표와 줄바꿈이 섞여 표의 행을 안전하게 구분할 수 없습니다. 원본 범위를 확인하세요.");
    }
    const rows=split(value,tab?"\t":"").rows,width=widest(rows);
    for(const line of rows)while(line.length<width)line.push("");
    if(rows.length===1&&width===1&&!rows[0][0].includes("\n"))return {format:"text",rows};
    if(tab)return {format:"tsv",rows};
    const comma=split(value,","),columns=comma.rows[0].length;
    if(columns<2||comma.rows.some(line=>line.length!==columns))return {format:"lines",rows};
    if(comma.quoted&&!/\d,\d{3}(?!\d)/.test(value.replace(/"(?:[^"]|"")*"/g,"")))return {format:"csv",rows:comma.rows};
    const figures=value.split("\n").every(line=>!line.includes(",")||/^[^\d,]*\d{1,3}(?:,\d{3})+(?:\.\d+)?[^\d,]*$/.test(line));
    return figures?{format:"lines",rows}:{format:"lines",rows,alternative:comma.rows};
  }
  function paste(block,row,col,cells){
    const table=block.type==="table",matrix=matrixOf(block),head=table?1:0;
    const height=cells.length,width=widest(cells);
    cells.forEach((line,r)=>line.forEach((cell,c)=>{
      if(breaks.test(cell))throw Error("붙여넣은 내용의 "+(r+1)+"행 "+(c+1)+"열 칸에 "+(/[\r\n]/.test(cell)?"줄바꿈이":"보이지 않는 줄 나눔 문자(U+2028·U+2029)가")+" 있습니다. 칸에는 한 줄만 넣을 수 있어 아무것도 붙여넣지 않았습니다. 원본 칸에서 지운 뒤 다시 붙여넣으세요."+kept);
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
  function place(raw,caret){
    const zone=zoneAt(raw,caret);
    if(zone)return zone.open?zone.start:zone.end;
    if(caret===0||raw[caret-1]==="\n")return caret;
    const next=raw.indexOf("\n",caret);return next<0?raw.length:next;
  }
  function removeEmptyRows(block){
    const indices=block.rows.flatMap((row,i)=>row.some(v=>v.trim())?[i+1]:[]);
    return {...remapRows(block,indices),rows:indices.map(i=>block.rows[i-1])};
  }
  const hollowEntry=entry=>!(entry.label||"").trim()&&!String(entry.rawValue??entry.value??"").trim()&&!(entry.detail||"").trim();
  function compact(block){
    if(!series(block.type))return block;
    const values=block.values.filter(entry=>!hollowEntry(entry));
    return values.length&&values.length<block.values.length?{...block,values}:block;
  }
  const numeric=value=>rich().numeric(value);
  function numberAdvice(value){
    if(/[−–—]/.test(value))return "음수 기호는 키보드의 빼기(-)로 입력하세요.";
    if(value.includes(","))return "천 단위 쉼표는 세 자리씩 구분하세요. 단위는 설명에 적어 주세요.";
    const found=/^([^\d+\-.]*)([+-]?(?:\d+(?:\.\d*)?|\.\d+))(.*)$/.exec(value);
    if(found&&(found[1].trim()||found[3].trim())&&numeric(found[2]))return "그래프 값은 단위 없는 숫자만 됩니다. "+found[2]+" 만 남기고, 단위("+(found[1]+found[3]).trim()+")는 제목이나 설명에 적어 주세요.";
    return "그래프 값은 숫자여야 합니다. 음수(-3.2)와 소수(0.25)는 쓸 수 있습니다. 값이 없으면 0으로 바꾸지 말고 이 항목을 지운 뒤 사유를 본문에 적어 주세요.";
  }
  function problems(block){
    const found=[],add=(message,row,col,field)=>found.push({message,row,col,field});
    const title=(block.title||"").trim(),hidden="보이지 않는 줄 나눔 문자(U+2028·U+2029)가 들어 있습니다. 이 칸을 지우고 다시 입력하세요.";
    if(block.type!=="table"&&block.type!=="quote"){
      if(breaks.test(block.title||""))add(hidden,-1,-1,"title");
      else if(title.length>MAX_TITLE)add("제목은 "+MAX_TITLE+"자 이하여야 합니다. 지금 "+title.length+"자입니다.",-1,-1,"title");
    }
    if(block.type==="table")[block.head,...block.rows].forEach((line,row)=>line.forEach((value,col)=>{
      if(breaks.test(value))add(hidden,row,col);
      else if(!row&&!value.trim())add("열 제목을 입력하세요.",0,col);
    }));
    else if(series(block.type))block.values.forEach((entry,row)=>{
      const cells=[entry.label||"",String(entry.rawValue??entry.value??""),entry.detail||""],label=cells[0].trim(),value=cells[1].trim();
      if(hollowEntry(entry)&&compact(block)!==block)return;
      cells.forEach((cell,col)=>{if(breaks.test(cell))add(hidden,row,col);});
      if(!label)add("항목 이름을 입력하세요.",row,0);
      if(!value)add("값을 입력하세요.",row,1);
      else if(block.type==="bars"&&!breaks.test(cells[1])&&!numeric(value))add(numberAdvice(value),row,1);
    });
    else{
      const text=block.text||"";
      if(!text.trim())add("내용을 입력하세요.",-1,-1,"text");
      else if(block.type!=="quote"&&text.length>MAX_SECTION)add("내용은 "+MAX_SECTION.toLocaleString("en-US")+"자 이하여야 합니다. 지금 "+text.length.toLocaleString("en-US")+"자입니다.",-1,-1,"text");
    }
    return found;
  }
  const marked=Object.values(marks).join(",");
  function locate(raw,container){
    const drawn=[...container.querySelectorAll(marked)];
    const owners=components(raw).flatMap(entry=>entry.block.type==="quote"?entry.block.text.split("\n").map(text=>({entry,block:{type:"quote",text}})):[{entry,block:entry.block}]);
    const wanted=rich().parse(raw).blocks.filter(block=>Object.hasOwn(names,block.type));
    const sure=drawn.length===owners.length&&wanted.length===owners.length&&owners.every((owner,i)=>drawn[i].matches(marks[owner.block.type])&&JSON.stringify(wanted[i])===JSON.stringify(owner.block));
    return {links:sure?drawn.map((element,i)=>({element,entry:owners[i].entry})):[],blocked:!sure&&drawn.length+owners.length>0};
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
    const layout=n("select");layout.id="richLayout";
    const layoutLabel=labelled("표시 방식",layout);layoutLabel.id="richLayoutField";
    const refValue=n("input");refValue.id="richRefValue";refValue.placeholder="예: 100 (선택 · 숫자만)";refValue.autocomplete="off";
    const refLabel=n("input");refLabel.id="richRefLabel";refLabel.maxLength=80;refLabel.placeholder="예: 기준치 또는 업계 평균 (선택)";refLabel.autocomplete="off";
    const mutedList=n("div","component-muted-list");mutedList.id="richMutedList";
    const refGrid=n("div","component-ref-field");refGrid.append(labelled("비교 기준선 값 (선택)",refValue),labelled("기준선 설명 (선택)",refLabel));
    const refField=n("details","component-ref-details");refField.id="richRefField";refField.hidden=true;
    refField.append(n("summary","","기준선 · 비유의(회색) 막대 옵션"),refGrid,mutedList);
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
    const splitButton=action("richSplitCommas","쉼표로 칸 나누기",splitCommas,"");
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
    const feedback=n("div","component-grid-feedback");feedback.append(gridStatus,splitButton,undoButton);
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
    body.append(pick,titleField,layoutLabel,gridSection,refField,textField,previewSection,
      n("p","editor-hint","단위·기간·원문 위치는 제목이나 항목 설명에 적고 원문과 대조하세요. 결측값을 0으로 바꾸지 마세요. '본문에 적용'을 누르기 전에는 본문이 바뀌지 않고, 적용 전 입력은 저장되지 않습니다."));
    form.append(body,foot);
    const head=n("header","component-editor-head");head.append(heading,where);
    dialog.append(head,form);doc.body.append(dialog);
    let base="",token=null,range=null,entries=[],model=null,insertion=0,anchor=0,pristine="",back=null;
    let cursor=null,history=[],typed=false,attempted=false,drawing=false,lastFocus=null,seen=null,known=[];
    let offer=null,shown=null,pressing=false,owed=false;
    const touched=new Set();
    const blank=kind=>kind==="table"?{type:kind,head:["",""],rows:[["",""]]}:series(kind)?{type:kind,title:"",values:[{label:"",value:"",detail:""}]}:{type:kind,title:"",text:""};
    const offset=()=>model.type==="table"?1:0;
    const unit=()=>model.type==="table"?"행":"항목";
    const cellAt=(row,col)=>grid.querySelector('input[data-row="'+row+'"][data-col="'+col+'"]');
    const clip=value=>{const v=value.trim();return v.length>22?v.slice(0,22)+"…":v;};
    function read(){
      const result={...model,title:title.value,text:text.value};
      if(model.type==="bars"){
        const rv=refValue.value.trim(),rl=refLabel.value.trim();
        if(rv||rl)result.reference={rawValue:rv,value:rv,label:rl};
        else delete result.reference;
      }
      if(!gridded(model.type))return result;
      const rows=[...grid.querySelectorAll("tr")].filter(row=>row.querySelector("input"));
      const next=withMatrix(result,rows.map(row=>[...row.querySelectorAll("input")].map(e=>e.value)));
      if(model.type==="bars"){
        const buttons=[...mutedList.querySelectorAll(".component-muted-btn")];
        buttons.forEach((btn,i)=>{
          if(!next.values[i])return;
          if(btn.getAttribute("aria-pressed")==="true")next.values[i].muted=true;
          else delete next.values[i].muted;
        });
      }
      return next;
    }
    const sign=block=>JSON.stringify([
      block.type,block.title||"",gridded(block.type)?matrixOf(block):block.text,
      block.type==="table"?[block.layout||"row",block.highlight]:block.type==="bars"?[block.orientation||"horizontal",block.reference?.rawValue??"",block.reference?.label??"",block.values.map(v=>Boolean(v.muted))]:""
    ]);
    const signature=()=>sign(read());
    const unapplied=()=>Boolean(model)&&signature()!==pristine;
    function say(value,warn=false){gridStatus.textContent=value;gridStatus.classList.toggle("is-warning",warn);}
    function cellInput(value,row,col,caption){
      const input=n("input"),note=n("small","component-cell-note");
      input.value=value;input.dataset.row=String(row);input.dataset.col=String(col);input.autocomplete="off";input.setAttribute("aria-label",caption);
      note.id="richNote-"+row+"-"+col;note.hidden=true;return [input,note];
    }
    const mutedCaption=(label,index,muted)=>(index+1)+"번 "+(label?.trim()||"항목")+" · "+(muted?"회색":"기본");
    function syncMutedLabels(block){
      if(block.type!=="bars")return;
      [...mutedList.querySelectorAll(".component-muted-btn")].forEach((btn,i)=>{
        const entry=block.values[i];
        if(entry)btn.textContent=mutedCaption(entry.label,i,Boolean(entry.muted));
      });
    }
    function drawMutedList(){
      mutedList.replaceChildren();
      if(model?.type!=="bars")return;
      mutedList.append(n("span","component-muted-heading","비유의·참고(회색) 막대 표시:"));
      (model.values||[]).forEach((entry,index)=>{
        const muted=Boolean(entry.muted);
        const caption=mutedCaption(entry.label,index,muted);
        const btn=n("button","component-muted-btn",caption);
        btn.type="button";btn.setAttribute("aria-pressed",String(muted));
        btn.addEventListener("click",()=>{
          const next=btn.getAttribute("aria-pressed")!=="true";
          btn.setAttribute("aria-pressed",String(next));
          btn.textContent=mutedCaption(read().values[index]?.label,index,next);
          if(model.values?.[index]){if(next)model.values[index].muted=true;else delete model.values[index].muted;}
          typed=true;review();
        });
        mutedList.append(btn);
      });
    }
    function drawGrid(){
      drawing=true;grid.replaceChildren();drawing=false;
      if(!gridded(model.type)){mutedList.replaceChildren();return;}
      const tab=model.type==="table",isBars=model.type==="bars",matrix=matrixOf(model),table=n("table"),thead=n("thead"),tbody=n("tbody"),top=n("tr");
      const captions=["항목",isBars?"값 (숫자만 · 음수·소수 가능)":"값 (단위 포함 가능)","설명 · 단위 · 기간 · 원문 위치"];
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
      drawMutedList();
    }
    function whereText(){
      if(range)return "본문 "+span(range)+"에 있는 "+(model.type===range.block.type
        ?object(names[model.type])+" 고칩니다. 적용하면 이 요소만 바뀌고 나머지 본문은 그대로입니다."
        :names[range.block.type]+" 자리에 "+object(names[model.type])+" 대신 넣습니다. 적용하기 전까지 본문은 그대로입니다.");
      if(!base.trim())return "본문이 비어 있어 맨 앞에 들어갑니다.";
      const zone=zoneAt(base,anchor),moved=!zone?"":zone.open
        ?"본문 "+zone.line+"행에서 연 블록이 :::end 로 닫히지 않아 그 아래는 모두 그 블록으로 읽힙니다. 블록을 건드리지 않도록 그 위에 넣습니다. "
        :"커서가 본문 "+span(zone)+"의 요소 안에 있어, 그 요소를 나누지 않고 바로 아래에 넣습니다. ";
      const line=base.slice(0,insertion).split("\n").length,start=insertion?base.lastIndexOf("\n",insertion-1)+1:0;
      const stop=base.indexOf("\n",insertion),near=clip(base.slice(start,stop<0?base.length:stop));
      return moved+"새 요소는 본문 "+line+"행"+(near?" 「"+near+"」 바로 "+(insertion===start?"위":"아래"):" (빈 줄)")+"에 들어갑니다. 적용한 뒤 '미리보기'에서 같은 자리에 보입니다.";
    }
    function describe(){
      heading.textContent=!range?"새 "+names[model.type]+" 넣기":model.type===range.block.type?names[model.type]+" 편집":names[range.block.type]+" → "+names[model.type]+" 교체";
      where.textContent=whereText();removeButton.hidden=!range;
      undoButton.hidden=!history.length;splitButton.hidden=!offer;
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
    function annotate(block=read(),found=problems(block)){
      let titleIssue="",textIssue="";owed=false;
      for(const input of grid.querySelectorAll("input"))flag(input,input.nextElementSibling,"");
      for(const item of found){
        if(item.field==="title"){titleIssue=item.message;continue;}
        if(item.field==="text"){textIssue=item.message;continue;}
        const input=cellAt(item.row,item.col);
        if(input&&(attempted||input.value.trim()||touched.has(item.row+":"+item.col)))flag(input,input.nextElementSibling,item.message);
      }
      titleNote.textContent=titleIssue||title.value.trim().length+"/"+MAX_TITLE+"자";titleNote.classList.toggle("is-error",Boolean(titleIssue));
      if(titleIssue)title.setAttribute("aria-invalid","true");else title.removeAttribute("aria-invalid");
      const visible=textIssue&&(attempted||text.value.trim()||touched.has("text"))?textIssue:"";
      textNote.textContent=visible||(block.type==="quote"?"":text.value.length.toLocaleString("en-US")+"/"+MAX_SECTION.toLocaleString("en-US")+"자");textNote.classList.toggle("is-error",Boolean(visible));
      if(visible)text.setAttribute("aria-invalid","true");else text.removeAttribute("aria-invalid");
      const tab=block.type==="table",total=tab?block.rows.length:series(block.type)?block.values.length:0;
      const empty=tab?block.rows.filter(row=>row.every(v=>!v.trim())).length:total?total-compact(block).values.length:0;
      hollow.hidden=!(empty&&empty<total);hollowDrop.textContent="빈 "+unit()+" 지우기";
      hollowText.textContent=tab?"빈 행이 "+empty+"개 있습니다. 그대로 적용하면 빈 행으로 보입니다.":"빈 항목 "+empty+"개는 적용할 때 넣지 않습니다.";
    }
    function draw(block,found){
      let encoded=null,failure="";
      if(!found.length)try{encoded=encode(compact(block));}catch(error){failure=error.message;}
      previewFrame.hidden=encoded===null;previewEmpty.hidden=encoded!==null;previewEmpty.replaceChildren();
      if(encoded!==null){if(encoded!==shown){rich().render(preview,encoded);shown=encoded;}return;}
      preview.replaceChildren();shown=null;
      const list=n("ul");
      for(const item of found.slice(0,8))list.append(n("li","",(item.field==="title"?"제목":item.field==="text"?"내용":cellName(block.type,item.row,item.col))+": "+item.message));
      if(found.length>8)list.append(n("li","","그 밖에 "+(found.length-8)+"곳"));
      if(failure)list.append(n("li","",failure));
      previewEmpty.append(n("p","",found.length?"아래 "+found.length+"곳을 채우거나 고치면 여기에 실제 모습이 보입니다.":"아직 그릴 수 없습니다."),list);
    }
    function review(){const block=read(),found=problems(block);syncMutedLabels(block);annotate(block,found);draw(block,found);}
    function propose(value){offer=value;splitButton.hidden=!value;}
    function refocus(){
      const active=doc.activeElement;
      if(active!==dialog&&dialog.contains(active)&&active.getClientRects().length)return;
      (cursor&&cellAt(cursor.row,cursor.col)||grid.querySelector("input")||cancel).focus();
    }
    function paint(){
      const kind=model.type,tab=kind==="table";
      type.value=kind;title.value=model.title||"";text.value=model.text||"";message.textContent="";say("");
      titleField.hidden=tab||kind==="quote";textField.hidden=gridded(kind);gridSection.hidden=!gridded(kind);dialog.classList.toggle("is-split",!tab);
      layoutLabel.hidden=kind!=="table"&&kind!=="bars";
      refField.hidden=kind!=="bars";
      refValue.value=kind==="bars"?String(model.reference?.rawValue??model.reference?.value??""):"";
      refLabel.value=kind==="bars"?String(model.reference?.label??""):"";
      layoutLabel.firstChild.textContent=kind==="table"?"표 강조 방향":"막대그래프 방향";
      layout.replaceChildren();
      if(kind==="table"||kind==="bars"){
        for(const [value,caption] of (tab?[["row","상단 행 강조 (기본)"],["column","좌측 열 강조"]]:[["horizontal","가로 막대 (기본)"],["vertical","세로 막대"]])){
          const option=n("option","",caption);option.value=value;layout.append(option);
        }
        layout.value=tab?(model.layout||"row"):(model.orientation||"horizontal");
      }
      colTools.hidden=!tab;rowUp.hidden=rowDown.hidden=tab;rowsLabel.textContent=unit();rowTools.setAttribute("aria-label",unit());
      rowAbove.setAttribute("aria-label","선택한 칸 위에 "+unit()+" 추가");rowBelow.setAttribute("aria-label","선택한 칸 아래에 "+unit()+" 추가");
      rowUp.setAttribute("aria-label","선택한 항목을 위로 이동");rowDown.setAttribute("aria-label","선택한 항목을 아래로 이동");rowDrop.setAttribute("aria-label","선택한 칸의 "+unit()+" 삭제");
      gridHint.textContent=tab
        ?"본문에서 :::table 또는 :::table-column과 :::end 사이에 표를 넣고 제목 행 앞에 ::caption 제목, ::source 출처, ::highlight 1,3을 각각 한 줄로 적을 수 있습니다. 스프레드시트에서 복사한 범위를 칸에 붙여넣으면 그 칸부터 채우고 모자란 행·열을 늘립니다. Tab·Enter·화살표로 칸을 옮기고, 마지막 칸에서 Tab을 누르면 행이 늘어납니다. Ctrl(⌘)+Enter는 본문에 적용입니다."
        :kind==="bars"
          ?"그래프 값은 단위 없는 숫자만 받습니다. 음수(-3.2)와 소수(0.25)를 쓸 수 있고, 단위와 기준 기간은 제목이나 설명에 적습니다. 스프레드시트의 2~3열을 그대로 붙여넣을 수 있습니다."
          :"값에는 단위를 함께 적을 수 있습니다(예: 12.5%). 스프레드시트의 2~3열을 그대로 붙여넣을 수 있습니다.";
      cursor=null;history=[];typed=false;attempted=false;touched.clear();propose(null);
      drawGrid();describe();review();
    }
    function load(entry){
      range=entry;model=entry?structuredClone(entry.block):blank(type.value);insertion=place(base,anchor);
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
      model=after;cursor=next;typed=false;touched.clear();message.textContent="";propose(null);drawGrid();describe();review();refocus();return true;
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
      if(mutate("빈 "+unit()+" 지우기",block=>block.type==="table"?removeEmptyRows(block):compact(block),null))say("빈 "+object(unit())+" 지웠습니다. '되돌리기'로 복구할 수 있습니다.");
    }
    function undo(){
      const last=history[history.length-1];
      if(!last||typed&&!root.confirm("'"+last.label+"' 뒤에 입력한 내용도 함께 되돌아갑니다. 계속할까요?"))return;
      history.pop();model={...last.block,title:title.value,text:text.value};cursor=last.cursor;typed=false;touched.clear();propose(null);
      if(model.type==="table")layout.value=model.layout||"row";
      else if(model.type==="bars"){layout.value=model.orientation||"horizontal";refValue.value=String(model.reference?.rawValue??model.reference?.value??"");refLabel.value=String(model.reference?.label??"");}
      drawGrid();describe();review();refocus();say("'"+last.label+"' 전으로 되돌렸습니다.");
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
      touched.add(input.dataset.row+":"+input.dataset.col);
      if(pressing)owed=true;else annotate();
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
    const grown=result=>result.cols||result.rows?" 모자란 "+[result.cols?"열 "+result.cols+"개":"",result.rows?unit()+" "+result.rows+"개":""].filter(Boolean).join("와 ")+"를 늘렸습니다.":"";
    function fill(before,row,col,cells){
      let result;
      try{result=paste(before,row,col,cells);}catch(error){say(error.message,true);return null;}
      if(result.replaced&&!root.confirm("붙여넣으면 이미 입력한 칸 "+result.replaced+"개의 내용이 바뀝니다. 계속할까요? '되돌리기'로 복구할 수 있습니다.")){say("붙여넣지 않았습니다."+kept);return null;}
      return result;
    }
    grid.addEventListener("paste",event=>{
      const input=event.target.closest("input[data-row]"),raw=event.clipboardData?.getData("text/plain")??"";
      if(!input||!/[\t\r\n]/.test(raw))return;
      event.preventDefault();
      const row=Number(input.dataset.row),col=Number(input.dataset.col);let data;
      try{data=parseClipboard(raw);}catch(error){say((error.message||"붙여넣은 내용을 읽지 못했습니다.")+" 아무것도 붙여넣지 않았습니다."+kept,true);return;}
      if(data.format==="text"){
        input.setRangeText(data.rows[0][0],input.selectionStart,input.selectionEnd,"end");
        input.dispatchEvent(new root.Event("input",{bubbles:true}));return;
      }
      const result=fill(read(),row,col,data.rows);
      if(!result||!mutate("붙여넣기",()=>result.block,{row,col}))return;
      focusCell(row,col);if(data.alternative)propose({row,col,cells:data.alternative});
      say(result.width+"열 "+result.height+"행을 붙여넣었습니다."+grown(result)+(data.format==="csv"?" 쉼표를 칸 구분으로 읽었습니다.":data.alternative?" 쉼표는 칸 구분으로 읽지 않았습니다. 나누려면 '쉼표로 칸 나누기'를 누르세요.":"")+" '되돌리기'로 복구할 수 있습니다.");
    });
    function splitCommas(){
      const last=history[history.length-1];
      if(!offer||!last)return;
      const {row,col,cells}=offer,result=fill(last.block,row,col,cells);
      if(!result)return;
      propose(null);model={...result.block,title:title.value,text:text.value};cursor={row,col};typed=false;touched.clear();
      drawGrid();describe();review();focusCell(row,col);
      say(result.width+"열 "+result.height+"행으로 쉼표에서 나눠 붙여넣었습니다."+grown(result)+" '되돌리기'를 누르면 붙여넣기 전으로 돌아갑니다.");
    }
    text.addEventListener("blur",()=>{if(model){touched.add("text");annotate();}});
    form.addEventListener("input",event=>{
      if(!model||event.target===existing||event.target===type)return;
      typed=true;message.textContent="";propose(null);say("");review();
    });
    dialog.addEventListener("pointerdown",()=>{pressing=true;},true);
    for(const name of ["pointerup","pointercancel"])doc.addEventListener(name,()=>{pressing=false;},true);
    doc.addEventListener("click",()=>{if(owed&&model)annotate();});
    function guard(){
      if(token!==context()||field.value!==base){message.textContent="편집 대상 본문이 이 창을 연 뒤에 바뀌었습니다. 입력은 지우지 않았습니다. 필요한 내용을 복사해 둔 뒤 닫고 최신 본문에서 다시 열어 주세요.";return false;}
      if(!allowed()){message.textContent="저장 또는 검수가 진행 중입니다. 잠시 뒤 다시 눌러 주세요."+kept;return false;}
      return true;
    }
    function close(reset=false){
      const restore=back;
      base="";token=null;range=null;entries=[];model=null;back=null;cursor=null;history=[];typed=false;attempted=false;pristine="";lastFocus=null;touched.clear();
      shown=null;pressing=false;owed=false;propose(null);
      if(reset){seen=null;known=[];}
      if(dialog.open)dialog.close();
      grid.replaceChildren();preview.replaceChildren();previewEmpty.replaceChildren();existing.replaceChildren();
      text.value="";title.value="";refValue.value="";refLabel.value="";message.textContent="";where.textContent="";say("");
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
        const above=before.slice(before.lastIndexOf("\n",before.length-2)+1).replace(/\n$/,""),below=after.replace(/^\n/,"").split("\n",1)[0];
        const merges=line=>encoded.startsWith("|")?pipe(line):encoded.startsWith(">")&&quoting(line);
        const prefix=!before?"":range?(merges(above)?"\n":""):before.endsWith("\n\n")?"":before.endsWith("\n")?"\n":"\n\n";
        const suffix=!after?"":range?(merges(below)?"\n":""):after.startsWith("\n\n")?"":after.startsWith("\n")?"\n":"\n\n";
        const result=before+prefix+encoded+suffix+after,at=from+prefix.length;
        if(result.length>MAX_BODY)throw Error("본문 50,000자 제한을 초과합니다. 편집 입력은 유지됩니다.");
        if(!components(result).some(entry=>entry.start===at&&entry.end===at+encoded.length&&entry.block.type===model.type))throw Error("이 자리에 적용하면 이웃한 줄과 합쳐져 다르게 읽힙니다. 바로 붙은 줄이나 닫히지 않은 블록이 있는지 본문에서 확인해 주세요."+kept);
        commit(result,at+encoded.length);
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
    const titled=kind=>kind!=="table"&&kind!=="quote";
    layout.addEventListener("change",()=>{
      if(!model||!["table","bars"].includes(model.type))return;
      const updated=read();
      if(updated.type==="table"){
        delete updated.layout;
        if(layout.value==="column")updated.layout="column";
      }else{
        delete updated.orientation;
        if(layout.value==="vertical")updated.orientation="vertical";
      }
      model=updated;typed=true;message.textContent="";review();
    });
    type.addEventListener("change",()=>{
      const before=read(),next={...blank(type.value),title:before.title},dirty=unapplied();let carried=false;
      if(series(before.type)&&series(next.type)){next.values=before.values;carried=true;}
      else if(!gridded(before.type)&&!gridded(next.type)){next.text=before.text;carried=true;}
      const filled=gridded(before.type)?matrixOf(before).some(row=>row.some(v=>v.trim())):Boolean(before.text.trim());
      const question=!carried&&filled
        ?"입력한 내용을 비우고 "+toward(names[next.type])+" 바꿀까요? 본문은 '본문에 적용'을 누르기 전까지 바뀌지 않습니다."
        :titled(before.type)&&!titled(next.type)&&before.title.trim()
          ?names[next.type]+"에는 제목 칸이 없어 입력한 제목 「"+clip(before.title)+"」은 적용할 때 들어가지 않습니다. "+toward(names[next.type])+" 바꿀까요?"
          :"";
      const losesCues=before.type==="bars"&&next.type!=="bars"&&(before.reference||before.values.some(v=>v.muted));
      if(losesCues&&!root.confirm("다른 요소로 바꾸면 비교 기준선과 비강조 속성이 없어집니다. 계속할까요?")){type.value=model.type;return;}
      if(dirty&&question&&!root.confirm(question)){type.value=model.type;return;}
      if(range&&!carried&&next.type===range.block.type){load(range);return;}
      model=next;paint();
      if(!dirty)pristine=signature();else if(!carried)pristine=sign(blank(next.type));
    });
    dialog.addEventListener("cancel",event=>{event.preventDefault();requestClose();});
    dialog.addEventListener("close",()=>{
      if(!model)return;
      const target=lastFocus;dialog.showModal();(target&&dialog.contains(target)?target:cancel).focus();
    });
    dialog.addEventListener("focusin",event=>{lastFocus=event.target;});
    dialog.addEventListener("keydown",event=>{
      pressing=false;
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
      const found=rich()?locate(field.value,container):{links:[],blocked:false};
      return {blocked:found.blocked,links:found.links.map(({element,entry})=>({element,start:entry.start,label:"본문 "+span(entry)+" · "+names[entry.block.type]+(entry.block.title?" · "+clip(entry.block.title):"")}))};
    }
    return {close,refresh,pending:unapplied,links,drawn:target=>Boolean(target.closest(marked)),edit:(start,restore)=>open({start,restore})};
  }
  root.SFC_RESEARCH_EDITOR=Object.freeze({encode,components,occupied,parseClipboard,paste,insertRow,removeRow,moveRow,insertColumn,removeColumn,compact,remove,place,problems,locate,attach});
})(typeof window==="object"?window:globalThis);
