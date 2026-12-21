"use strict";
(function(){
  const cms=window.SFC_CMS;
  let componentEditor=null;
  const $=id=>document.getElementById(id);
  let role=null,client=null,user=null,posts=[],current=null,busy=false,dirty=false,filter="all",checking=null,recovering=false;
  let autosaveTimer=null,stashTimer=null,toastTimer=null,authRecheck=false,splitPreviewTimer=null;
  const testPrefix=window.SFC_TEST_WORKSPACE===true?"sfc-test-workspace:":"";
  const legacyKey=testPrefix+"sfc-editor-draft-v2", recoveryPrefix=testPrefix+"sfc-editor-draft-v3:";
  let workId=null,epoch=0,blockedRecovery=false,pendingFiles={},previewUrl=null;
  let importCandidate=null,importRevision=0,importManual=false;
  let formatUndo=[],formatRedo=[],conflictHold=false,previewedBody=null;
  function updateFormatButtons(){$("undoFormat").disabled=busy||!formatUndo.length;$("redoFormat").disabled=busy||!formatRedo.length;}
  function resetFormatHistory(){formatUndo=[];formatRedo=[];updateFormatButtons();}
  function clearComparison(){$("comparisonPanel").hidden=true;$("comparisonRows").replaceChildren();}
  const editorFields=["postKind","postTitle","postExcerpt","postBody","postCoverUrl","postAttachmentUrl",
   "postSchedule","researchSector","researchCompany","researchAuthor","researchMethod","researchLimitations"];
  function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
  const conflictHint="저장 충돌 · 글이 다른 곳에서 수정됐습니다. [서버 최신본 비교]로 차이를 확인한 뒤 필요한 내용을 복사해 두세요. 새로고침 후 최신본에 반영해 다시 저장해 주세요.";
  function notify(message,error=false){
    const e=$("studioMessage");e.textContent=message;e.hidden=false;e.style.background=error?"#983f39":"#172d41";
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.hidden=true,6000);
  }
  function reveal(element){
    element.focus({preventScroll:true});
    element.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }
  const guide=$("studioGuideDialog");
  const guideTabs=[...guide.querySelectorAll('[role="tab"]')];
  function selectGuideTab(tab){
    for(const item of guideTabs){
      const selected=item===tab;
      item.setAttribute("aria-selected",String(selected));
      item.tabIndex=selected?0:-1;
      const panel=$(item.getAttribute("aria-controls"));
      panel.hidden=!selected;
      if(selected)panel.scrollTop=0;
    }
    tab.focus({preventScroll:true});
  }
  guideTabs.forEach((tab,index)=>{
    tab.onclick=()=>selectGuideTab(tab);
    tab.onkeydown=event=>{
      const count=guideTabs.length;
      const next={ArrowLeft:(index+count-1)%count,ArrowRight:(index+1)%count,Home:0,End:count-1}[event.key];
      if(next===undefined)return;
      event.preventDefault();
      selectGuideTab(guideTabs[next]);
    };
  });
  for(const opener of [$("openStudioGuide"),$("openGuideFromHelp")]){
    opener.onclick=()=>{
      if(!user||guide.open)return;
      const top=window.scrollY;
      guide.onclose=()=>{
        if(!user)return;
        opener.focus({preventScroll:true});
        window.scrollTo({top,behavior:"instant"});
      };
      guide.showModal();
      selectGuideTab(guideTabs[0]);
    };
  }
  $("closeStudioGuide").onclick=()=>guide.close();
  guide.onclick=event=>{
    if(event.target!==guide)return;
    const rect=guide.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)guide.close();
  };
  function visible(target){
    $("openStudioGuide").hidden=target!=="studioPanel";
    if(target!=="studioPanel"&&guide.open){guide.onclose=null;guide.close();}
    ["studioSetup","studioLogin","studioReset","studioPanel"].forEach(id=>$(id).hidden=id!==target);
    $("studioLogout").hidden=target!=="studioPanel";
    $("studioAccount").hidden=target!=="studioPanel";
  }
  function showPane(pane){
    if(reviewTicket)closePublication();
    if(!user||(pane==="developer"&&role!=="developer"))return;
    document.querySelectorAll("[data-pane-view]").forEach(e=>e.hidden=e.dataset.paneView!==pane);
    document.querySelectorAll("[data-pane]").forEach(e=>{
      const active=e.dataset.pane===pane;e.classList.toggle("selected",active);e.setAttribute("aria-current",active?"page":"false");
    });
    if(pane==="posts"){renderPosts();}else{window.dispatchEvent(new CustomEvent("sfc:pane",{detail:{pane}}));}
  }
  function validUrl(v){return !v||Boolean(cms.safeUrl(v));}
  function asIso(local){
    if(!local)return null;
    const dt=new Date(local);
    if(Number.isNaN(dt.getTime()))throw Error("날짜 형식을 확인해 주세요.");
    return dt.toISOString();
  }
  function toLocal(date){
    if(!date)return "";
    const dt=new Date(date);if(Number.isNaN(dt.getTime()))return "";
    const pad=n=>String(n).padStart(2,"0");
    return dt.getFullYear()+"-"+pad(dt.getMonth()+1)+"-"+pad(dt.getDate())+"T"+pad(dt.getHours())+":"+pad(dt.getMinutes());
  }
  function readPost(){
    return {
      kind:$("postKind").value,title:$("postTitle").value.trim(),
      excerpt:$("postExcerpt").value.trim(),body:$("postBody").value.trim(),
      cover_url:cms.safeUrl($("postCoverUrl").value.trim())||null,
      attachment_url:cms.safeUrl($("postAttachmentUrl").value.trim())||null,
      scheduled_at:asIso($("postSchedule").value),
      research_sector:$("researchSector").value.trim(),
      research_company:$("researchCompany").value.trim(),
      research_author:$("researchAuthor").value.trim(),
      research_method:$("researchMethod").value.trim(),
      research_limitations:$("researchLimitations").value.trim()
    };
  }
  function applyForm(item){
    componentEditor?.close(true);
    if(reviewTicket)closePublication();
    $("postKind").value=item?.kind||"notice";
    $("postTitle").value=item?.title||"";
    $("postExcerpt").value=item?.excerpt||"";
    $("postBody").value=item?.body||"";
    $("postCoverUrl").value=item?.cover_url||"";
    $("postAttachmentUrl").value=item?.attachment_url||"";
    $("postSchedule").value=toLocal(item?.scheduled_at);
    for(const [name,id] of [["research_sector","researchSector"],["research_company","researchCompany"],["research_author","researchAuthor"],
      ["research_method","researchMethod"],["research_limitations","researchLimitations"]])$(id).value=item?.[name]||"";
    $("postCoverFile").value="";$("postPdfFile").value="";
    $("researchFields").hidden=$("postKind").value!=="research";resetFormatHistory();clearComparison();
  }
  function key(id,owner=user?.id){return owner&&id?recoveryPrefix+encodeURIComponent(owner)+":"+encodeURIComponent(id):null;}
  function readScratch(id){try{return JSON.parse(sessionStorage.getItem(key(id))||"null");}catch(_){return null;}}
  function snapshots(owner=user?.id){
    if(!owner)return [];
    const prefix=recoveryPrefix+encodeURIComponent(owner)+":",rows=[];
    try{for(let i=0;i<sessionStorage.length;i++){
      const k=sessionStorage.key(i);if(!k?.startsWith(prefix))continue;
      try{const v=JSON.parse(sessionStorage.getItem(k));if(v?.userId===owner&&v.workId&&k===key(v.workId,owner)&&v.values)rows.push(v);}catch(_){}
    }}catch(_){}
    return rows.sort((a,b)=>b.savedAt-a.savedAt);
  }
  function renderRecovery(){
    const select=$("recoverySelect"),previous=select.value,rows=snapshots();
    select.replaceChildren(new Option("복구본 선택",""));
    for(const v of rows)select.append(new Option((v.values.postTitle||"제목 없는 글")+" · "+new Date(v.savedAt).toLocaleString("ko-KR"),v.workId));
    if(rows.some(v=>v.workId===previous))select.value=previous;
    $("recoveryControls").hidden=!rows.length;
  }
  function migrateLegacy(){
    try{const v=JSON.parse(sessionStorage.getItem(legacyKey)||"null");
      if(!v||v.userId!==user?.id||!v.values)return;
      const id=v.id||crypto.randomUUID(),k=key(id);
      if(!sessionStorage.getItem(k))sessionStorage.setItem(k,JSON.stringify({...v,workId:id,baseVersion:null,pendingFiles:{}}));
      sessionStorage.removeItem(legacyKey);
    }catch(_){}
  }
  function fileNames(){
    const names={...pendingFiles};
    for(const id of ["postCoverFile","postPdfFile"]){const f=$(id).files[0];if(f)names[id]=f.name;}
    return names;
  }
  function hasPending(){return Object.keys(fileNames()).length>0;}
  function pendingNotice(){
    const names=fileNames();
    $("editorFileNote").textContent=Object.keys(names).length?"선택/복구 파일: "+Object.values(names).join(", ")+" · 파일 자체는 임시저장되지 않습니다. 새로고침 후 재선택하세요.":"";
    $("discardPendingFiles").hidden=!Object.keys(names).length;
  }
  function detail(message){$("editorSaveDetail").textContent=message||"";}
  function savedTime(){return current?.updated_at?new Date(current.updated_at).toLocaleString("ko-KR"):"없음";}
  function stash(){
    if(!user||!workId||current?.deleted_at||(!dirty&&!hasPending()&&!(current?.status==="draft"&&$("postSchedule").value)))return false;
    try{sessionStorage.setItem(key(workId),JSON.stringify({id:current?.id||null,workId,userId:user.id,baseVersion:current?.updated_at||null,blockedRecovery,importManual,values:Object.fromEntries(editorFields.map(id=>[id,$(id).value])),pendingFiles:fileNames(),savedAt:Date.now()}));renderRecovery();return true;}
    catch(_){detail("이 기기에 복구본을 저장하지 못했습니다. 서버 저장 또는 본문 복사를 권장합니다.");return false;}
  }
  function forget(id=workId,owner=user?.id){try{const k=key(id,owner);if(k)sessionStorage.removeItem(k);}catch(_){}renderRecovery();}
  function clearPreviewFile(){if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;$("previewLocalPdf").hidden=true;$("previewLocalPdf").removeAttribute("href");}
  function restoreScratch(id,force=false){
    const v=readScratch(id);if(!v||v.userId!==user?.id||v.workId!==id||!v.values)return;
    if(!force&&!confirm("이전에 저장되지 않은 편집 내용이 있어요. 복구할까요? (취소해도 목록에 남습니다.)")){
      // A new editing session must never overwrite a deferred recovery.
      const fresh=crypto.randomUUID();workId=fresh;return;
    }
    if(Object.hasOwn(v.values,"postTitle"))for(const field of editorFields)$(field).value=typeof v.values[field]==="string"?v.values[field]:"";
    else applyForm(v.values);
    pendingFiles={};for(const field of ["postCoverFile","postPdfFile"])if(typeof v.pendingFiles?.[field]==="string")pendingFiles[field]=v.pendingFiles[field];
    resetFormatHistory();clearComparison();
    importManual=Boolean(v.importManual);
    blockedRecovery=Boolean(v.blockedRecovery||(current&&v.baseVersion!==current.updated_at));
    $("researchFields").hidden=$("postKind").value!=="research";$("publishPost").textContent=$("postSchedule").value?"예약·게시하기 ↗":"게시하기 ↗";markChanged(false);pendingNotice();
    if(blockedRecovery){detail("복구본과 서버 버전이 다릅니다. "+conflictHint);notify(conflictHint,true);}
    else detail("이 기기의 복구본을 불러왔습니다. 확인 후 저장하세요.");
  }
  function renderSplitPreview(){
    const pane=$("splitPreviewPane");
    if(!pane||pane.hidden||!user)return;
    const post={
      kind:$("postKind").value,
      title:$("postTitle").value.trim()||"(제목 미입력)",
      excerpt:$("postExcerpt").value.trim(),
      body:$("postBody").value,
      research_sector:$("researchSector").value.trim(),
      research_company:$("researchCompany").value.trim(),
      research_author:$("researchAuthor").value.trim(),
      research_method:$("researchMethod").value.trim(),
      research_limitations:$("researchLimitations").value.trim(),
      published_at:current?.published_at||null
    };
    try{
      cms.renderArticle(post,{
        title:$("splitPreviewTitle"),meta:$("splitPreviewMeta"),body:$("splitPreviewBody"),
        overview:$("splitPreviewOverview"),overviewText:$("splitPreviewExcerpt"),
        toc:$("splitPreviewToc"),idPrefix:"studio-split-preview",
        scroll:el=>el.scrollIntoView({block:"nearest",behavior:"instant"})
      });
    }catch(error){
      $("splitPreviewBody").replaceChildren(node("p","editor-hint","미리보기를 그리지 못했습니다. 본문은 그대로 보존됩니다."));
    }
  }
  function queueSplitPreview(){
    clearTimeout(splitPreviewTimer);
    splitPreviewTimer=null;
    if($("splitPreviewPane")?.hidden||!user)return;
    const revision=epoch;
    splitPreviewTimer=setTimeout(()=>{splitPreviewTimer=null;if(revision===epoch)renderSplitPreview();},160);
  }
  const limitsHint=node("p","editor-hint","본문에 연구 한계가 있는지 확인하세요. 별도 한계 필드는 본문과 중복되지 않을 때 말미에 표시됩니다.");
  limitsHint.id="limitationsHint";limitsHint.hidden=true;$("editorCounts").after(limitsHint);
  function updateCounts(){
    const body=$("postBody").value,limits=$("researchLimitations").value.trim();
    $("editorCounts").textContent="제목 "+$("postTitle").value.length+"/180 · 요약 "+$("postExcerpt").value.length+"/350 · 본문 "+body.length.toLocaleString()+"/50,000";
    limitsHint.hidden=$("postKind").value!=="research"||Boolean(limits&&body.includes(limits))||
      /(?:^|\n)#{1,3}\s+[^\n]*(?:한계|limitations?\b)[^\n]*\n\s*[^#\s]/i.test(body);
    componentEditor?.refresh();queueSplitPreview();
  }
  function markChanged(schedule=true){
    if(reviewTicket)closePublication();
    updateCounts();
    if(!user||!workId)return;
    syncReview();
    dirty=true;$("editorSavedAt").textContent="저장되지 않은 변경사항";
    if(!blockedRecovery)detail("마지막 서버 저장: "+savedTime());
    clearTimeout(stashTimer);stashTimer=setTimeout(stash,400);
    clearTimeout(autosaveTimer);
    if(schedule!==false&&!importManual&&!blockedRecovery&&!conflictHold&&(!current||current.status==="draft"))autosaveTimer=setTimeout(()=>savePost("draft",true),2600);
  }
  function selectPost(item,confirmDirty=true,newId=null){
    if(busy&&confirmDirty)return false;
    if(confirmDirty&&(dirty||hasPending())){
      if(!confirm("저장하지 않은 변경사항이 있어요. 복구본을 보관하고 다른 글로 이동할까요?"))return false;
      if(!stash()&&!confirm("복구본을 저장하지 못했습니다. 그래도 이동할까요?"))return false;
    }
    clearTimeout(autosaveTimer);clearTimeout(stashTimer);clearPreviewFile();
    clearImportReview();importManual=false;conflictHold=false;current=item||null;workId=newId||item?.id||crypto.randomUUID();dirty=false;pendingFiles={};blockedRecovery=false;applyForm(item);pendingNotice();updateCounts();
    syncReview(true);
    const trashed=Boolean(item?.deleted_at);
    $("editorMode").textContent=item?"EDIT / "+(trashed?"TRASHED":item.status.toUpperCase()):"NEW ARTICLE";
    $("editorSavedAt").textContent=item?"마지막 저장 "+cms.dateText(item.updated_at):"아직 저장되지 않음";detail("");
    $("trashedNotice").hidden=!trashed;
    $("trashedTitle").textContent=trashed?"「"+item.title+"」을 휴지통으로 이동했습니다.":"";
    $("trashedTime").textContent=trashed?"삭제 시각 · "+new Date(item.deleted_at).toLocaleString("ko-KR"):"";
    $("postForm").hidden=trashed;$("previewPanel").hidden=true;$("historyPanel").hidden=true;
    $("saveDraft").hidden=Boolean(item?.status==="published");
    $("publishPost").textContent=$("postSchedule").value?"예약·게시하기 ↗":"게시하기 ↗";
    $("trashPost").hidden=!item||trashed;$("restorePost").hidden=!trashed;$("deletePost").hidden=!trashed;
    $("historyButton").hidden=!item;$("duplicatePost").hidden=!item||trashed;$("compareServer").hidden=!item||trashed;$("unpublishPost").hidden=!item||item.status!=="published"||trashed;
    renderPosts();renderRecovery();
    if(trashed)reveal($("trashedNotice"));
    return true;
  }
  function newPost(){selectPost(null);}
  function openRecovery(){
    const id=$("recoverySelect").value,v=readScratch(id);if(!v)return;
    const item=posts.find(p=>p.id===(v.id||id));
    if(!item&&v.id){notify("서버 글을 먼저 확인해 주세요. 복구본은 보존됩니다.",true);return;}
    if(item?.deleted_at){notify("휴지통의 글은 먼저 복구해 주세요.",true);return;}
    if(selectPost(item||null,true,id))restoreScratch(id,true);
  }
  function discardRecovery(){
    const id=$("recoverySelect").value;
    if(!id){notify("삭제할 복구본을 먼저 선택하세요.",true);$("recoverySelect").focus();return;}
    if(id===workId){notify("현재 편집 중인 글의 복구본이에요. [＋ 새 글 작성]으로 이동한 뒤 복구본을 삭제해 주세요.",true);return;}
    if(confirm("선택한 이 기기의 복구본만 삭제할까요? 서버 글은 변경되지 않습니다."))forget(id);
  }
  function statusName(p){
    if(p.deleted_at)return "휴지통";
    if(p.status==="draft")return "임시글";
    if(p.scheduled_at&&new Date(p.scheduled_at).getTime()>Date.now())return "예약 발행";
    return "게시됨";
  }
  function included(p){
    if(filter==="trash")return Boolean(p.deleted_at);
    if(p.deleted_at)return false;
    if(filter==="all")return true;
    if(filter==="scheduled")return statusName(p)==="예약 발행";
    if(filter==="published")return statusName(p)==="게시됨";
    return p.status==="draft";
  }
  function renderPosts(){
    const list=$("adminPostList");list.replaceChildren();
    $("postsCount").textContent=posts.filter(p=>!p.deleted_at).length+" POSTS";
    const query=$("postSearch").value.trim().toLocaleLowerCase("ko-KR");
    const kind=$("postKindFilter").value,sort=$("postSort").value;
    const selected=posts.filter(p=>included(p)&&(!kind||p.kind===kind)&&(!query||[p.title,p.research_author,p.research_company,p.research_sector,cms.kindNames[p.kind]].some(v=>String(v||"").toLocaleLowerCase("ko-KR").includes(query))));
    if(sort==="title")selected.sort((a,b)=>String(a.title||"").localeCompare(String(b.title||""),"ko"));
    else if(sort==="oldest")selected.sort((a,b)=>String(a.updated_at||"").localeCompare(String(b.updated_at||"")));
    $("postFilterSummary").textContent=selected.length+"개 표시 · 최근 조회 "+posts.length+"개"+(posts.length>=300?" (최대 300개)":"");
    if(!selected.length){list.append(node("p","sidebar-empty","표시할 글이 없습니다."));return;}
    for(const post of selected){
      const b=node("button","admin-post-item"+(current?.id===post.id?" selected":""));
      b.type="button";
      b.append(node("small","",(cms.kindNames[post.kind]||post.kind)+" / "+statusName(post)),
        node("strong","",post.title),node("time","",cms.dateText(post.updated_at)));
      b.addEventListener("click",()=>{if(selectPost(post)&&!post.deleted_at)restoreScratch(post.id);});
      list.append(b);
    }
  }
  async function loadPosts(){
    const owner=user?.id,started=epoch;
    const {data,error}=await client.from("cms_posts").select("*")
      .order("updated_at",{ascending:false}).limit(300);
    if(error)throw error;
    if(user?.id!==owner||epoch!==started)return;
    posts=data||[];renderPosts();
  }
  function busyMode(state){
    $("importReview").inert=state;
    busy=state;["saveDraft","publishPost","trashPost","restorePost","deletePost","newPost","unpublishPost","previewButton","historyButton","recoverWork","discardRecovery","discardPendingFiles","duplicatePost","compareServer"].forEach(id=>$(id).disabled=state);updateFormatButtons();
  }
  async function upload(file,type="image",onAttempt=null,folder=null){
    if(!file)return null;
    if(folder!==null&&(folder!=="people"||type!=="image"))throw Error("사진 폴더는 people 이미지만 허용합니다.");
    const allowed={
      image:["image/jpeg","image/png","image/webp"],
      pdf:["application/pdf"],
      docx:["application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
    };
    if(!allowed[type]?.includes(file.type)||file.size===0||file.size>20*1024*1024)
      throw Error("업로드 파일은 JPG/PNG/WEBP/PDF/DOCX 중 해당 형식으로 20MB 이하여야 해요.");
    const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp",
      "application/pdf":"pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document":"docx"}[file.type];
    const owner=user?.id,started=epoch;if(!owner)throw Error("로그인이 필요합니다.");
    const path=(folder||owner)+"/"+crypto.randomUUID()+"."+ext;
    if(onAttempt)onAttempt(path);
    const {error}=await client.storage.from("sfc-media").upload(path,file,{upsert:false,contentType:file.type,cacheControl:folder==="people"?"60":"3600"});
    if(epoch!==started||user?.id!==owner)throw Error("세션이 변경되었습니다.");
    if(error)throw error;
    const {data}=client.storage.from("sfc-media").getPublicUrl(path);
    const url=cms.safeUrl(data.publicUrl);
    if(!url)throw Error("업로드 주소를 확인할 수 없습니다.");
    return url;
  }

  let reviewTicket=null;
  const orphanCandidates=[];
  function closePublication(focus=true){
    reviewTicket=null;
    const d=$("publicationReview");if(d.open)d.close();
    $("publicationChecks").replaceChildren();$("publicationSummary").textContent="";$("publicationTime").textContent="";$("publicationAssets").textContent="";$("confirmPublication").disabled=true;
    if(focus&&user)$(current?.deleted_at?"restorePost":"publishPost").focus();
  }
  const firstSaveHint="가져온 연구 초안이 아직 저장되지 않았어요. 먼저 상단 [임시저장]을 한 번 누른 뒤 아래 검수를 진행해 주세요.";
  const fileRecoveryHint="새로고침으로 첨부 파일이 해제됐어요. 파일을 다시 선택하거나 [첨부 선택 취소]를 눌러 주세요.";
  const scheduledFileHint="예약 발행에 공개 파일을 미리 연결할 수 없습니다. [첨부 선택 취소] 후 이미지·첨부 주소도 비우고 예약하거나 예약 시각을 비우고 즉시 게시해 주세요.";
  function publicationSnapshot(restore=false){
    if(restore&&(!current?.deleted_at||current.status!=="published"||dirty||hasPending()))throw Error("복구할 공개 글을 다시 확인하세요.");
    const draft=readPost(), image=$("postCoverFile").files[0],pdf=$("postPdfFile").files[0],names=fileNames();
    if(draft.title.length<3||!draft.body)throw Error("제목은 최소 3자, 본문은 1자 이상 입력해야 합니다.");
    if(draft.kind==="research"){
      if(!window.SFC_RESEARCH_RICH)throw Error("연구 본문 검증기를 불러오지 못했습니다. 다시 연결한 후 검수해 주세요.");
      const review=window.SFC_RESEARCH_RICH.parse(draft.body);
      if(review.issues.length)throw Error("연구 본문 형식 오류 "+review.issues.length+"건: "+review.issues[0]+" 미리보기에서 전체 오류를 확인하고 수정해 주세요.");
    }
    if(!validUrl($("postCoverUrl").value.trim())||!validUrl($("postAttachmentUrl").value.trim()))throw Error("이미지와 첨부파일 주소는 https:// URL만 허용돼요.");
    if(importManual)throw Error(firstSaveHint);
    if(blockedRecovery||conflictHold)throw Error(conflictHint);
    if((names.postCoverFile&&!image)||(names.postPdfFile&&!pdf))throw Error(fileRecoveryHint);
    if(image&&(!["image/jpeg","image/png","image/webp"].includes(image.type)||!image.size||image.size>20*1024*1024))throw Error("대표 이미지 형식과 20MiB 제한을 확인하세요. 20MiB 이하 JPG/PNG/WebP로 다시 저장해 선택하세요.");
    if(pdf&&(pdf.type!=="application/pdf"||!pdf.size||pdf.size>20*1024*1024))throw Error("PDF 형식과 20MiB 제한을 확인하세요. 20MiB 이하 PDF로 다시 저장해 선택하세요.");
    const assets=Boolean(image||pdf||draft.cover_url||draft.attachment_url);
    const input=$("postSchedule").value;
    if($("postSchedule").validity.badInput||(input&&toLocal(draft.scheduled_at)!==input))throw Error("유효한 현지 예약 시각을 입력하세요.");
    // A previously released article may retain its historical schedule.
    if(draft.scheduled_at&&Date.parse(draft.scheduled_at)<=Date.now()){
      if(!(current?.status==="published"&&current.scheduled_at&&toLocal(current.scheduled_at)===input&&Date.parse(current.scheduled_at)<=Date.now()))throw Error("예약 발행은 미래 시각이어야 합니다. 미래 시각을 선택하거나 즉시 게시하려면 예약 시각을 비워 주세요.");
    }
    const scheduled=Boolean(draft.scheduled_at&&Date.parse(draft.scheduled_at)>Date.now());
    if(scheduled&&assets)throw Error(scheduledFileHint);
    let seal=null;
    if(draft.kind==="research"){
      try{seal=approval();}catch(e){e.reviewRequired=true;throw e;}
    }
    return {seal,restore,owner:user?.id,epoch,workId,version:current?.updated_at||null,raw:JSON.stringify(editorFields.map(id=>$(id).value)),image,pdf,draft,assets,scheduled};
  }
  function matchesReview(t,s){
    return t&&s&&["seal","restore","owner","epoch","workId","version","raw","image","pdf","scheduled"].every(k=>t[k]===s[k]);
  }
  function openPublication(restore=false){
    if(busy||!user||!workId||Boolean(current?.deleted_at)!==restore||reviewTicket)return;
    let s;try{s=publicationSnapshot(restore);}catch(e){
      notify(e.message,true);
      if(e.reviewRequired){
        $("reviewState").textContent=e.message;
        reveal($("importReview"));
      }
      return;
    }
    clearTimeout(autosaveTimer);
    const d=$("publicationReview");reviewTicket=s;
    $("publicationSummary").textContent=(restore?"기존 공개 상태 복구 · ":"")+s.draft.title+" · "+(cms.kindNames[s.draft.kind]||s.draft.kind)+" · "+(s.draft.excerpt||"요약 미입력")+(s.draft.kind==="research"?" · 저자: "+(s.draft.research_author||"미입력"):"");
    const dt=s.scheduled?new Date(s.draft.scheduled_at):null;
    $("publicationTime").textContent=dt?"현지 "+$("postSchedule").value+" ("+Intl.DateTimeFormat().resolvedOptions().timeZone+") · KST "+new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",dateStyle:"medium",timeStyle:"short"}).format(dt)+" · UTC "+dt.toISOString():"즉시 공개 / 기존 발행 수정";
    $("confirmPublication").textContent=restore?"공개 상태 복구":s.scheduled?"예약 확정":"발행 확정";
    $("publicationAssets").textContent=s.assets?"공개 파일: "+[s.image?.name,s.pdf?.name,s.draft.cover_url,s.draft.attachment_url].filter(Boolean).join(" · ")+" / 게시 취소 후에도 직접 URL 접근 가능.":"공개 첨부 없음";
    const items=s.seal?["검수한 원고의 공개 범위·시각과 첨부를 확인하고 "+$("confirmPublication").textContent+"에 동의합니다."]:
      ["제목·요약·본문 및 공개 대상 확인",s.draft.kind==="activity"?"실제 활동·일정·참여자 공개 범위 확인":"안내 일정·대상·문의 정보 확인","콘텐츠 공개 허가 확인","PC·모바일 미리보기 확인"];
    if(!s.seal&&s.assets)items.push("첨부·이미지는 공개 허가된 최종본이며 공개 URL 잔존 가능성을 이해했습니다.");
    if(!s.seal&&s.scheduled)items.push("예약 시각 및 시간대 확인");
    for(const item of items){const label=node("label"),check=node("input");check.type="checkbox";label.append(check,document.createTextNode(item));$("publicationChecks").append(label);check.addEventListener("change",()=>{$("confirmPublication").disabled=![...$("publicationChecks").querySelectorAll("input")].every(c=>c.checked);});}
    d.showModal();$("cancelPublication").focus();
  }
  $("cancelPublication").addEventListener("click",()=>closePublication());
  $("publicationReview").addEventListener("cancel",e=>{e.preventDefault();closePublication();});
  $("confirmPublication").addEventListener("click",()=>{
    const t=reviewTicket;if(!t||$("confirmPublication").disabled||![...$("publicationChecks").querySelectorAll("input")].every(c=>c.checked))return;
    try{if(!matchesReview(t,publicationSnapshot(t.restore)))throw Error("내용 또는 예약 상태가 변경되었습니다. 다시 검수하세요.");}
    catch(e){closePublication();notify(e.message,true);return;}
    closePublication();if(t.restore)void changeDeleted(true,t);else void savePost("published",false,false,t);
  });

  async function validatePublicationBytes(file,type){
    if(!file)return;
    const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
    const starts=(...sig)=>sig.every((v,i)=>bytes[i]===v);
    const ascii=(i,n)=>String.fromCharCode(...bytes.slice(i,i+n));
    const valid=type==="pdf"?ascii(0,5)==="%PDF-":file.type==="image/jpeg"?starts(255,216,255):file.type==="image/png"?starts(137,80,78,71,13,10,26,10):file.type==="image/webp"&&ascii(0,4)==="RIFF"&&ascii(8,4)==="WEBP";
    if(!valid)throw Error("파일 헤더와 형식이 일치하지 않습니다. 확장자만 바꾼 파일이 아닌지 확인하고 정상 JPG/PNG/WebP/PDF를 올려 주세요.");
  }
  async function savePost(status,automatic=false,unpublish=false,ticket=null){
    if(reviewTicket)return;
    if(status==="published"){try{if(!matchesReview(ticket,publicationSnapshot()))throw Error("발행 검수를 다시 완료해 주세요.");}catch(e){notify(e.message,true);return;}}
    if(busy||!user||!workId||current?.deleted_at)return;
    if(status==="draft"&&current?.status==="published"&&!unpublish){if(stash())detail("공개본은 유지됩니다. 수정 내용은 이 기기에만 보관됩니다.");return;}
    if(blockedRecovery){if(!automatic)notify(conflictHint,true);return;}
    if(automatic&&(!dirty||current?.status==="published"))return;
    if(automatic&&(importManual||conflictHold))return;
    if(!automatic&&status==="draft"&&!unpublish&&!dirty&&current&&!hasPending()){detail("마지막 서버 저장: "+savedTime());return;}
    clearTimeout(autosaveTimer);
    let draft;
    try{draft=readPost();}catch(e){if(!automatic)notify(e.message,true);return;}
    if(draft.title.length<3||draft.body.length===0){
      if(stash())detail("이 기기에만 저장됨 · 제목 3자 이상과 본문이 필요합니다.");
      if(!automatic)notify("제목은 최소 3자, 본문은 1자 이상 입력해야 합니다.",true);return;
    }
    if(!validUrl($("postCoverUrl").value.trim())||!validUrl($("postAttachmentUrl").value.trim())){
      if(!automatic)notify("이미지와 첨부파일 주소는 https:// URL만 허용돼요.",true);
      return;
    }
    const fingerprint=JSON.stringify(editorFields.map(id=>$(id).value));
    const imageFile=$("postCoverFile").files[0],pdfFile=$("postPdfFile").files[0],owner=user.id,started=epoch,id=workId;
    const names=fileNames();
    if(status==="published"){
      if(importManual){notify(firstSaveHint,true);return;}
      if((names.postCoverFile&&!imageFile)||(names.postPdfFile&&!pdfFile)){notify(fileRecoveryHint,true);return;}
      if(draft.scheduled_at&&Date.parse(draft.scheduled_at)>Date.now()&&(imageFile||pdfFile||draft.cover_url||draft.attachment_url)){notify(scheduledFileHint,true);return;}
      // Verified review ticket is required above; no separate native confirmation.
    }
    const active=()=>user?.id===owner&&epoch===started&&workId===id;
    let saved=false,stage="게시물 저장", uploaded=[],attempted=[];
    busyMode(true);stash();if(status==="published")$("postForm").inert=true;$("editorSavedAt").textContent="저장 중";detail("서버 저장 요청 중");
    try{
      if(status==="published"){
        stage="파일 형식 검사";await validatePublicationBytes(imageFile,"image");if(!active())return;await validatePublicationBytes(pdfFile,"pdf");if(!active())return;
        if(!matchesReview(ticket,publicationSnapshot()))throw Error("발행 내용 또는 시각이 변경되었습니다. 다시 검수하세요.");
        stage="대표 이미지 업로드";const img=await upload(imageFile,"image",path=>attempted.push(path));if(img)uploaded.push(img);if(!active())return;
        stage="PDF 업로드";const pdf=await upload(pdfFile,"pdf",path=>attempted.push(path));if(pdf)uploaded.push(pdf);if(!active())return;
        if(!matchesReview(ticket,publicationSnapshot()))throw Error("발행 검수가 변경되었습니다.");
        stage="게시물 저장";
        if(img)draft.cover_url=img;
        if(pdf)draft.attachment_url=pdf;
      }
      const payload={...draft,status};
      // Keep the planned date in the form; draft rows intentionally have no server schedule.
      let response;
      if(current){
        response=await client.from("cms_posts").update(payload).eq("id",current.id)
          .eq("updated_at",current.updated_at).select("*").maybeSingle();
        if(!response.error&&!response.data){const conflict=Error(conflictHint);conflict.isConflict=true;throw conflict;}
      }else{
        response=await client.from("cms_posts").insert({...payload,id,author_id:owner}).select("*").single();
      }
      if(response.error)throw response.error;
      if(!active())return;
      if(!response.data)throw Error("서버 저장 결과를 확인할 수 없습니다.");
      current=response.data;saved=true;importManual=false;conflictHold=false;
      if(JSON.stringify(editorFields.map(id=>$(id).value))===fingerprint
        &&$("postCoverFile").files[0]===imageFile&&$("postPdfFile").files[0]===pdfFile){
        dirty=false;forget();
        // Do not reset inputs: a draft trigger clears scheduled_at, not the editor intention.
        $("postCoverUrl").value=draft.cover_url||"";$("postAttachmentUrl").value=draft.attachment_url||"";
        if(status==="published"){$("postCoverFile").value="";$("postPdfFile").value="";pendingFiles={};}
      }
      syncReview();
      $("editorMode").textContent="EDIT / "+statusName(current);
      stash();pendingNotice();
      $("editorSavedAt").textContent=dirty?"저장되지 않은 변경사항":automatic?"자동 임시저장 완료":"서버에 저장됨";
      detail("마지막 서버 저장: "+savedTime()+(hasPending()?" · 파일은 아직 저장되지 않음":""));
      $("saveDraft").hidden=status==="published";
      $("unpublishPost").hidden=status!=="published";
      $("trashPost").hidden=false;$("historyButton").hidden=false;$("duplicatePost").hidden=false;$("compareServer").hidden=false;
      $("publishPost").textContent=status==="published"?"변경사항 게시 ↗":"게시하기 ↗";
      try{await loadPosts();}catch(e){if(active())notify("글은 저장됐지만 목록 갱신 실패: "+e.message,true);}
      if(active()&&!automatic)notify(status==="published"?(current.scheduled_at&&new Date(current.scheduled_at)>new Date()?"예약 발행이 저장되었습니다.":"공개 게시되었습니다."):"임시저장이 완료되었습니다.");
    }catch(e){if(active()){if(status==="published"){for(const path of attempted)orphanCandidates.push({workId:id,path,stage,certainty:"unknown-reference"});if(orphanCandidates.length>100)orphanCandidates.splice(0,orphanCandidates.length-100);}clearTimeout(autosaveTimer);if(e.isConflict)conflictHold=true;$("editorSavedAt").textContent="저장 실패";detail((e.isConflict?"저장 충돌":navigator.onLine?"서버 저장 실패":"오프라인")+" · 입력 유지 · 마지막 서버 저장: "+savedTime()+(status==="published"&&attempted.length?" · 파일 공개 또는 고아 후보 "+attempted.length+"개, 재시도 전 서버 확인":""));stash();notify((status==="published"?stage:automatic?"자동저장":"저장")+" 실패: "+(e.message||e)+(attempted.length?" · 업로드 확인 "+uploaded.length+"개 / 시도 "+attempted.length+"개. URL 잔존 가능. 재시도 전 서버 상태 확인.":""),true);}}
    finally{
      if(active()){$("postForm").inert=false;busyMode(false);}
      if(active()&&saved&&dirty&&current?.status==="draft"){
        clearTimeout(autosaveTimer);autosaveTimer=setTimeout(()=>savePost("draft",true),3500);
      }
    }
  }
  async function changeDeleted(restore=false,ticket=null){
    if(!current||busy)return;
    if(!restore&&!confirm("글을 휴지통으로 이동할까요? 공개 화면에서는 즉시 사라지지만 기존 공개 파일 URL은 남을 수 있어요."))return;
    if(restore&&current.status==="published"){try{if(!matchesReview(ticket,publicationSnapshot(true)))throw Error("공개 상태 복구에는 발행 검수가 필요합니다.");}catch(e){notify(e.message,true);return;}}
    if(dirty||hasPending()){notify("미저장 변경사항을 먼저 저장하거나 다른 글로 이동해 주세요.",true);return;}
    const started=epoch,owner=user?.id,id=current.id;
    const active=()=>epoch===started&&user?.id===owner&&current?.id===id;
    busyMode(true);$("postForm").inert=true;
    try{
      const {data,error}=await client.from("cms_posts")
        .update({deleted_at:restore?null:new Date().toISOString()})
        .eq("id",current.id).eq("updated_at",current.updated_at)
        .select("*").maybeSingle();
      if(error)throw error;
      if(!data)throw Error("글이 다른 곳에서 수정됐습니다. 새로고침 후 목록에서 글을 다시 열고 최신 상태를 확인해 주세요.");
      if(!active())return;
      if(!restore)forget(id,owner);
      await loadPosts();if(!active())return;selectPost(data,false);
      notify(restore?"게시글을 복구했습니다.":"게시글을 휴지통으로 이동했습니다.");
    }catch(e){if(active())notify((restore?"복구":"삭제")+" 실패: "+e.message,true);}
    finally{if(epoch===started){$("postForm").inert=false;busyMode(false);}}
  }
  async function purgePost(){
    if(!current?.deleted_at||busy)return;
    if(!confirm("완전히 삭제할까요? 게시글 본문은 되돌릴 수 없어요."))return;
    const started=epoch,owner=user?.id,id=current.id;
    const active=()=>epoch===started&&user?.id===owner&&current?.id===id;
    busyMode(true);$("postForm").inert=true;
    try{
      const {data,error}=await client.from("cms_posts").delete().eq("id",current.id)
        .eq("updated_at",current.updated_at).select("id").maybeSingle();
      if(error)throw error;
      if(!data)throw Error("글이 다른 곳에서 수정됐습니다. 새로고침 후 목록에서 글을 다시 열고 최신 상태를 확인해 주세요.");
      if(!active())return;
      forget();await loadPosts();if(!active())return;selectPost(null,false);
      notify("게시글이 영구 삭제되었습니다. 첨부 파일과 수정 이력은 별도 정리가 필요할 수 있어요.");
    }catch(e){if(active())notify("삭제 실패: "+e.message,true);}
    finally{if(epoch===started){$("postForm").inert=false;busyMode(false);}}
  }
  async function loadHistory(){
    if(!current||busy)return;
    const id=current.id,started=epoch,work=workId;
    const {data,error}=await client.from("cms_post_revisions")
      .select("id,post_id,snapshot,recorded_at").eq("post_id",id)
      .order("id",{ascending:false}).limit(40);
    if(epoch!==started||current?.id!==id||workId!==work)return;
    if(error){notify("이력 조회 실패: "+error.message,true);return;}
    $("historyPanel").hidden=false;
    const holder=$("historyList");holder.replaceChildren();
    for(const revision of data||[]){
      const item=node("button","studio-history-item");
      item.type="button";
      const stamp=cms.dateText(revision.recorded_at);
      item.append(node("strong","","Revision #"+revision.id),node("small","",stamp+" · "+(revision.snapshot?.title||"제목 없음")));
      item.addEventListener("click",()=>{
        if(busy||epoch!==started||current?.id!==id||workId!==work)return;
        if(current.deleted_at){notify("휴지통의 글은 먼저 복구해 주세요.",true);return;}
        if(!confirm("이 버전을 편집기에 불러올까요? 저장하기 전에는 실제 글이 변경되지 않습니다."))return;
        if((dirty||hasPending())&&!confirm("현재 편집 내용이 이 버전으로 대체됩니다. 계속할까요?"))return;
        pendingFiles={};applyForm(revision.snapshot);pendingNotice();markChanged(false);$("historyPanel").hidden=true;
        notify("과거 버전을 편집기에 불러왔어요. 내용을 확인한 후 저장하세요.");
      });
      const compare=node("button","secondary","비교");compare.type="button";compare.addEventListener("click",()=>{if(!busy&&epoch===started&&current?.id===id&&workId===work)try{compareSnapshot(revision.snapshot,"Revision #"+revision.id);}catch(e){notify(e.message,true);}});
      const row=node("div","studio-history-row");row.append(item,compare);holder.append(row);
    }
    if(!holder.childElementCount)holder.append(node("p","sidebar-empty","수정 이력이 없습니다."));
  }
  function preview(){
    if(!user||busy)return;
    let v;try{v=readPost();}catch(e){notify(e.message,true);return;}
    cms.renderArticle({...v,published_at:current?.published_at||null},{
      title:$("previewTitle"),meta:$("previewResearchMeta"),body:$("previewBody"),overview:$("previewOverview"),overviewText:$("previewExcerpt"),toc:$("previewToc"),idPrefix:"studio-preview",scroll:el=>el.scrollIntoView({block:"start",behavior:"instant"})
    });
    previewedBody=v.body;previewLinks();
    clearPreviewFile();const file=$("postPdfFile").files[0];
    if(file&&file.type==="application/pdf"&&file.size>0&&file.size<=20*1024*1024){previewUrl=URL.createObjectURL(file);$("previewLocalPdf").href=previewUrl;$("previewLocalPdf").hidden=false;}
    const assets=[];
    if(v.cover_url||$("postCoverFile").files[0])assets.push("대표 이미지 지정됨");
    if(v.attachment_url||file)assets.push("PDF 지정됨");
    $("previewAssetNote").textContent=assets.length?assets.join(" · ")+" · 미리보기에서는 외부 파일을 자동으로 불러오지 않습니다.":"첨부파일 없음";
    $("postForm").hidden=true;$("previewPanel").hidden=false;
  }
  function previewLinks(){
    const holder=$("previewComponents"),found=$("postKind").value==="research"&&componentEditor?componentEditor.links($("previewBody")):{links:[],blocked:false};
    const starts=[...new Set(found.links.map(link=>link.start))];
    holder.replaceChildren();holder.hidden=!found.links.length&&!found.blocked;$("previewBody").classList.toggle("has-editable-components",found.links.length>0);
    if(found.blocked)holder.append(node("span","","본문에 검증 오류가 있어 미리보기에서 표·그래프를 바로 열 수 없습니다. 편집으로 돌아가 본문에서 직접 고쳐 주세요."));
    else if(starts.length)holder.append(node("span","","표·그래프를 누르거나 아래 단추로 바로 고칠 수 있습니다."));
    starts.forEach((start,index)=>{
      const b=node("button","",found.links.find(link=>link.start===start).label+" 편집");b.type="button";
      b.addEventListener("click",()=>editFromPreview(start,index));holder.append(b);
    });
  }
  function previewCurrent(){
    if(previewedBody===$("postBody").value.trim())return true;
    preview();notify("본문이 바뀌어 미리보기를 다시 그렸습니다. 고칠 요소를 다시 선택하세요.");return false;
  }
  function editFromPreview(start,index){
    if(!user||busy||!previewCurrent())return;
    if(!componentEditor.edit(start,()=>($("previewComponents").querySelectorAll("button")[index]||$("closePreview")).focus()))notify("지금은 이 요소를 열 수 없습니다. 저장이 끝난 뒤 다시 시도하세요.",true);
  }
  function compareSnapshot(remote,label){
    const local=readPost(),rows=$("comparisonRows");rows.replaceChildren();
    $("comparisonTitle").textContent=label;
    const fields=[["kind","글 유형"],["title","제목"],["excerpt","요약"],["body","본문"],["research_sector","산업"],["research_company","기업"],["research_author","저자"],["research_method","방법"],["research_limitations","한계"],["cover_url","대표 이미지 주소"],["attachment_url","첨부 주소"],["scheduled_at","예약 시각"]];
    for(const [key,name] of fields){
      const a=String(local[key]||""),b=String(remote?.[key]||"");if(a===b)continue;
      const group=node("div","comparison-field");group.append(node("h4","",name));
      const pair=node("div","comparison-pair");
      for(const [caption,value] of [["현재 내 입력",a],[label,b]]){
        const wrap=node("label","",caption),field=node("textarea","","");field.readOnly=true;field.rows=key==="body"?8:3;field.value=value;wrap.append(field);pair.append(wrap);
      }
      group.append(pair);rows.append(group);
    }
    if(!rows.children.length)rows.append(node("p","editor-hint","비교 대상과 현재 입력이 같습니다."));
    $("comparisonPanel").hidden=false;
  }
  async function compareServer(){
    if(!user||busy||!current||current.deleted_at)return;
    const started=epoch,id=current.id,work=workId;
    const active=()=>epoch===started&&current?.id===id&&workId===work&&Boolean(user);
    try{
      const {data,error}=await client.from("cms_posts").select("*").eq("id",id).maybeSingle();
      if(!active())return;if(error)throw error;if(!data)throw Error("서버 글을 찾을 수 없습니다.");
      compareSnapshot(data,"서버 최신본");
    }catch(e){if(active())notify("비교 실패: "+e.message,true);}
  }
  function duplicatePost(){
    if(!user||busy||!current||current.deleted_at)return;
    let draft;try{draft=readPost();}catch(e){notify(e.message,true);return;}
    if(!confirm("현재 입력을 새 임시글로 복제할까요? 파일, 예약 및 공개 상태는 승계하지 않습니다."))return;
    const previous=reviews.get(workId)?.record;
    if(!selectPost(null))return;
    if(previous){const copy=freshReview(previous.ri);copy.stale=true;reviews.set(workId,copy);}
    applyForm({...draft,title:("복제 · "+draft.title).slice(0,180),cover_url:null,attachment_url:null,scheduled_at:null});
    markChanged(false);stash();$("postTitle").focus();notify("새 임시글로 복제했습니다. 파일 및 예약은 별도로 설정하세요.");
  }
  function clearSession(preserve=true){
    closePublication(false);orphanCandidates.length=0;
    if(preserve&&user&&(dirty||hasPending()))stash();
    role=null;$("developerTab").hidden=true;$("studioRole").hidden=true;$("studioRole").textContent="";$("developerIdentity").hidden=true;$("developerEmail").textContent="";$("devConnection").textContent="확인 전";$("devAuth").textContent="권한 확인 전";$("devChecked").textContent="진단 기록 없음";$("devCounts").querySelectorAll("dd").forEach(e=>e.textContent="—");window.dispatchEvent(new Event("sfc:admin-cleared"));
    epoch++;clearTimeout(autosaveTimer);clearTimeout(stashTimer);clearTimeout(toastTimer);clearTimeout(splitPreviewTimer);splitPreviewTimer=null;
    $("splitPreviewPane").hidden=true;$("splitPreviewBody").replaceChildren();$("splitPreviewToc").replaceChildren();$("splitPreviewTitle").textContent="";$("splitPreviewMeta").textContent="";
    $("splitPreviewToggle").setAttribute("aria-pressed","false");$("splitPreviewToggle").textContent="실시간 미리보기";$("bodyWorkspace").classList.remove("split-active");
    $("studioMessage").hidden=true;$("studioMessage").textContent="";clearPreviewFile();
    reviews.clear();
    $("trashedNotice").hidden=true;$("trashedTitle").textContent="";$("trashedTime").textContent="";
    $("loginPassword").value="";$("rememberSession").checked=false;
    user=null;posts=[];current=null;workId=null;dirty=false;pendingFiles={};blockedRecovery=false;importManual=false;conflictHold=false;closeImport();clearImportReview();
    filter="all";$("postSearch").value="";$("postKindFilter").value="";$("postSort").value="updated";$("postFilterSummary").textContent="";$("postsCount").textContent="0 POSTS";document.querySelectorAll(".sidebar-tabs button").forEach(b=>b.classList.toggle("selected",b.dataset.status==="all"));
    $("postForm").inert=false;busyMode(false);applyForm(null);pendingNotice();renderRecovery();$("adminPostList").replaceChildren();$("historyList").replaceChildren();$("previewBody").replaceChildren();$("previewBody").classList.remove("has-editable-components");$("previewComponents").replaceChildren();$("previewComponents").hidden=true;previewedBody=null;$("previewTitle").textContent="";$("previewExcerpt").textContent="";$("previewResearchMeta").textContent="";$("previewToc").replaceChildren();$("previewToc").hidden=true;$("previewOverview").hidden=true;$("previewAssetNote").textContent="";$("studioAccount").textContent="";detail("");visible("studioLogin");
  }
  async function checkUser(){
    if(recovering)return;
    if(checking){authRecheck=true;return checking;}
    let started=epoch;
    checking=(async()=>{
      const {data,error}=await client.auth.getUser();
      if(epoch!==started)return;
      if(error||!data.user){clearSession();return;}
      const verified=data.user;
      const result=await client.from("cms_admins").select("user_id,email").eq("user_id",verified.id).maybeSingle();
      if(epoch!==started)return;
      if(result.error)throw result.error;
      let nextRole=result.data?"admin":null;
      if(!nextRole){
        const owner=await client.from("cms_developers").select("user_id").eq("user_id",verified.id).maybeSingle();
        if(epoch!==started)return;
        if(owner.error&&!["42P01","PGRST205"].includes(owner.error.code))throw owner.error;
        if(!owner.error&&owner.data?.user_id===verified.id)nextRole="developer";
      }
      if(!nextRole){
        clearSession();await signOut();visible("studioLogin");
        notify("승인된 운영 계정이 아닙니다.",true);return;
      }
      const changedUser=user?.id!==verified.id||role!==nextRole;
      if(changedUser){clearSession();started=epoch;}
      user=verified;role=nextRole;const confirmedEpoch=epoch;
      $("studioRole").textContent=role==="developer"?"DEVELOPER":"ADMIN";$("studioRole").hidden=false;
      $("studioAccount").textContent=verified.email||"운영 계정";
      $("developerTab").hidden=role!=="developer";$("developerIdentity").hidden=role!=="developer";$("developerEmail").textContent=role==="developer"?(verified.email||"Developer"):"";
      if(changedUser){migrateLegacy();await loadPosts();if(epoch!==confirmedEpoch||user?.id!==verified.id)return;selectPost(null,false);showPane("posts");}
      visible("studioPanel");
      window.dispatchEvent(new Event("sfc:admin-ready"));
    })().catch(e=>{if(epoch===started){clearSession();notify("권한 확인 실패: "+(e.message||e),true);}})
      .finally(()=>{checking=null;if(authRecheck&&!recovering){authRecheck=false;setTimeout(()=>checkUser(),0);}});
    return checking;
  }
  const emailKey="sfc-admin-remember-email";
  try{
    const saved=localStorage.getItem(emailKey);
    if(saved){$("loginEmail").value=saved;$("rememberEmail").checked=true;}
  }catch{}
  $("rememberEmail").onchange=()=>{
    if(!$("rememberEmail").checked)try{localStorage.removeItem(emailKey);}catch{}
  };
  async function signOut(){
    const result=await client.auth.signOut();
    if(!result.error)cms.clearAuthStorage();
    return result;
  }
  async function start(){
    if(!cms?.configured()){visible("studioSetup");return;}
    try{
      client=await cms.getClient();
      client.auth.onAuthStateChange((event,session)=>{
        if(event==="PASSWORD_RECOVERY"){clearSession();recovering=true;visible("studioReset");return;}
        if(event==="SIGNED_OUT"){authRecheck=false;clearSession();return;}
        if((event==="SIGNED_IN"||event==="TOKEN_REFRESHED")&&!recovering){
          if(user&&session?.user?.id&&user.id!==session.user.id)clearSession();
          setTimeout(()=>checkUser(),0);
        }
      });
      await checkUser();
    }catch(e){visible("studioLogin");notify("연결 실패: "+e.message,true);}
  }
  $("loginForm").addEventListener("submit",async event=>{
    event.preventDefault();const button=$("loginForm").querySelector('button[type="submit"]');
    if(!client)return notify("인증 서버 연결을 확인해 주세요.",true);
    button.disabled=true;
    try{
      const email=$("loginEmail").value.trim();
      cms.selectSessionStorage($("rememberSession").checked);
      const {error}=await client.auth.signInWithPassword({email,password:$("loginPassword").value});
      if(error)throw error;
      try{
        if($("rememberEmail").checked)localStorage.setItem(emailKey,email);
        else localStorage.removeItem(emailKey);
      }catch{notify("이 기기에 이메일을 기억할 수 없습니다.",true);}
      $("loginPassword").value="";
      await checkUser();
    }catch(e){cms.selectSessionStorage(false);notify("로그인 실패: 이메일, 비밀번호, 계정 승인을 확인해 주세요.",true);}
    finally{button.disabled=false;}
  });
  $("forgotPassword").addEventListener("click",async()=>{
    if(!client)return;
    const email=$("loginEmail").value.trim();
    if(!email)return notify("이메일을 입력해 주세요.",true);
    const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
    notify(error?"메일 요청 실패: "+error.message:"해당 계정이 있다면 재설정 메일을 전송합니다.",Boolean(error));
  });
  $("resetForm").addEventListener("submit",async event=>{
    event.preventDefault();if(!client)return;
    if($("resetPassword").value.length<12)return notify("비밀번호는 12자 이상이어야 해요.",true);
    const {error}=await client.auth.updateUser({password:$("resetPassword").value});
    if(error)return notify("변경 실패: "+error.message,true);
    $("resetPassword").value="";recovering=false;await signOut();
    visible("studioLogin");notify("비밀번호를 변경했습니다. 다시 로그인해 주세요.");
  });
  $("studioLogout").addEventListener("click",async()=>{
    if(busy)return;
    const owner=user?.id;if(!owner)return;
    const structured=window.SFC_STUDIO_FORMS;
    if(structured?.hasPendingWrite()&&!confirm("다른 Studio 설정의 저장 요청이 진행 중입니다. 이미 서버에 전달된 요청은 완료될 수 있습니다. 그래도 로그아웃할까요?"))return;
    if((dirty||hasPending()||snapshots(owner).length||structured?.hasUnsaved()||hasUnexportedReview())&&!confirm("로그아웃하면 이 계정의 이 기기 복구본과 미저장 편집 내용(홈페이지·모집·인물·교육과정 포함), 내보내지 않은 비공개 검수 기록이 삭제됩니다. 서버 저장본은 유지됩니다. 계속할까요?"))return;
    clearTimeout(autosaveTimer);clearTimeout(stashTimer);
    const started=epoch;const {error}=await signOut();
    if(error){if(epoch===started)notify("로그아웃 실패: "+error.message,true);return;}
    for(const v of snapshots(owner))forget(v.workId,owner);
    if(!user||user.id===owner){
      clearSession(false);
      if(!$("rememberEmail").checked)$("loginEmail").value="";
      notify("로그아웃했습니다.");
    }
  });
  document.querySelectorAll('a[href^="index.html"]').forEach(link=>link.addEventListener("click",async event=>{
    if(event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
    if(!user||cms.isSessionPersistent?.())return;
    event.preventDefault();
    if(busy)return;
    const owner=user.id,structured=window.SFC_STUDIO_FORMS;
    const hasUnsaved=dirty||hasPending()||componentEditor?.pending()||snapshots(owner).length||structured?.hasUnsaved()||structured?.hasPendingWrite()||hasUnexportedReview();
    if(hasUnsaved&&!confirm("홈페이지로 이동하면 자동 로그아웃되며 저장하지 않은 변경사항, 이 기기 복구본과 내보내지 않은 비공개 검수 기록이 삭제됩니다. 이동할까요?"))return;
    clearTimeout(autosaveTimer);clearTimeout(stashTimer);
    try{await signOut();}catch{}
    cms.clearTemporarySession?.();
    for(const v of snapshots(owner))forget(v.workId,owner);
    clearSession(false);
    location.href=link.href;
  }));
  document.querySelectorAll("[data-pane]").forEach(button=>button.addEventListener("click",()=>{
    if(busy||!user||(button.dataset.pane==="developer"&&role!=="developer"))return;
    if((dirty||hasPending())&&button.dataset.pane!=="posts"){
      if(!confirm("저장되지 않은 글이 있어요. 다른 메뉴로 이동할까요?"))return;
      if(!stash()&&!confirm("복구본을 저장하지 못했습니다. 그래도 이동할까요?"))return;
    }
    if(button.dataset.pane!=="posts")closeImport();showPane(button.dataset.pane);
  }));
  document.querySelectorAll(".sidebar-tabs button").forEach(b=>b.addEventListener("click",()=>{
    filter=b.dataset.status;
    document.querySelectorAll(".sidebar-tabs button").forEach(x=>x.classList.toggle("selected",x===b));
    renderPosts();
  }));
  $("postKind").addEventListener("change",()=>$("researchFields").hidden=$("postKind").value!=="research");
  $("postSchedule").addEventListener("change",()=>$("publishPost").textContent=$("postSchedule").value?"예약·게시하기 ↗":"게시하기 ↗");
  editorFields.forEach(id=>$(id).addEventListener("input",markChanged));
  ["postCoverFile","postPdfFile"].forEach(id=>$(id).addEventListener("change",()=>{delete pendingFiles[id];pendingNotice();markChanged();}));
  $("discardPendingFiles").addEventListener("click",()=>{if(busy)return;pendingFiles={};$("postCoverFile").value="";$("postPdfFile").value="";pendingNotice();markChanged();});
  $("recoverWork").addEventListener("click",openRecovery);
  $("discardRecovery").addEventListener("click",discardRecovery);
  window.addEventListener("keydown",event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="s"&&user&&!document.querySelector('[data-pane-view="posts"]').hidden){event.preventDefault();if(!busy&&!guide.open)void savePost("draft");}});
  $("newPost").addEventListener("click",newPost);
  $("newFromTrash").onclick=()=>{if(selectPost(null))reveal($("postTitle"));};
  for(const [id,status] of [["showDrafts","draft"],["showTrash","trash"]]){
    $(id).onclick=()=>{
      $("postSearch").value="";$("postKindFilter").value="";
      document.querySelector('[data-status="'+status+'"]').click();
      reveal($("adminPostList"));
    };
  }
  $("postSearch").addEventListener("input",renderPosts);
  ["postKindFilter","postSort"].forEach(id=>$(id).addEventListener("change",renderPosts));
  const importer=window.SFC_RESEARCH_IMPORTER;
  function resetImportResult(){importCandidate=null;importRevision++;$("applyImport").disabled=true;$("exportImport").disabled=true;$("importFields").replaceChildren();$("importResult").replaceChildren();}
  function closeImport(){resetImportResult();$("importType").value="general";$("importPrompt").value="";$("importText").value="";$("importFile").value="";$("importPanel").hidden=true;}
  function clearImportReview(){
    for(const el of [...rightsFields,$("sourceSha"),$("edition")]){
      if(el.type==="checkbox")el.checked=false;else el.value="";
    }
    $("reviewState").textContent="";$("sealFeedback").textContent="";
    $("publishAfterReview").hidden=true;
    $("importReview").querySelector(".review-advanced").open=false;
    $("importReviewContent").replaceChildren();
    $("importReview").hidden=true;
  }
  // Review state lives outside readPost(), scratch recovery and revision snapshots.
  const reviews=new Map();
  const groups={block:"차단",check:"확인 필요",info:"참고"};
  const rightsFields=[...$("rightsReview").querySelectorAll("input,select")];
  function emptyRights(){
    const defaults={scope:"full",approver:user?.email||"",date:toLocal(new Date()).slice(0,10)};
    return Object.fromEntries(rightsFields.map(el=>[el.id,el.type==="checkbox"?false:defaults[el.id]||""]));
  }
  // Remember only that this work has an imported queue. Never cache private contents.
  function needsBundle(){
    try{return localStorage.getItem(testPrefix+"sfc-review-required:"+workId)==="1";}
    catch{return false;}
  }
  function rememberQueue(){
    try{localStorage.setItem(testPrefix+"sfc-review-required:"+workId,"1");}
    catch{notify("이 기기에서 검수 파일 필요 여부를 기억할 수 없습니다. 검수 파일을 별도 보관하세요.",true);}
  }
  function clearQueueRequirement(){
    try{localStorage.removeItem(testPrefix+"sfc-review-required:"+workId);}
    catch{}
  }
  function freshReview(ri=null){
    return {record:{ri,items:importer.reviewItems(ri),rights:emptyRights(),edition:ri?.source.filename||"",sourceSha:""},revision:0,exported:false};
  }
  function hasUnexportedReview(){
    for(const state of reviews.values()){
      if((state.record.ri||state.seal||state.touched||state.record.edition||state.record.sourceSha||state.record.rights.note||Object.values(state.record.rights).some(v=>v===true))&&!state.exported)return true;
    }
    return false;
  }
  function capture(){
    return {raw:JSON.stringify(readPost()),image:$("postCoverFile").files[0],pdf:$("postPdfFile").files[0]};
  }
  function sameDraft(a,b){
    return a&&a.raw===b.raw&&a.image===b.image&&a.pdf===b.pdf;
  }
  function reviewStatus(state){
    const message=state.seal?(state.exported?"현재 원고 검수 확정됨 · 검수 파일 불러오기 또는 다운로드 요청 완료 (실제 보관 여부 확인)":"현재 원고 검수 확정됨 · 나중에 이 글을 수정하려면 [고급]에서 검수 파일을 내려받아 보관하세요."):state.stale?"이전 검수 만료 · 원고가 변경됐어요. 기존 체크는 유지하되 PDF·저자 등 변경된 권리 항목은 다시 확인하세요. 변경 내용을 확인하고 [검수 확정]을 다시 눌러 주세요.":"검수 미확정";
    $("reviewState").textContent=message;
    $("sealFeedback").textContent=message;
    $("publishAfterReview").hidden=!state.seal||Boolean(current?.deleted_at);
  }
  function invalidate(state){
    state.seal=null;
    state.exported=false;
    state.touched=true;
    state.revision++;
    if(reviewTicket)closePublication();
    reviewStatus(state);
  }
  function affectedRights(previous,next){
    // A stale imported bundle contains only a fingerprint, not the previous draft.
    if(!previous||!next)return ["names","pdf","thirdParty","original"];
    const before=JSON.parse(previous.raw),after=JSON.parse(next.raw),fields=[];
    if(before.research_author!==after.research_author)fields.push("names");
    if(previous.pdf!==next.pdf||before.attachment_url!==after.attachment_url)fields.push("pdf","thirdParty","original");
    return fields;
  }
  function expire(state,fields=[]){
    for(const field of fields)state.record.rights[field]=false;
    state.stale=true;
    invalidate(state);
    state.touched=false;
  }
  function syncReview(force=false){
    const research=$("postKind").value==="research";
    $("importReview").hidden=!research||Boolean(current?.deleted_at&&current.status!=="published");
    let state=reviews.get(workId);
    if(!state&&!research)return;
    if(!state){state=freshReview();reviews.set(workId,state);}
    const next=capture();
    if(sameDraft(state.bound,next)){if(force)renderReview(state);return;}
    const fields=state.bound?affectedRights(state.bound,next):[];
    if(state.bound&&state.stale&&!state.touched&&!force&&!fields.length){
      state.bound=next;state.revision++;return;
    }
    if(state.bound)expire(state,fields);
    state.bound=next;
    renderReview(state);
  }
  function renderReview(state){
    const {ri,items,rights,edition,sourceSha}=state.record;
    $("edition").value=edition;$("sourceSha").value=sourceSha;
    for(const el of rightsFields){
      if(el.type==="checkbox")el.checked=rights[el.id];else el.value=rights[el.id];
    }
    const host=$("importReviewContent");
    host.replaceChildren();
    if(ri){
      rememberQueue();
      reviewLines(host,importer.parse(JSON.stringify(ri)),items);
    }
    else if(needsBundle()){
      host.append(node("p","editor-hint","기존 검수 파일을 불러와야 발행할 수 있습니다."));
      const reset=node("button","secondary","검수 파일 분실 · 수동 재검수로 전환");
      reset.id="resetMissingBundle";reset.type="button";
      reset.onclick=()=>{
        if(!user||busy||!confirm("기존 비공개 검수 파일이 없나요? 확인을 누르면 이 기기의 검수 파일 요구를 해제하고, 3단계 공개 권리를 다시 확인해 검수 확정할 수 있습니다."))return;
        clearQueueRequirement();
        state.record.rights=emptyRights();
        invalidate(state);
        renderReview(state);
      };
      host.append(reset);
    }
    else host.append(node("p","editor-hint","수동 원고 · 기존 검수 파일이 있는 경우 먼저 불러오세요."));
    reviewStatus(state);
  }
  function reviewReason(state){
    if(!state.record.ri&&needsBundle())return "기존 검수 기록이 없습니다. 1단계 [고급]에서 이 글의 검수 파일을 불러와 주세요.";
    return importer.reviewBlock(state.record);
  }
  function approval(){
    const state=reviews.get(workId);
    if(!state||!sameDraft(state.bound,capture()))throw Error("원고가 변경되었습니다. 검수 파일과 원고를 다시 확인하세요.");
    const reason=reviewReason(state);
    if(reason)throw Error(reason);
    if(!state.seal)throw Error("현재 원고 검수가 미확정입니다. 3단계 [검수 확정]을 누르거나 1단계 [고급]에서 일치하는 검수 파일을 불러오세요.");
    return state.seal;
  }
  for(const el of [...rightsFields,$("edition"),$("sourceSha")]){
    el.addEventListener("input",()=>{
      const state=reviews.get(workId);if(!state)return;
      if(rightsFields.includes(el)){
        state.record.rights[el.id]=el.type==="checkbox"?el.checked:el.value;
      }else{
        state.record[el.id]=el.value;
      }
      invalidate(state);
    });
  }
  function queue(host,result,items){
    const editable=Boolean(items),rows=items||importer.reviewItems(result);
    const panel=node("div","review-queue");
    host.append(panel);
    panel.append(node("p","","형식 통과 ≠ 원문 검증 · 수치 자동 대조 없음. 근거·이슈·참고문헌 각 100건 한도. 표별 출처와 핵심 수치·부호·단위·불일치를 우선 선정하고 누락을 확인하세요. AI 분류는 제안입니다."));
    if(!rows.length){panel.append(node("p","","확인할 AI 항목이 없습니다."));return;}
    const all=node("button","secondary","검토 항목 한 번에 해결");
    if(editable){
      all.id="resolveAllReview";all.type="button";panel.prepend(all);
      all.onclick=()=>{
        const pending=items.filter(v=>v.decision==="pending");
        if(!user||busy||!pending.length||!confirm("미확인 항목 "+pending.length+"건의 원문·수치·출처를 모두 확인하셨나요? 확인을 누르면 일괄 해결 처리됩니다."))return;
        const at=new Date().toISOString();
        for(const item of pending)Object.assign(item,{decision:"resolved",owner:user.email||"",at});
        invalidate(reviews.get(workId));draw();
        notify(pending.length+"건을 해결했습니다.");
      };
    }
    const search=node("input"),filter=node("select"),list=node("div");
    search.type="search";search.placeholder="근거·이슈 검색";search.setAttribute("aria-label",search.placeholder);
    filter.setAttribute("aria-label","카테고리");filter.add(new Option("전체 카테고리",""));
    const entries=[...result.issues,...result.evidence];
    const categories=entries.map((entry,i)=>i<result.issues.length?entry.category||"미분류":"근거");
    for(const value of new Set(categories))filter.add(new Option(value,value));
    panel.append(search,filter,list);
    function draw(){
      list.replaceChildren();
      all.disabled=!rows.some(v=>v.decision==="pending");
      for(const [key,label] of Object.entries(groups)){
        const group=node("details"),summary=node("summary");
        group.open=key!=="info"||Boolean(search.value||filter.value);
        group.append(summary);list.append(group);
        let count=0;
        rows.forEach((item,i)=>{
          if(item.group!==key||filter.value&&categories[i]!==filter.value)return;
          const entry=entries[i],text=[item.id,categories[i],...Object.values(entry)].filter(Boolean).join(" · ");
          if(![text,item.owner,item.note].join(" ").toLowerCase().includes(search.value.toLowerCase()))return;
          count++;
          const row=node("article"),controls=node("div","review-controls"),stamp=node("small","",item.at);
          row.append(node("p","",text));group.append(row);
          if(!editable)return;
          row.dataset.item=item.id;
          row.append(controls,stamp);
          for(const [field,title,options] of [["group","사람 분류",groups],["decision","판정",{pending:"미판정",resolved:"해결",deferred:"유보"}],["owner","담당 (선택)"],["note","근거·메모 (선택)"]]){
            const wrap=node("label","",title),el=node(options?"select":"input");
            if(options)for(const [value,name] of Object.entries(options))el.add(new Option(name,value));
            else{
              el.maxLength=2000;
              el.placeholder=field==="owner"?"비우면 로그인 계정 사용":"예: 원문 표와 대조함";
            }
            el.dataset.review=field;el.value=item[field];wrap.append(el);controls.append(wrap);
            el.addEventListener("input",()=>{
              item[field]=el.value;
              if(field==="group")item.decision="pending";
              item.at=item.decision==="pending"?"":new Date().toISOString();
              if(field==="decision"&&!item.owner.trim()){
                item.owner=user.email||"";
                controls.querySelector('[data-review="owner"]').value=item.owner;
              }
              all.disabled=!rows.some(v=>v.decision==="pending");
              stamp.textContent=item.at;
              invalidate(reviews.get(workId));
              if(field==="group")draw();
            });
          }
        });
        summary.textContent=label+" · "+count+"건";
      }
    }
    search.addEventListener("input",draw);filter.addEventListener("change",draw);draw();
  }
  async function bundleAction(action,file){
    const id=workId,started=epoch,state=reviews.get(id);
    if(!state||busy||!user||reviewTicket||$("postKind").value!=="research")return;
    const revision=state.revision,snapshot=capture();
    const active=()=>started===epoch&&workId===id&&reviews.get(id)===state&&state.revision===revision&&!busy&&!reviewTicket&&sameDraft(snapshot,capture());
    try{
      if(!sameDraft(state.bound,snapshot)){syncReview();throw Error("원고 변경 · 다시 검수하세요.");}
      const draft=JSON.parse(snapshot.raw),files=[snapshot.image,snapshot.pdf];
      if(action==="read"){
        if(file.size>12000000)throw Error("검수 파일 크기 초과. 12MB 이하의 비공개 검수 JSON 파일을 다시 선택하세요.");
        const {bundle,stale}=await importer.readBundle(await file.text(),id,draft,files);
        if(!active())return;
        if(state.record.ri&&JSON.stringify(state.record.ri)!==JSON.stringify(bundle.record.ri))throw Error("가져온 검수 원본이 다릅니다.");
        if(!confirm("현재 비공개 검수 기록을 파일의 기록으로 교체할까요?"))return;
        state.record=bundle.record;state.stale=stale;
        invalidate(state);
        if(stale)expire(state,affectedRights());
        else {state.exported=true;if(bundle.confirmed&&!reviewReason(state))state.seal=bundle.checksum;}
        renderReview(state);return;
      }
      if(action==="seal"){
        const defaults=emptyRights(),{rights,items}=state.record;
        for(const key of ["approver","date","scope"]){
          if(!rights[key].trim())$(key).value=rights[key]=defaults[key];
        }
        const reason=reviewReason(state);
        if(reason)throw Error(reason);
        for(const item of items)if(!item.owner.trim())item.owner=user.email||"";
        for(const input of $("importReviewContent").querySelectorAll('[data-review="owner"]')){
          if(!input.value.trim())input.value=user.email||"";
        }
      }else if(!confirm("미공개 원고와 검수 정보가 포함됩니다. 보호된 위치에 보관할까요?"))return;
      const bundle=await importer.makeBundle(structuredClone(state.record),id,draft,files,action==="seal"||Boolean(state.seal));
      if(!active())return;
      if(action==="seal"){
        state.seal=bundle.checksum;state.stale=false;state.exported=false;
        reviewStatus(state);return;
      }
      const url=URL.createObjectURL(new Blob([JSON.stringify(bundle)],{type:"application/json"}));
      const link=node("a");link.href=url;link.download="private-review.json";link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      state.exported=true;
      reviewStatus(state);
    }catch(e){if(active()){$("sealFeedback").textContent=e.message;notify(e.message,true);}}
  }
  $("publishAfterReview").onclick=()=>openPublication();
  $("sealReview").onclick=()=>bundleAction("seal");
  $("exportReviewBundle").onclick=()=>bundleAction("export");
  $("readReviewBundle").onchange=e=>{
    const file=e.target.files[0];e.target.value="";
    if(file)void bundleAction("read",file);
  };
  function offerReferences(container,references){
    const choices=node("fieldset"),insert=node("button","secondary","참고문헌을 본문 말미에 선택 삽입");
    choices.append(node("legend","","공개할 인용문 선택 · 비공개 위치 정보는 제외됩니다."));
    insert.type="button";insert.id="insertReferences";insert.disabled=true;
    const selected=()=>[...choices.querySelectorAll("input:checked")].map(el=>el.value);
    for(const ref of references){
      const citation=ref.citation.trim().replace(/\s+/g," ");
      if(!citation)continue;
      const label=node("label"),check=node("input");
      check.type="checkbox";check.value=citation;
      label.append(check,document.createTextNode(citation));choices.append(label);
    }
    if(!choices.querySelector("input"))return;
    choices.addEventListener("change",()=>{insert.disabled=!selected().length;});
    insert.addEventListener("click",()=>{
      if(!user||busy||reviewTicket||current?.deleted_at||$("postKind").value!=="research")return;
      const field=$("postBody"),lines=selected().map(value=>"- "+value);
      if(!lines.length)return;
      const addition="# 참고문헌\n"+lines.join("\n");
      const next=field.value+(field.value?"\n\n":"")+addition;
      if(next.length>field.maxLength){notify("본문 글자 수 제한을 초과합니다. 본문이나 추가할 내용을 줄여 다시 시도하세요.",true);return;}
      if(!confirm("본문 끝에 아래 내용을 공개용으로 추가할까요? 기존 검수는 만료됩니다.\n\n"+addition))return;
      formatUndo.push(bodySnapshot());if(formatUndo.length>30)formatUndo.shift();formatRedo=[];
      field.value=next;field.setSelectionRange(next.length,next.length);
      updateFormatButtons();markChanged();field.focus();
      if(!$("previewPanel").hidden)preview();
    });
    const details=node("details","review-advanced");
    choices.append(insert);
    details.append(node("summary","","참고문헌 본문에 선택 삽입 (선택 · "+choices.querySelectorAll("input").length+"건)"),choices);
    container.append(details);
  }
  function reviewLines(container,result,items=null){
    container.replaceChildren();
    function line(text){container.append(node("p","",text));}
    for(const issue of result.structureErrors){
      line("본문 구조 오류 ("+issue.line+"~"+issue.endLine+"행) "+issue.message);
    }
    if(result.structureErrors.length)line("초안에서 수정할 수 있습니다. 구조 오류가 남으면 발행이 차단됩니다.");
    for(const warning of result.warnings)line("경고 / 검토 필요: "+warning);
    for(const info of result.info||[])line("안내: "+info);
    if(result.source?.filename)line("원본: "+result.source.filename);
    queue(container,result,items);
    if(items&&!current?.deleted_at)offerReferences(container,result.references);
  }
  $("openImporter").addEventListener("click",()=>{if(!user||busy)return;closeImport();$("importPrompt").value=importer.promptFor($("importType").value);$("importPanel").hidden=false;$("closeImporter").focus();});
  $("closeImporter").addEventListener("click",()=>{closeImport();$("openImporter").focus();});
  $("importType").addEventListener("change",()=>{$("importPrompt").value=importer.promptFor($("importType").value);});
  $("copyImportPrompt").addEventListener("click",async()=>{if(!user)return;const owner=user.id,started=epoch;try{await navigator.clipboard.writeText($("importPrompt").value);if(epoch!==started||user?.id!==owner)return;notify("분석 지침을 복사했습니다.");}catch(_){if(epoch!==started||user?.id!==owner)return;$("importPrompt").closest("details").open=true;$("importPrompt").focus();$("importPrompt").select();notify("선택된 지침을 직접 복사하세요.");}});
  $("importText").addEventListener("input",resetImportResult);
  $("importFile").addEventListener("change",async()=>{
    resetImportResult();$("importText").value="";const revision=importRevision,started=epoch,file=$("importFile").files[0];
    if(!file)return;
    if(file.size>1000000||!/\.json$/i.test(file.name)){notify("파일 형식 또는 용량이 맞지 않아요. 1MB 이하 JSON 파일을 선택하세요.",true);return;}
    try{const value=await file.text();if(epoch!==started||revision!==importRevision||!user)return;
      if(value.length>importer.MAX_JSON){notify("JSON "+importer.jsonLimit+" 제한을 초과했습니다. 중복 내용을 줄인 뒤 파일을 다시 선택하세요.",true);return;}$("importText").value=value;
    }catch(e){if(epoch===started&&revision===importRevision)notify("파일을 읽지 못했습니다.",true);}
  });
  $("validateImport").addEventListener("click",()=>{
    if(!user||busy)return;resetImportResult();
    const result=importer.parse($("importText").value);
    if(!result.ok){for(const message of result.errors)$("importResult").append(node("p","",message));return;}
    importCandidate=result;reviewLines($("importResult"),result);
    $("importResult").prepend(node("p","",(result.structureErrors.length?"구조 오류 · 수정용 초안":"형식 검사 완료")+" · 제목: "+result.article.title+" · 본문 "+result.article.body.length+"자. 원문 검수는 필요합니다."));
    for(const [key,value] of Object.entries(result.article)){
      const label=node("label"),check=node("input");
      check.type="checkbox";check.dataset.field=key;check.checked=true;check.disabled=key==="title"||key==="body";
      const excerpt=value?"("+value.length.toLocaleString("ko-KR")+"자) "+value.slice(0,80)+(value.length>80?"…":""):"미입력";
      label.append(check,node("span","",key+" · "+excerpt));$("importFields").append(label);
    }
    $("exportImport").disabled=false;$("applyImport").disabled=false;
  });
  $("exportImport").addEventListener("click",()=>{if(!user||busy||!importCandidate)return;if(!confirm("미공개 연구 정보가 포함된 JSON을 이 기기에 저장할까요?"))return;const url=URL.createObjectURL(new Blob([JSON.stringify(importer.reviewExport(importCandidate),null,2)],{type:"application/json"}));const link=node("a");link.href=url;link.download="sfc-research-review.json";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  $("applyImport").addEventListener("click",()=>{
    if(!user||busy||!importCandidate)return;const result=importCandidate;
    if(!confirm("현재 게시물은 변경하지 않고 새 연구 임시글에 적용할까요?"))return;
    const chosen=[...$("importFields").querySelectorAll("input:checked")].map(c=>c.dataset.field);
    if(!selectPost(null))return;
    applyForm({...importer.selectFields(result,chosen),kind:"research"});
    reviews.set(workId,freshReview(importer.reviewExport(result)));
    importManual=true;markChanged(false);stash();
    detail("가져온 초안 · 확인 후 임시저장하세요. 자동저장은 첫 수동 저장 이후 시작됩니다.");
    closeImport();$("postTitle").focus();
  });
  $("postBody").addEventListener("input",resetFormatHistory);
  function bodySnapshot(){const f=$("postBody");return {value:f.value,start:f.selectionStart,end:f.selectionEnd};}
  function formatRestore(stack,other){if(!user||busy||!stack.length)return;const f=$("postBody"),v=stack.pop();other.push(bodySnapshot());f.value=v.value;f.focus();f.setSelectionRange(v.start,v.end);updateFormatButtons();markChanged();}
  $("undoFormat").addEventListener("click",()=>formatRestore(formatUndo,formatRedo));$("redoFormat").addEventListener("click",()=>formatRestore(formatRedo,formatUndo));
  document.querySelectorAll("[data-format]").forEach(button=>button.addEventListener("click",()=>{
    if(busy||!user)return;const field=$("postBody"),start=field.selectionStart,end=field.selectionEnd;
    const from=start===0?0:field.value.lastIndexOf("\n",start-1)+1;
    const selection=field.value.slice(from,end);
    const fmt=button.dataset.format;
    const replacement=selection.split("\n").map((line,idx)=>(fmt==="1. "?(idx+1)+". ":fmt)+line.replace(/^(?:#{1,3}|[-*]|\d{1,3}[.)](?=\s+[^\s\d])|>)\s+/,"")).join("\n");
    if(field.value.length-(end-from)+replacement.length>field.maxLength){notify("본문 글자 수 제한을 초과합니다. 본문이나 추가할 내용을 줄여 다시 시도하세요.",true);return;}
    formatUndo.push(bodySnapshot());if(formatUndo.length>30)formatUndo.shift();formatRedo=[];field.setRangeText(replacement,from,end,"end");field.focus();updateFormatButtons();markChanged();
  }));
  $("splitPreviewToggle").addEventListener("click",()=>{
    const on=$("splitPreviewToggle").getAttribute("aria-pressed")!=="true";
    $("splitPreviewToggle").setAttribute("aria-pressed",String(on));
    $("splitPreviewToggle").textContent=on?"실시간 미리보기 끄기":"실시간 미리보기";
    $("splitPreviewPane").hidden=!on;
    $("bodyWorkspace").classList.toggle("split-active",on);
    clearTimeout(splitPreviewTimer);splitPreviewTimer=null;
    if(on)renderSplitPreview();
    else{$("splitPreviewBody").replaceChildren();$("splitPreviewToc").replaceChildren();$("splitPreviewTitle").textContent="";$("splitPreviewMeta").textContent="";}
  });
  $("focusEditor").addEventListener("click",()=>{const on=$("focusEditor").getAttribute("aria-pressed")!=="true";$("focusEditor").setAttribute("aria-pressed",String(on));$("focusEditor").textContent=on?"집중 모드 종료":"집중 모드";document.querySelector(".studio-editor").classList.toggle("focused",on);});
  $("previewWidth").addEventListener("click",()=>{const on=$("previewWidth").getAttribute("aria-pressed")!=="true";$("previewWidth").setAttribute("aria-pressed",String(on));$("previewWidth").textContent=on?"기본 폭 미리보기":"모바일 폭 미리보기";$("previewPanel").classList.toggle("mobile-preview",on);});
  $("saveDraft").addEventListener("click",()=>savePost("draft"));
  $("publishPost").addEventListener("click",()=>openPublication());
  $("unpublishPost").addEventListener("click",()=>{if(confirm("공개 게시를 취소할까요? 기존 공개 파일 URL은 접근 가능할 수 있습니다."))void savePost("draft",false,true);});
  $("trashPost").addEventListener("click",()=>changeDeleted(false));
  $("restorePost").addEventListener("click",()=>{if(current?.status==="published")openPublication(true);else void changeDeleted(true);});
  $("deletePost").addEventListener("click",purgePost);
  $("historyButton").addEventListener("click",loadHistory);
  $("compareServer").addEventListener("click",compareServer);$("closeComparison").addEventListener("click",clearComparison);$("duplicatePost").addEventListener("click",duplicatePost);
  $("historyClose").addEventListener("click",()=>$("historyPanel").hidden=true);
  $("insertGeneralOutline").addEventListener("click",()=>{const field=$("postBody");if(!user||busy||field.value.trim()||$("postKind").value==="research"){notify("공지 또는 활동 글의 빈 본문에서 사용할 수 있습니다.",true);return;}field.value=$("postKind").value==="activity"?"# 활동 개요\n\n## 진행 내용\n\n## 배운 점 및 후속 활동":"# 안내 사항\n\n## 일정 및 대상\n\n## 세부 안내\n\n## 문의";field.dispatchEvent(new Event("input",{bubbles:true}));field.focus();});
  $("insertResearchOutline")?.addEventListener("click",()=>{
    const field=$("postBody");
    if(field.value.trim()){
      notify("기존 본문을 보호하기 위해 빈 편집기에만 템플릿을 삽입할 수 있습니다.",true);
      field.focus();return;
    }
    field.value=[
      "# 연구 질문",
      "분석하려는 질문과 범위를 작성해 주세요.",
      "",
      "## 분석 방법과 자료",
      "분석 방법과 사용한 자료의 출처를 작성해 주세요.",
      "",
      "## 핵심 근거",
      "검토한 재무 자료와 주요 관찰 사항을 작성해 주세요.",
      "",
      "## 주요 가정 및 검증",
      "가정의 근거와 민감한 변수를 작성해 주세요.",
      "",
      "## 해석과 한계",
      "가능한 다른 해석과 분석상 제약을 작성해 주세요.",
      "",
      "## 참고자료",
      "원문 자료의 제목, 발행기관, 날짜와 URL을 작성해 주세요."
    ].join("\n");
    field.dispatchEvent(new Event("input",{bubbles:true}));
    field.focus();
    notify("연구 구성 템플릿을 입력했습니다. 안내 문구를 실제 분석 내용으로 교체하세요.");
  });
  $("previewButton").addEventListener("click",preview);
  $("previewBody").addEventListener("click",event=>{
    if(!componentEditor||!user||busy||String(window.getSelection())||!componentEditor.drawn(event.target)||!previewCurrent())return;
    const found=componentEditor.links($("previewBody")),link=found.links.find(item=>item.element.contains(event.target));
    if(link)editFromPreview(link.start,[...new Set(found.links.map(item=>item.start))].indexOf(link.start));
    else notify("본문에 검증 오류가 있어 이 요소를 미리보기에서 바로 열 수 없습니다. 편집으로 돌아가 본문에서 직접 고쳐 주세요.",true);
  });
  $("closePreview").addEventListener("click",()=>{clearPreviewFile();$("previewPanel").hidden=true;$("postForm").hidden=false;});
  $("postForm").addEventListener("submit",event=>event.preventDefault());
  window.addEventListener("beforeunload",event=>{
    if(dirty||hasPending()||componentEditor?.pending()||hasUnexportedReview()){
      if(dirty||hasPending()||componentEditor?.pending())stash();
      event.preventDefault();event.returnValue="";
    }
  });
  window.SFC_STUDIO=Object.freeze({
    getClient:()=>client,getUser:()=>user,getRole:()=>role,notify,upload,showPane
  });
  componentEditor=window.SFC_RESEARCH_EDITOR?.attach({
    field:$("postBody"),button:$("openRichEditor"),validation:$("researchValidation"),
    allowed:()=>Boolean(user&&workId&&!busy&&!reviewTicket&&!current?.deleted_at&&$("postKind").value==="research"),
    context:()=>JSON.stringify([epoch,user?.id,workId]),
    commit:(value,caret)=>{
      formatUndo.push(bodySnapshot());if(formatUndo.length>30)formatUndo.shift();formatRedo=[];
      $("postBody").value=value;$("postBody").setSelectionRange(caret,caret);updateFormatButtons();markChanged();
      if(!$("previewPanel").hidden)preview();
    },
    onClose:()=>{if(dirty)markChanged();}
  });
  start();
})();
