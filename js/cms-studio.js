"use strict";
(function(){
  const $=id=>document.getElementById(id);
  const util=()=>window.SFC_STUDIO;
  const cms=window.SFC_CMS;
  const state={site:{},recruitment:{},people:[],sessions:[],admins:[]};
  let generation=0;
  const session=()=>{const g=generation,owner=util().getUser()?.id;return ()=>Boolean(owner)&&g===generation&&util().getUser()?.id===owner;};
  // Never overwrite unsubmitted structured CMS input with asynchronous reads.
  const dirtyForms={site:false,recruitment:false,people:false,sessions:false};
  const busyForms={site:false,recruitment:false,people:false,sessions:false};
  const settingVersions={site:null,recruitment:null};
  const PHOTO_PUBLIC_PREFIX="/storage/v1/object/public/sfc-media/";
  let personPhoto={original:"",url:"",file:null,preview:""},personSnapshot=null,personWriteReview=false,personRefreshRequired=false;
  // Browser-local recovery record, never a server transaction or proof of deletion.
  const mediaKey=()=> "sfc-people-media-review-v1:"+String(window.SFC_CMS_CONFIG?.url||"mock")+":"+(location.pathname.includes("/preview/")?"preview":"studio");
  function mediaRecords(){
    try{
      const prefix=mediaKey()+":",paths=[];
      for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith(prefix)){const path=key.slice(prefix.length);if(/^people\/[A-Za-z0-9_-]+\.(?:webp|png|jpe?g)$/.test(path))paths.push(path);}}
      return paths.sort();
    }catch(_){return [];}
  }
  function showMediaRecords(){const list=mediaRecords(),box=$("personMediaPending");box.hidden=!list.length;$("ackPersonMedia").hidden=!list.length;box.textContent=list.length?"파일 확인 필요 (Storage에서 참조·삭제 상태 확인 후 기록 정리):\n"+list.join("\n"):"";}
  function recordMedia(path,keep=true){
    if(!path)return;
    const key=mediaKey()+":"+path;
    if(keep)localStorage.setItem(key,"review");else localStorage.removeItem(key);
    showMediaRecords();
  }
  function personCAS(query,snapshot,includePhoto=false){
    if(!snapshot)throw Error("편집 기준을 다시 불러오세요.");
    for(const key of ["name","position","term","bio","sort_order","visible"])if(Object.hasOwn(snapshot,key))query=query.eq(key,snapshot[key]);
    if(includePhoto||Object.hasOwn(snapshot,"photo_url"))query=snapshot.photo_url==null?query.is("photo_url",null):query.eq("photo_url",snapshot.photo_url);
    return query;
  }
  function photoPath(url){
    try{
      const u=new URL(url),base=new URL(window.SFC_CMS_CONFIG?.url||"");
      if(u.origin!==base.origin||u.username||u.password||u.search||u.hash||!u.pathname.startsWith(PHOTO_PUBLIC_PREFIX))return "";
      const path=u.pathname.slice(PHOTO_PUBLIC_PREFIX.length);
      return /^people\/[A-Za-z0-9_-]+\.(?:webp|png|jpe?g)$/.test(path)?path:"";
    }catch(_){return "";}
  }
  const missingPhotoColumn=error=>(error?.code==="42703"||error?.code==="PGRST204")&&String(error?.message||"").includes("photo_url");
  async function preparePortrait(file){
    if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size===0||file.size>20*1024*1024)throw Error("사진은 JPG·PNG·WEBP, 20MB 이하만 올릴 수 있어요.");
    const bitmap=await createImageBitmap(file,{imageOrientation:"from-image"});
    const scale=Math.min(1,800/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const context=canvas.getContext("2d");context.fillStyle="#fff";context.fillRect(0,0,canvas.width,canvas.height);
    context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
    const encode=type=>new Promise(resolve=>canvas.toBlob(resolve,type,0.86));
    let blob=await encode("image/webp");if(!blob||blob.type!=="image/webp")blob=await encode("image/jpeg");
    if(!blob)throw Error("사진을 변환하지 못했어요. 다른 파일로 다시 시도하세요.");
    return new File([blob],"portrait."+(blob.type==="image/webp"?"webp":"jpg"),{type:blob.type});
  }
  async function removePhotoFile(url,active){
    if(!url)return true;
    const path=photoPath(url);if(!path||!active())return false;
    try{
      recordMedia(path);
      const {data,error}=await client().from("cms_people").select("id").ilike("photo_url",url+"%").limit(1);
      if(!active()||error||!Array.isArray(data))return false;
      if(data.length)return false; // shared reference: retain file and visible review record
      const result=await client().storage.from("sfc-media").remove([path]);
      if(!active()||result.error||!Array.isArray(result.data)||!result.data.some(x=>x.name===path||x.name===path.split("/").at(-1)))return false;
      recordMedia(path,false);return true;
    }catch(_){return false;}
  }
  const formIds={site:"siteForm",recruitment:"recruitForm",people:"peopleForm",sessions:"sessionForm"};
  function lockForm(key,locked){
    busyForms[key]=locked;
    const form=document.getElementById(formIds[key]);
    form.inert=locked;
    form.setAttribute("aria-busy",String(locked));
  }
  for(const [key,id] of Object.entries(formIds)){
    const form=document.getElementById(id);
    form.addEventListener("input",()=>{if(!busyForms[key])dirtyForms[key]=true;});
    form.addEventListener("change",()=>{if(!busyForms[key])dirtyForms[key]=true;});
  }
  window.addEventListener("beforeunload",event=>{
    if(Object.values(dirtyForms).some(Boolean)){
      event.preventDefault();event.returnValue="";
    }
  });
  const n=(tag,cls,text)=>{
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text!==undefined)e.textContent=text;
    return e;
  };
  const safe=(url)=>cms.safeUrl(url)||"";
  const client=()=>util().getClient();
  const toast=(message,error)=>util().notify(message,error);
  async function queryAll(table){
    const {data,error}=await client().from(table).select("*").order("created_at",{ascending:true}).limit(300);
    if(error)throw error;return data||[];
  }
  function textVal(id){return $(id).value.trim();}
  function formToIso(value){
    if(!value)return null;
    const dt=new Date(value);
    if(Number.isNaN(dt.getTime()))throw Error("날짜 형식이 올바르지 않습니다.");
    return dt.toISOString();
  }
  function isoToForm(value){
    if(!value)return "";
    const dt=new Date(value);
    if(Number.isNaN(dt.getTime()))return "";
    const pad=n=>String(n).padStart(2,"0");
    return [dt.getFullYear(),pad(dt.getMonth()+1),pad(dt.getDate())].join("-")+"T"+pad(dt.getHours())+":"+pad(dt.getMinutes());
  }
  function buttonBusy(button,state){button.disabled=state;}
  function allowDiscard(key){
    if(busyForms[key])return false;
    if(!dirtyForms[key])return true;
    return confirm("저장하지 않은 입력 내용이 있습니다. 다른 항목으로 이동하면 내용이 사라집니다. 계속할까요?");
  }
  const settingReadTickets={site:0,recruitment:0};
  async function fetchSettings(pane){
    if(!(pane in settingReadTickets))return;
    const active=session();if(!active())return;
    const ticket=++settingReadTickets[pane];
    // Read only the pane being displayed. A Recruitment read must never
    // advance Site's version while its old inputs are still on screen.
    const {data,error}=await client().from("cms_site_settings")
      .select("key,value,updated_at").eq("key",pane).maybeSingle();
    if(error)throw error;
    if(!data)throw new Error("설정 데이터를 찾을 수 없습니다. 관리자에게 문의해 주세요.");
    if(!active()||ticket!==settingReadTickets[pane]||dirtyForms[pane]||busyForms[pane])return;
    // The form and the optimistic-concurrency token are updated as one snapshot.
    state[pane]=data.value||{};
    settingVersions[pane]=data.updated_at||null;
    if(pane==="site")fillSite();
    else fillRecruitment();
  }
  function previewRows(target,rows){
    $(target).replaceChildren(...rows.map(([label,value])=>{const item=n("div","");item.append(n("small","",label),n("p","",value||"미입력 · 공개 기본값 또는 미표시"));return item;}));
  }
  function previewSite(){previewRows("sitePreview",[
    ["HERO",textVal("siteHeroDescription")],["ABOUT 제목",textVal("siteAboutHeading")],["ABOUT 소개",textVal("siteAboutBody")],
    ["운영 안내",textVal("siteProgramNote")],["공개 연락처",textVal("siteContactEmail")]
  ]);}
  function previewRecruitment(){
    const start=$("recruitStart").value,end=$("recruitEnd").value;
    const invalidLocal=id=>$(id).validity.badInput||($(id).value&&isoToForm(formToIso($(id).value))!==$(id).value);
    const warning=invalidLocal("recruitStart")||invalidLocal("recruitEnd")?"유효한 현지 날짜와 시각을 확인하세요.":start&&end&&start>=end?"모집 마감은 시작 시각보다 나중이어야 합니다.":"";
    $("recruitDateWarning").hidden=!warning;$("recruitDateWarning").textContent=warning;
    const fileState=(id,key)=>$(id).files[0]?"선택됨 (저장 전): "+$(id).files[0].name:safe(state.recruitment?.[key])?"등록됨":"미등록";
    const status={planned:"모집 예정",open:"모집 중",closed:"모집 마감"}[$("recruitStatus").value];
    previewRows("recruitPreview",[["모집 상태",status],["제목",textVal("recruitTitle")],["안내",textVal("recruitMessage")],
      ["일정 (현지 시간)",(start||"미정")+" ~ "+(end||"미정")],["대상 / 인원 / 시간",[textVal("recruitAudience"),textVal("recruitCapacity"),textVal("recruitMeeting")].filter(Boolean).join(" · ")],["지원 방법 및 안내",[textVal("recruitMethod"),textVal("recruitInstructions")].filter(Boolean).join("\n")],["공통 양식", "PDF: "+fileState("recruitPdf","pdf_url")+" / DOCX: "+fileState("recruitDocx","docx_url")],["공개 준비",warning||($("recruitStatus").value==="open"&&!textVal("recruitMethod")?"모집 중: 지원 방법을 입력했는지 확인하세요.":"저장 전 문구와 파일 공개 승인 여부를 확인하세요.")]]);
  }
  for(const [id,fn] of [["siteForm",previewSite],["recruitForm",previewRecruitment]]){
    $(id).addEventListener("input",fn);$(id).addEventListener("change",fn);
  }
  function fillSite(){
    const v=state.site;
    for(const [id,key] of [
      ["siteHeroDescription","hero_description"],["siteAboutHeading","about_heading"],
      ["siteAboutBody","about_body"],["siteProgramNote","program_note"],
      ["siteContactEmail","contact_email"]
    ])$(id).value=v?.[key]||"";
    previewSite();
  }
  function fillRecruitment(){
    const v=state.recruitment;
    for(const [id,key] of [
      ["recruitTitle","title"],["recruitMessage","message"],
      ["recruitAudience","audience"],["recruitCapacity","capacity"],
      ["recruitMeeting","meeting"],["recruitMethod","method"],
      ["recruitInstructions","instructions"]
    ])$(id).value=v?.[key]||"";
    $("recruitStatus").value=v?.status||"planned";
    $("recruitStart").value=isoToForm(v?.start_at);
    $("recruitEnd").value=isoToForm(v?.end_at);
    for(const [id,key] of [["currentRecruitPdf","pdf_url"],["currentRecruitDocx","docx_url"]]){
      const url=safe(v?.[key]);
      $(id).hidden=!url;
      if(url)$(id).href=url;else $(id).removeAttribute("href");
    }
    previewRecruitment();
  }
  async function persistSetting(key,value,active){
    if(!active())return false;
    // Both records are seeded by SQL migration. Saving with an unknown
    // version would bypass conflict checking and silently replace an unseen
    // record after a failed initial read.
    if(!settingVersions[key])throw new Error("설정의 최신 버전을 읽지 못했습니다. 입력 내용을 복사한 뒤 새로고침하고 최신 설정에 변경 사항을 다시 반영하세요.");
    const updated_at=new Date().toISOString();
    const request=client().from("cms_site_settings").update({value,updated_at})
      .eq("key",key).eq("updated_at",settingVersions[key])
      .select("key,value,updated_at").maybeSingle();
    const {data,error}=await request;
    if(!active())return false;
    if(error)throw error;
    if(!data)throw new Error("다른 관리자가 먼저 수정한 설정입니다. 입력 내용은 유지됩니다. 복사한 뒤 페이지를 새로고침해 최신 상태를 확인하세요.");
    state[key]=data.value||{};
    settingVersions[key]=data.updated_at||updated_at;
    dirtyForms[key]=false;return true;
  }
  $("siteForm").addEventListener("submit",async event=>{
    event.preventDefault();
    const button=event.currentTarget.querySelector('button[type="submit"]');
    const active=session();if(!active()||busyForms.site)return;
    const data={
      hero_description:textVal("siteHeroDescription"),
      about_heading:textVal("siteAboutHeading"),
      about_body:textVal("siteAboutBody"),
      program_note:textVal("siteProgramNote"),
      contact_email:textVal("siteContactEmail")
    };
    if(data.contact_email&&(!$("siteContactEmail").checkValidity()))
      return toast("이메일 주소를 확인해 주세요.",true);
    buttonBusy(button,true);lockForm("site",true);
    try{if(!await persistSetting("site",data,active)||!active())return;toast("홈페이지 문구를 저장했습니다. 공개 페이지에서 반영됩니다.");}
    catch(e){if(active())toast("저장 실패: "+e.message,true);}
    finally{if(active()){lockForm("site",false);buttonBusy(button,false);}}
  });
  $("recruitForm").addEventListener("submit",async event=>{
    event.preventDefault();
    const active=session();if(!active()||busyForms.recruitment)return;
    const button=event.currentTarget.querySelector('button[type="submit"]');
    buttonBusy(button,true);lockForm("recruitment",true);
    try{
      const start_at=formToIso(textVal("recruitStart")),end_at=formToIso(textVal("recruitEnd"));
      if($("recruitStart").validity.badInput||$("recruitEnd").validity.badInput||($("recruitStart").value&&isoToForm(start_at)!==$("recruitStart").value)||($("recruitEnd").value&&isoToForm(end_at)!==$("recruitEnd").value))throw Error("유효한 현지 시각을 입력하세요.");
      if(start_at&&end_at&&new Date(start_at)>=new Date(end_at))throw Error("모집 마감은 시작 시각보다 나중이어야 합니다.");
      const data={
        status:$("recruitStatus").value,title:textVal("recruitTitle"),
        message:textVal("recruitMessage"),audience:textVal("recruitAudience"),
        capacity:textVal("recruitCapacity"),meeting:textVal("recruitMeeting"),
        method:textVal("recruitMethod"),instructions:textVal("recruitInstructions"),
        start_at,end_at,pdf_url:safe(state.recruitment?.pdf_url),docx_url:safe(state.recruitment?.docx_url)
      };
      const pdfFile=$("recruitPdf").files[0],docxFile=$("recruitDocx").files[0];
      if((pdfFile||docxFile)&&!confirm("작성 완료된 지원서나 개인정보가 아닌, 공개 허가된 빈 공통 양식임을 확인했나요?"))return;
      await validateRecruitFile(pdfFile,"pdf");if(!active())return;await validateRecruitFile(docxFile,"docx");if(!active())return;
      const pdf=await util().upload(pdfFile,"pdf");if(!active())return;
      const docx=await util().upload(docxFile,"docx");if(!active())return;
      if(pdf)data.pdf_url=pdf;
      if(docx)data.docx_url=docx;
      if(!await persistSetting("recruitment",data,active)||!active())return;
      $("recruitPdf").value="";$("recruitDocx").value="";
      fillRecruitment();
      toast("모집 설정과 지원서 파일을 저장했습니다.");
    }catch(e){if(active())toast("모집 설정 저장 실패: "+(e.message||e),true);}
    finally{if(active()){lockForm("recruitment",false);buttonBusy(button,false);}}
  });
  const stableOrder=(a,b)=>Number(a.sort_order||0)-Number(b.sort_order||0)||String(a.id).localeCompare(String(b.id));
  function orderValue(id){const value=$(id).value;return value===""?0:Number(value);}
  function orderWarning(rows,id,value){return rows.some(r=>r.id!==id&&Number(r.sort_order)===value)?"동일한 표시 순서가 있습니다. ID 기준으로 순서를 안정적으로 표시하지만 순서값을 구분하는 것을 권장합니다.":"";}
  function validateOrder(value){return Number.isInteger(value)&&value>=0&&value<=9999;}
  function previewPerson(){previewRows("personPreview",[["이름 / 직책",[textVal("personName"),textVal("personPosition")].filter(Boolean).join(" · ")],["임기",textVal("personTerm")],["소개",textVal("personBio")],["사진",personPhoto.file?"새 사진 · 저장할 때 올라감":personPhoto.url?"있음":"없음"],["공개 여부",$("personVisible").checked?"공개 예정 · 동의 확인 필요":"비공개"],["표시 순서",String(orderValue("personOrder"))],["확인",orderWarning(state.people,textVal("personId"),orderValue("personOrder"))||"입력값을 검토하세요."]]);}
  function previewSession(){previewRows("sessionPreview",[["주차 / 제목",[textVal("sessionWeek"),textVal("sessionTitle")].filter(Boolean).join(" · ")],["교육 단계",$("sessionStage").value],["소개",textVal("sessionSummary")],["세부",textVal("sessionDetail")],["구분","교육과정 계획 / 실제 활동 결과 아님"],["공개 여부",$("sessionVisible").checked?"공개 예정":"비공개"],["확인",orderWarning(state.sessions,textVal("sessionId"),orderValue("sessionOrder"))||"입력값을 검토하세요."]]);}
  for(const [id,fn] of [["peopleForm",previewPerson],["sessionForm",previewSession]]){$(id).addEventListener("input",fn);$(id).addEventListener("change",fn);}
  async function validateRecruitFile(file,type){
    if(!file)return;
    const mime=type==="pdf"?"application/pdf":"application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if(file.type!==mime||!file.size||file.size>20*1024*1024)throw Error("지원서 파일 형식·20MiB 제한을 확인하세요. 20MiB 이하의 빈 PDF 또는 DOCX 양식을 해당 칸에 다시 선택하세요.");
    const b=new Uint8Array(await file.slice(0,5).arrayBuffer());
    const valid=type==="pdf"?String.fromCharCode(...b)==="%PDF-":b[0]===80&&b[1]===75&&b[2]===3&&b[3]===4;
    if(!valid)throw Error("지원서 파일 헤더를 확인하세요. 확장자와 내용이 다릅니다. 원본을 PDF 또는 DOCX로 다시 저장한 뒤 빈 양식을 선택하세요.");
  }
  function clearPerson(force=false){
    if(!force&&personRefreshRequired)return toast("저장 결과를 다시 조회한 뒤 새 인물을 시작하세요. People 탭을 다시 여세요.",true);
    if(!force&&!allowDiscard("people"))return;
    $("personId").value="";$("personName").value="";$("personPosition").value="";
    $("personTerm").value="";$("personBio").value="";$("personOrder").value="0";$("personVisible").checked=true;
    personSnapshot=null;personWriteReview=false;personRefreshRequired=false;resetPersonPhoto();dirtyForms.people=false;previewPerson();
  }
  function editPerson(item){
    if(personRefreshRequired)return toast("저장 결과를 다시 조회한 뒤 인물을 선택하세요. People 탭을 다시 여세요.",true);
    if(!allowDiscard("people"))return;
    personWriteReview=false;
    $("personId").value=item.id;$("personName").value=item.name;
    $("personPosition").value=item.position||"";$("personTerm").value=item.term||"";
    $("personBio").value=item.bio||"";$("personOrder").value=String(item.sort_order||0);
    $("personVisible").checked=item.visible;
    personSnapshot={...item};resetPersonPhoto(item.photo_url||"");dirtyForms.people=false;previewPerson();
  }
  function renderPersonPhoto(){
    const box=$("personPhotoPreview");box.replaceChildren();
    const src=personPhoto.preview||personPhoto.url;
    $("removePersonPhoto").hidden=!src;
    if(src){const img=document.createElement("img");img.src=src;img.alt="사진 미리보기";img.decoding="async";box.append(img,n("span","",personPhoto.file?"공개 저장할 때 올라갑니다.":"등록된 공개 파일 URL"));}
    else if(personPhoto.original)box.append(n("span","","저장하면 사진과 사진 파일을 지웁니다."));
  }
  function resetPersonPhoto(url=""){
    if(personPhoto.preview)URL.revokeObjectURL(personPhoto.preview);
    personPhoto={original:url,url,file:null,preview:""};$("personPhoto").value="";renderPersonPhoto();
  }
  $("personPhoto").addEventListener("change",()=>{
    const file=$("personPhoto").files?.[0];if(!file)return;
    if(personPhoto.preview)URL.revokeObjectURL(personPhoto.preview);
    personPhoto={...personPhoto,file,preview:URL.createObjectURL(file)};renderPersonPhoto();previewPerson();
  });
  $("ackPersonMedia").addEventListener("click",()=>{
    if(!session()()||busyForms.people||!confirm("모든 표시 파일의 참조 및 실제 Storage 삭제 상태를 확인했나요? 이 버튼은 파일을 삭제하지 않고 로컬 기록만 지웁니다."))return;
    try{for(const path of mediaRecords())recordMedia(path,false);showMediaRecords();}catch(_){toast("기록을 지울 수 없습니다.",true);}
  });
  $("removePersonPhoto").addEventListener("click",()=>{
    if(busyForms.people)return;
    if(personPhoto.preview)URL.revokeObjectURL(personPhoto.preview);
    personPhoto={...personPhoto,url:"",file:null,preview:""};$("personPhoto").value="";
    dirtyForms.people=true;renderPersonPhoto();previewPerson();
  });
  function matchesText(query,values){return !query||values.some(v=>String(v||"").toLocaleLowerCase("ko-KR").includes(query));}
  function matchesVisibility(value,record){return !value||(value==="public"&&record.visible)||(value==="private"&&!record.visible);}
  function filterSummary(rows,filtered){const visible=rows.filter(v=>v.visible).length;return "전체 "+rows.length+" · 공개 "+visible+" · 비공개 "+(rows.length-visible)+" · 표시 "+filtered.length+(rows.length>=300?" (최근 조회 최대 300개)":"");}
  function renderPeople(){
    const list=$("peopleList");list.replaceChildren();
    const query=textVal("peopleSearch").toLocaleLowerCase("ko-KR"),visibility=$("peopleVisibility").value;
    const filtered=state.people.filter(p=>matchesVisibility(visibility,p)&&matchesText(query,[p.name,p.position,p.term]));
    $("peopleSummary").textContent=filterSummary(state.people,filtered);
    if(!filtered.length)list.append(n("p","sidebar-empty",state.people.length?"검색 조건에 맞는 인물이 없습니다.":"등록된 인물이 없어요. 실제 운영진부터 추가해 주세요."));
    for(const p of filtered.sort(stableOrder)){
      const row=n("div","studio-record");const info=n("div","");
      info.append(n("strong","",p.name+" · "+(p.position||"직책 미지정")),
        n("small","",(p.term||"")+" / "+(p.visible?"공개":"비공개")));
      const controls=n("div","studio-record-actions");
      const edit=n("button","","편집");edit.type="button";edit.addEventListener("click",()=>editPerson(p));
      const del=n("button","","삭제");del.type="button";del.addEventListener("click",async()=>{
        const active=session();if(!active()||!allowDiscard("people")||!confirm(p.name+" 님의 프로필을 삭제할까요?"))return;
        del.disabled=true;lockForm("people",true);
        try{
          const oldPath=photoPath(p.photo_url);if(oldPath)recordMedia(oldPath);
          const {data,error}=await personCAS(client().from("cms_people").delete().eq("id",p.id),p).select("id").maybeSingle();
          if(!active())return;if(error)throw error;if(data?.id!==p.id)throw Error("삭제 충돌: 실제 삭제된 행을 확인하지 못했습니다. 새로고침 후 목록에서 해당 항목이 남아 있는지 확인하세요.");
          const photoRemoved=await removePhotoFile(p.photo_url,active);if(!active())return;
          await loadPeople();if(!active())return;clearPerson(true);
          toast(photoRemoved?"인물 정보를 삭제했습니다.":"인물 정보는 삭제했지만 사진 파일("+(photoPath(p.photo_url)||"외부/이전 경로")+")은 지우지 못했어요. 참조·Storage 상태를 확인하고 참조가 없을 때만 정리하세요.",!photoRemoved);
        }catch(error){if(active())toast("삭제 실패: "+(error.message||error),true);}
        finally{if(active()){lockForm("people",false);del.disabled=false;}}
      });
      controls.append(edit,del);row.append(info,controls);list.append(row);
    }
  }
  async function loadPeople(){
    const active=session();if(!active())return;const rows=await queryAll("cms_people");if(!active())return;state.people=rows;personRefreshRequired=false;renderPeople();previewPerson();showMediaRecords();
  }
  $("newPerson").addEventListener("click",()=>clearPerson());
  $("peopleForm").addEventListener("submit",async event=>{
    event.preventDefault();const active=session();if(!active()||busyForms.people)return;
    if(personWriteReview)return toast("이전 저장 결과를 확인해야 합니다. People 탭을 다시 열어 목록을 조회하고 기존 인물 또는 새 인물을 선택하세요. 바로 재저장하지 않습니다.",true);
    const save=event.currentTarget.querySelector('button[type="submit"]');
    const id=textVal("personId");
    const payload={name:textVal("personName"),position:textVal("personPosition"),
      term:textVal("personTerm"),bio:textVal("personBio"),
      sort_order:orderValue("personOrder"),visible:$("personVisible").checked};
    if(!payload.name||payload.name.length>100||payload.position.length>130||payload.term.length>80||payload.bio.length>2000||!validateOrder(payload.sort_order))return toast("성명·글자 수·표시 순서 범위를 확인하세요.",true);
    if(payload.visible&&!confirm("실명·직책·임기·소개에 대한 당사자의 공개 동의를 확인했나요?"))return;
    if(!payload.visible&&(personPhoto.file||personPhoto.url))return toast("비공개 인물에는 공개 사진을 저장할 수 없습니다. 사진 빼기를 선택한 뒤 저장하세요.",true);
    if(personPhoto.file&&!confirm("사진 속 당사자에게 홈페이지 사진 공개 동의를 받았나요? 공개 파일은 직접 URL로 접근 가능하며 저장 실패 시 파일 확인이 필요할 수 있습니다."))return;
    const photoChanged=Boolean(personPhoto.file)||personPhoto.url!==personPhoto.original;
    buttonBusy(save,true);lockForm("people",true);
    let attemptedPath="",uploadedUrl="",committed=false;
    const snapshot=personSnapshot?{...personSnapshot}:null;
    try{
      if(photoChanged){
        const probe=await client().from("cms_people").select("photo_url").limit(1);if(!active())return;
        if(probe.error){if(missingPhotoColumn(probe.error))throw Error("DB에 사진 칸이 아직 없어요. 소유자가 sql/sfc-people-photo-candidate.sql 을 적용한 뒤 다시 저장하세요. 사진 없이 저장하려면 '사진 빼기'를 누르세요.");throw probe.error;}
      }
      if(personPhoto.file){
        const prepared=await preparePortrait(personPhoto.file);if(!active())return;
        uploadedUrl=await util().upload(prepared,"image",path=>{recordMedia(path);attemptedPath=path;},"people");if(!active())return;
        if(!photoPath(uploadedUrl))throw Error("사진 공개 주소를 확인하지 못했습니다.");
      }
      const nextUrl=uploadedUrl||personPhoto.url;
      if(nextUrl!==personPhoto.original)payload.photo_url=nextUrl||null;
      const replaced=nextUrl!==personPhoto.original?personPhoto.original:"";
      const oldPath=photoPath(replaced);if(oldPath)recordMedia(oldPath);
      let result;
      personWriteReview=true;personRefreshRequired=true;
      if(id)result=await personCAS(client().from("cms_people").update(payload).eq("id",id),snapshot,photoChanged).select("id").maybeSingle();
      else result=await client().from("cms_people").insert(payload).select("id").maybeSingle();
      if(!active())return;if(result.error)throw result.error;
      if(!result.data?.id||(id&&result.data.id!==id)){
        // A confirmed zero-row mutation can safely attempt cleanup of the new unique file.
        if(id&&!result.data&&uploadedUrl)await removePhotoFile(uploadedUrl,active);
        throw Error("저장 충돌: 반영된 행을 확인하지 못했습니다. 입력은 유지됩니다. 내용을 복사한 뒤 새로고침하고 목록에서 최신 항목을 열어 변경 사항을 다시 반영하세요.");
      }
      committed=true;if(attemptedPath)recordMedia(attemptedPath,false);
      const photoRemoved=await removePhotoFile(replaced,active);if(!active())return;
      await loadPeople();if(!active())return;clearPerson(true);
      toast(photoRemoved?"People 정보가 저장되었습니다.":"저장했지만 이전 사진 파일("+(photoPath(replaced)||"외부/이전 경로")+")은 지우지 못했어요. 참조·Storage 상태를 확인하고 참조가 없을 때만 정리하세요.",!photoRemoved);
    }catch(e){if(active())toast((committed?"DB 저장됨 · 후속 확인 필요: ":"저장 실패 또는 확인 불가: ")+e.message+(attemptedPath?" · 파일 확인 기록: "+attemptedPath:""),true);}
    finally{if(active()){showMediaRecords();lockForm("people",false);buttonBusy(save,false);}}
  });
  function clearSession(force=false){
    if(!force&&!allowDiscard("sessions"))return;
    $("sessionId").value="";$("sessionWeek").value="";$("sessionTitle").value="";
    $("sessionSummary").value="";$("sessionDetail").value="";$("sessionStage").value="foundation";
    $("sessionOrder").value="0";$("sessionVisible").checked=true;
    dirtyForms.sessions=false;previewSession();
  }
  function editSession(s){
    if(!allowDiscard("sessions"))return;
    $("sessionId").value=s.id;$("sessionWeek").value=s.week_label;
    $("sessionTitle").value=s.title;$("sessionSummary").value=s.summary||"";
    $("sessionDetail").value=s.detail||"";$("sessionStage").value=s.stage;
    $("sessionOrder").value=String(s.sort_order||0);$("sessionVisible").checked=s.visible;
    dirtyForms.sessions=false;previewSession();
  }
  function renderSessions(){
    const list=$("sessionsList");list.replaceChildren();
    const query=textVal("sessionSearch").toLocaleLowerCase("ko-KR"),visibility=$("sessionVisibility").value,stage=$("sessionFilterStage").value;
    const filtered=state.sessions.filter(s=>matchesVisibility(visibility,s)&&(!stage||s.stage===stage)&&matchesText(query,[s.week_label,s.title,s.summary]));
    $("sessionSummaryCount").textContent=filterSummary(state.sessions,filtered);
    if(!filtered.length)list.append(n("p","sidebar-empty",state.sessions.length?"검색 조건에 맞는 교육과정이 없습니다.":"아직 등록된 교육과정이 없어요. 이전 기획안은 샘플로 남아 있어요."));
    for(const s of filtered.sort(stableOrder)){
      const row=n("div","studio-record"),info=n("div","");
      info.append(n("strong","",s.week_label+" · "+s.title),
        n("small","",s.stage+" / "+(s.visible?"공개":"비공개")));
      const controls=n("div","studio-record-actions");
      const edit=n("button","","편집");edit.type="button";edit.addEventListener("click",()=>editSession(s));
      const del=n("button","","삭제");del.type="button";del.addEventListener("click",async()=>{
        const active=session();if(!active()||!allowDiscard("sessions")||!confirm(s.title+" 과정을 삭제할까요?"))return;
        del.disabled=true;lockForm("sessions",true);
        try{
          const {error}=await client().from("cms_sessions").delete().eq("id",s.id);
          if(!active())return;if(error)throw error;
          await loadSessions();if(!active())return;clearSession(true);
          toast("교육과정을 삭제했습니다.");
        }catch(error){if(active())toast("삭제 실패: "+(error.message||error),true);}
        finally{if(active()){lockForm("sessions",false);del.disabled=false;}}
      });
      controls.append(edit,del);row.append(info,controls);list.append(row);
    }
  }
  async function loadSessions(){const active=session();if(!active())return;const rows=await queryAll("cms_sessions");if(!active())return;state.sessions=rows;renderSessions();previewSession();}
  $("newSession").addEventListener("click",()=>clearSession());
  $("sessionForm").addEventListener("submit",async event=>{
    event.preventDefault();const active=session();if(!active()||busyForms.sessions)return;
    const save=event.currentTarget.querySelector('button[type="submit"]');
    const id=textVal("sessionId");
    const payload={week_label:textVal("sessionWeek"),title:textVal("sessionTitle"),
      summary:textVal("sessionSummary"),detail:textVal("sessionDetail"),
      stage:$("sessionStage").value,sort_order:orderValue("sessionOrder"),
      visible:$("sessionVisible").checked};
    if(!payload.week_label||!payload.title||payload.week_label.length>20||payload.title.length>150||payload.summary.length>500||payload.detail.length>2500||!["foundation","application","research"].includes(payload.stage)||!validateOrder(payload.sort_order))return toast("주차·제목·글자 수·표시 순서를 확인하세요.",true);
    buttonBusy(save,true);lockForm("sessions",true);
    try{
      const result=id
        ? await client().from("cms_sessions").update(payload).eq("id",id)
        : await client().from("cms_sessions").insert(payload);
      if(!active())return;if(result.error)throw result.error;
      await loadSessions();if(!active())return;clearSession(true);toast("Activities 프로그램이 저장되었습니다.");
    }catch(e){if(active())toast("저장 실패: "+e.message,true);}
    finally{if(active()){lockForm("sessions",false);buttonBusy(save,false);}}
  });
  $("peopleSearch").addEventListener("input",renderPeople);$("peopleVisibility").addEventListener("change",renderPeople);
  $("sessionSearch").addEventListener("input",renderSessions);["sessionVisibility","sessionFilterStage"].forEach(id=>$(id).addEventListener("change",renderSessions));
  async function loadAdmins(){
    const active=session();if(!active())return;
    const {data,error}=await client().from("cms_admins").select("user_id,email,created_at").order("created_at",{ascending:true});
    if(!active())return;if(error)throw error;
    state.admins=data||[];renderAdmins();
  }
  function renderAdmins(){
    const list=$("memberList");list.replaceChildren();
    $("superadminCount").textContent=state.admins.length+" / 3";
    $("memberAddButton").disabled=state.admins.length>=3;
    $("memberCapacityNote").textContent=state.admins.length>=3?"관리자 정원이 찼습니다. 기존 권한을 해제한 뒤 추가할 수 있습니다.":"남은 운영 관리자 자리: "+(3-state.admins.length)+"명 · 개발자는 별도";
    for(const a of state.admins){
      const isSelf=util().getUser()?.id===a.user_id;
      const reasons=[isSelf&&"본인 해제 불가",state.admins.length<=1&&"마지막 1명 보호"].filter(Boolean);
      const row=n("div","studio-member-row"),info=n("div","studio-member-identity");
      info.append(n("strong","",(a.email||a.user_id)+(isSelf?" · 현재 계정":"")),
        n("small","",[cms.dateText(a.created_at)+" 등록",...reasons].join(" · ")));
      const btn=n("button","","권한 해제");btn.type="button";btn.className="secondary";
      btn.disabled=reasons.length>0;
      btn.addEventListener("click",async()=>{
        const active=session();if(!active()||!confirm(a.email+" 계정의 SFC 운영 권한을 해제할까요?"))return;
        btn.disabled=true;
        try{
          const {data,error}=await client().from("cms_admins").delete().eq("user_id",a.user_id).select("user_id").maybeSingle();
          if(!active())return;
          if(error)throw error;
          const removed=data?.user_id===a.user_id;
          await loadAdmins();
          if(!active())return;
          if(!removed)toast("권한 해제 충돌 · 삭제된 행이 없어 목록을 다시 조회했습니다. 현재 권한을 확인하세요.",true);
          else toast("최고관리자 권한을 해제했습니다. 기존 Supabase Auth 계정은 유지됩니다.");
        }catch{
          if(active())toast("권한 해제 결과를 확인할 수 없습니다. 계정 관리 탭을 다시 열어 최신 목록을 확인하세요.",true);
        }finally{if(active())btn.disabled=false;}
      });
      row.append(info,btn);list.append(row);
    }
    if(!state.admins.length)list.append(n("p","sidebar-empty","최초 최고관리자 계정 등록이 필요합니다."));
  }
  $("memberAddForm").addEventListener("submit",async event=>{
    event.preventDefault();const active=session();if(!active()||$("memberAddButton").disabled)return;
    if(state.admins.length>=3)return toast("최고관리자는 최대 3명입니다. 다른 관리자의 로그인 가능 여부를 확인한 뒤 교체할 전임자를 해제하고 후임자를 추가하세요.",true);
    const email=textVal("memberEmail").toLowerCase();
    if(!util().getUser())return;
    if(state.admins.some(a=>String(a.email||"").toLowerCase()===email))return toast("이미 등록된 운영 관리자입니다.",true);
    if(util().getRole()==="developer"&&email===String(util().getUser()?.email||"").toLowerCase())return toast("개발자는 운영 관리자 정원과 별도입니다.",true);
    const button=$("memberAddButton");buttonBusy(button,true);
    try{
      const {error}=await client().from("cms_admins").insert({email});
      if(!active())return;if(error)throw error;
      $("memberEmail").value="";await loadAdmins();if(!active())return;
      toast("최고관리자가 추가되었습니다. 해당 계정은 다음 로그인부터 관리할 수 있습니다.");
    }catch(e){
      if(!active())return;
      const reason=e.message||"";
      const hint=reason.includes("최대 3명")?"운영 관리자 정원 3명이 찼습니다. 최신 목록과 인수인계 순서를 확인하세요.":
        reason.includes("개발자")?"개발자 계정은 운영 관리자로 중복 등록할 수 없습니다. 다른 계정을 선택하세요.":
        reason.includes("Auth")?"Auth 계정이 없거나 이메일 인증이 완료되지 않았습니다. 등록과 인증을 먼저 확인하세요.":
        e.code==="23505"?"이미 등록된 운영 관리자입니다. 최신 목록을 확인하세요.":
        "계정 관리 탭을 다시 열어 현재 권한과 등록 여부를 확인하세요.";
      toast("추가 실패 · "+hint,true);
    }
    finally{if(active())buttonBusy(button,state.admins.length>=3);}
  });
  async function readBackupTable(table,active){
    const rows=[];
    for(let start=0;start<10000;start+=1000){
      if(!active())throw Error("세션 변경");
      const {data,error}=await client().from(table).select("*").order(table==="cms_site_settings"?"key":table==="cms_admins"?"user_id":"id").range(start,start+999);
      if(!active())throw Error("세션 변경");if(error)throw error;
      rows.push(...(data||[]));
      if((data||[]).length<1000)return rows;
    }
    throw Error(table+" 데이터가 10,000행을 초과합니다. 불완전한 백업 방지를 위해 중단했어요.");
  }
  $("exportData").addEventListener("click",async()=>{
    const active=session();if(!active())return;
    const button=$("exportData");buttonBusy(button,true);
    try{
      const tables=["cms_posts","cms_post_revisions","cms_site_settings","cms_people","cms_sessions","cms_admins"];
      const data={};
      for(const table of tables)data[table]=await readBackupTable(table,active);
      if(!active())return;
      const sealed=await window.SFC_BACKUP.seal(data);if(!active())return;
      const json=JSON.stringify(sealed,null,2);
      if(new TextEncoder().encode(json).length>window.SFC_BACKUP.maxBytes)throw Error("백업 20MiB 한도를 초과했습니다.");
      const blob=new Blob([json],{type:"application/json;charset=utf-8"});
      const url=URL.createObjectURL(blob);
      const link=document.createElement("a");
      link.href=url;link.download="sfc-content-backup-"+new Date().toISOString().slice(0,10)+".json";
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),10_000);
      toast("데이터 백업 파일이 준비됐습니다. 관리자 전용 안전한 위치에 보관하세요.");
    }catch(e){if(active())toast("백업 실패: "+(e.message||e),true);}
    finally{if(active())buttonBusy(button,false);}
  });
  let backupSequence=0;
  function clearInspection(){backupSequence++;$("backupInspection").replaceChildren();$("inspectBackup").disabled=false;}
  $("inspectBackupFile").addEventListener("change",clearInspection);
  $("inspectBackup").addEventListener("click",async()=>{
    const active=session(),file=$("inspectBackupFile").files[0];if(!active()||$("inspectBackup").disabled)return;
    clearInspection();const seq=backupSequence;
    const valid=()=>active()&&seq===backupSequence;
    if(!file||file.size>window.SFC_BACKUP.maxBytes){$("backupInspection").textContent="20MiB 이하의 백업 JSON을 선택하세요.";return;}
    $("inspectBackup").disabled=true;$("backupInspection").textContent="이 기기에서 검사 중";
    try{
      const result=await window.SFC_BACKUP.inspect(await file.text());if(!valid())return;
      const host=$("backupInspection");host.replaceChildren(n("p","",result.ok?"형식 검사 통과 · 실제 복원 검증 아님":"백업 형식 검사 실패"),n("p","","체크섬: "+result.checksum));
      for(const [table,count] of Object.entries(result.counts))host.append(n("p","",table+" · "+count+"행"));
      for(const msg of result.errors)host.append(n("p","","오류: "+msg));
      for(const msg of result.warnings)host.append(n("p","","경고: "+msg));
    }catch(_){if(valid())$("backupInspection").textContent="백업 파일을 읽거나 검사하지 못했습니다.";}
    finally{if(valid())$("inspectBackup").disabled=false;}
  });
  let diagnosticSequence=0,lastDiagnostic=null;
  async function readRelease(){
    if(document.getElementById("previewSwitch"))return {build:"MOCK ONLY",baseline_sha:null};
    try{
      const response=await fetch(new URL("docs/STATUS.md",location.href),{cache:"no-store",credentials:"same-origin",signal:AbortSignal.timeout(4000)});
      if(!response.ok)throw Error("release unavailable");
      const match=(await response.text()).match(/^-\s+\*\*확인된 운영 배포:\*\*\s+\*\*(v\d+\.\d+\.\d+)\*\*\s+·\s+기능 기준 main\s+\x60([a-f0-9]{7,40})\x60/m);
      if(!match)throw Error("release unavailable");
      return {build:match[1],baseline_sha:match[2]};
    }catch(_){return {build:null,baseline_sha:null};}
  }
  async function developerDiagnostic(){
    if(util().getRole()!=="developer")return;
    const started=++diagnosticSequence,owner=util().getUser()?.id;
    const active=()=>started===diagnosticSequence&&util().getRole()==="developer"&&util().getUser()?.id===owner;
    lastDiagnostic=null;$("devExport").disabled=true;$("devConnection").textContent="조회 중";$("devRefresh").disabled=true;
    $("devCounts").querySelectorAll("dd").forEach(e=>e.textContent="—");
    $("devRelease").textContent="확인 중";
    $("devReleaseBasis").textContent="운영 현황 조회 중";
    const release=await readRelease();if(!active())return;
    $("devRelease").textContent=release.build||"버전 확인 불가";
    $("devReleaseBasis").textContent=release.baseline_sha?"기능 기준 "+release.baseline_sha+" · STATUS.md 기준, 현재 페이지의 정확한 배포 SHA는 미확인":release.build==="MOCK ONLY"?"검토용 미리보기 · 실제 배포 정보 없음":"운영 현황 문서를 확인할 수 없습니다. 배포 기록 링크를 참고하세요.";
    try{
      const queries=[client().from("cms_posts").select("id",{count:"exact",head:true}),client().from("cms_posts").select("id",{count:"exact",head:true}).eq("status","draft"),client().from("cms_admins").select("user_id",{count:"exact",head:true}),client().from("cms_people").select("id",{count:"exact",head:true}),client().from("cms_sessions").select("id",{count:"exact",head:true}),client().from("cms_site_settings").select("key",{count:"exact",head:true})];
      const results=await Promise.all(queries);
      if(!active())return;
      if(results.some(v=>v.error||typeof v.count!=="number")){const error=Error("일부 조회 요청이 실패했습니다.");error.failed=results.map((v,i)=>v.error||typeof v.count!=="number"?i:-1).filter(i=>i>=0);throw error;}
      const values=[results[0].count,results[1].count,results[2].count+" / 3",results[3].count+" / "+results[4].count,results[5].count];
      $("devCounts").querySelectorAll("dd").forEach((e,i)=>e.textContent=String(values[i]));
      $("devConnection").textContent="조회 성공";
      $("devAuth").textContent="현재 세션: Developer · 서버 회원 조회 확인";
      lastDiagnostic={format:"sfc-diagnostic-v1",checked_at:new Date().toISOString(),role:"developer",...release,deployed_sha:null,query_status:"success",counts:{all_posts:results[0].count,draft_status:results[1].count,operational_admins:results[2].count,people:results[3].count,activities:results[4].count,settings:results[5].count}};$("devExport").disabled=false;
    }catch(e){if(active()){$("devConnection").textContent="조회 실패";$("devAuth").textContent="조회 상태를 확인할 수 없습니다." + (e.failed?" · 실패 요청 "+e.failed.length+"건":"");lastDiagnostic={format:"sfc-diagnostic-v1",checked_at:new Date().toISOString(),role:"developer",...release,deployed_sha:null,query_status:"failed",failed_queries:e.failed||null};$("devExport").disabled=false;}}
    finally{if(active()){$("devRefresh").disabled=false;$("devChecked").textContent="최근 진단: "+new Date().toLocaleString("ko-KR");}}
  }
  $("devRefresh").addEventListener("click",developerDiagnostic);
  $("devExport").addEventListener("click",()=>{
    if(util().getRole()!=="developer"||!lastDiagnostic)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(lastDiagnostic,null,2)],{type:"application/json"}));
    const link=document.createElement("a");link.href=url;link.download="sfc-diagnostic-"+new Date().toISOString().slice(0,10)+".json";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  $("devGoAccounts").addEventListener("click",()=>{if(util().getRole()==="developer")util().showPane("access");});
  let usageSequence=0,usageBusy=false,usageController=null;
  const DONUT_CIRC=2*Math.PI*44;
  const USAGE_TIMEOUT_MS=15_000,USAGE_TOTAL_MS=45_000;
  // One deadline for all pages. PostgREST accepts AbortSignal; Storage may not.
  function usageRequest(signal,deadline,build){
    return new Promise((resolve,reject)=>{
      const ms=Math.min(USAGE_TIMEOUT_MS,deadline-Date.now());
      if(signal.aborted||ms<=0)throw Error("조회 시간 초과");
      const controller=new AbortController();
      const cleanup=()=>{clearTimeout(timer);signal.removeEventListener("abort",stop);};
      const stop=()=>{cleanup();controller.abort();reject(Error("조회 시간 초과"));};
      const timer=setTimeout(stop,ms);
      signal.addEventListener("abort",stop,{once:true});
      Promise.resolve().then(()=>{
        if(controller.signal.aborted||Date.now()>=deadline)throw Error("조회 중단");
        const query=build();
        return query?.abortSignal?query.abortSignal(controller.signal):query;
      }).then(resolve,reject).finally(cleanup);
    });
  }
  async function listStorageFiles(active,pageSize=100){
    const storage=client().storage?.from?.("sfc-media");
    const MAX_DEPTH=4,MAX_FOLDERS=20,MAX_FILES=2000,MAX_REQUESTS=50;
    const queue=[""],seen=new Set(),ids=new Set(),files=[],reasons=new Set();
    let folders=0,requests=0,missingSizeCount=0,error=null;
    scan: while(queue.length){
      if(folders>=MAX_FOLDERS){reasons.add("폴더 탐색 상한(20개) 도달");break;}
      const prefix=queue.shift();folders++;
      for(let offset=0;;offset+=pageSize){
        if(!active()){reasons.add("조회 중단");break scan;}
        if(requests>=MAX_REQUESTS){reasons.add("목록 요청 상한(50회) 도달");break scan;}
        requests++;
        let res;
        try{
          res=await active.request(()=>storage.list(prefix,{limit:pageSize,offset,sortBy:{column:"name",order:"asc"}}));
        }catch{error="Storage 조회 실패 또는 시간 초과";break scan;}
        const batch=res?.data;
        if(res?.error||!Array.isArray(batch)||batch.length>pageSize){error="Storage 목록 조회 실패 또는 응답 오류";break scan;}
        for(const item of batch){
          if(typeof item?.name!=="string"||!item.name.trim()||item.name.includes("/")||[".",".."].includes(item.name)){
            error="객체 이름 오류";break scan;
          }
          const full=prefix?prefix+"/"+item.name:item.name;
          if(seen.has(full)){reasons.add("목록 중복");break scan;}
          seen.add(full);
          if(item.id===null&&item.metadata===null){
            if(full.split("/").length>MAX_DEPTH)reasons.add("하위 깊이 상한(4) 도달");
            else queue.push(full);
            continue;
          }
          if(typeof item.id!=="string"||!item.id.trim()){error="객체 식별자 오류";break scan;}
          if(ids.has(item.id)){reasons.add("객체 중복");break scan;}
          ids.add(item.id);
          const size=window.SFC_USAGE.parseByteCount(item.metadata?.size);
          if(size===null)missingSizeCount++;
          files.push({path:full,size});
          if(files.length===MAX_FILES&&(batch.length===pageSize||item!==batch.at(-1)||queue.length)){
            reasons.add("파일 수 상한(2000개) 도달");break scan;
          }
        }
        if(batch.length<pageSize)break;
      }
    }
    return {files,complete:!error&&!reasons.size&&!missingSizeCount,truncatedReasons:[...reasons],missingSizeCount,error,requests,folders};
  }
  async function readRefRows(table,columns,active,fallbackColumns=null){
    const PAGE=500,MAX_ROWS=2000,rows=[],seen=new Set();
    const key=table==="cms_site_settings"?"key":"id";
    let cols=columns,total=null;
    const failed=reason=>({rows,complete:false,error:table+" "+reason});
    while(active()&&rows.length<MAX_ROWS){
      let res;
      try{
        res=await active.request(()=>client().from(table).select(cols,{count:"exact"})
          .order(key,{ascending:true}).range(rows.length,rows.length+PAGE-1));
      }catch{return failed("조회 실패 또는 시간 초과");}
      if(!rows.length&&fallbackColumns&&cols===columns&&missingPhotoColumn(res?.error)&&
        (res.error.code==="42703"?/column (?:cms_people\.)?"?photo_url"? does not exist/i:
          /could not find the 'photo_url' column of 'cms_people' in the schema cache/i).test(res.error.message)){
        cols=fallbackColumns;continue;
      }
      if(res?.error)return failed("조회 실패");
      const batch=res?.data,count=res?.count;
      if(!Array.isArray(batch)||!Number.isSafeInteger(count)||count<0||batch.length>PAGE||
        (total!==null&&total!==count)||rows.length+batch.length>count)return failed("응답 또는 행 수 불일치");
      total=count;
      const fields=cols.split(",");
      for(const row of batch){
        const id=row?.[key];
        if(!(typeof id==="string"&&id.trim()||Number.isSafeInteger(id))||seen.has(String(id))||
          fields.some(k=>!Object.hasOwn(row,k))||
          (table==="cms_post_revisions"&&(!row.snapshot||typeof row.snapshot!=="object"||Array.isArray(row.snapshot)))||
          (table==="cms_site_settings"&&(!row.value||typeof row.value!=="object"))||
          ["body","attachment_url","cover_url","photo_url"].some(k=>row[k]!=null&&typeof row[k]!=="string"))
          return failed("행 누락·중복 또는 형식 오류");
        seen.add(String(id));rows.push(row);
      }
      if(rows.length===count)return {rows,complete:true,legacy:cols!==columns};
      if(batch.length<PAGE)return failed("페이지 누락");
    }
    return {rows,complete:false,truncated:true};
  }
  function setDonut(prefix,displayCenter,arcPercent,level,levelLabel){
    const card=$(prefix+"Card"),arc=$(prefix+"Arc"),pct=$(prefix+"Percent"),lvl=$(prefix+"Level");
    if(!card||!arc)return;
    card.dataset.level=level;
    const offset=DONUT_CIRC*(1-Math.min(100,Math.max(0,arcPercent))/100);
    arc.style.strokeDashoffset=offset.toFixed(2);
    pct.textContent=displayCenter;
    lvl.textContent=levelLabel;
    const svg=card.querySelector(".usage-donut");
    if(svg)svg.setAttribute("aria-label",(prefix==="storageUsage"?"파일 스토리지":"데이터베이스")+" 사용량 "+displayCenter+" ("+levelLabel+")");
  }
  function resetUsageMonitor(){
    usageSequence++;usageBusy=false;usageController?.abort();usageController=null;
    if(!$("usageMonitor"))return;
    $("usageMonitor").removeAttribute("data-checked");
    $("usageRefresh").disabled=false;
    $("usageCheckedAt").textContent="미측정 · [용량 조회 · 새로고침] 버튼을 누르면 현재 세션에서 읽기 전용으로 집계합니다.";
    setDonut("storageUsage","—",0,"unmeasured","미측정");
    setDonut("dbUsage","—",0,"unmeasured","미측정");
    $("storageUsageMode").textContent="미측정";
    $("storageUsageFigures").textContent="— / 1.00 GB (10진 기준)";
    $("storageUsageRemaining").textContent="남은 공간: 조회 후 표시";
    $("storageUsageSub").textContent="sfc-media 현재 객체 스냅샷 (조직·청구기간 평균과 별도)";
    $("storageUsageChips").replaceChildren();
    $("dbUsageMode").textContent="미측정";
    $("dbUsageFigures").textContent="— / 500.0 MB (10진 기준)";
    $("dbUsageRemaining").textContent="남은 공간: 조회 후 표시";
    $("dbUsageSub").textContent="PostgreSQL 클러스터 합계 RPC 기준 (미적용 시 미측정 표시)";
    $("usageRecommendations").replaceChildren();
    $("usageAlertBanner").hidden=true;
    $("usageAlertText").textContent="";
  }
  function renderUsageSummary(summary){
    const api=window.SFC_USAGE;
    const st=summary.storage,db=summary.db;
    setDonut("storageUsage",st.displayCenter,st.arcPercent,st.level,st.levelLabel);
    $("storageUsageMode").textContent=st.state==="complete"?"버킷 스냅샷":(st.state==="partial"?"부분 집계":"확인 불가");
    $("storageUsageFigures").textContent=st.state==="error"
      ?"확인 불가 / "+api.formatBytes(st.limitBytes)+" (10진 기준)"
      :(st.state==="partial"?(st.level==="partial"?"확정 불가":"최소 "+st.bytes.toLocaleString("ko-KR")+" B"):api.formatBytes(st.bytes))+" / "+api.formatBytes(st.limitBytes)+" (10진 기준)";
    $("storageUsageRemaining").textContent=st.remainingBytes!==null
      ?"남은 공간: "+api.formatBytes(st.remainingBytes)
      :(st.state==="partial"?"남은 공간: 부분 집계로 확정 불가":"남은 공간: 확인 불가");
    $("storageUsageSub").textContent=st.issues.length
      ?"제한·오류: "+st.issues.join(" · ")+" · "+st.scopeNote
      :"총 "+st.fileCount+"개 파일 · "+st.scopeNote;
    const chips=$("storageUsageChips");chips.replaceChildren();
    const b=st.breakdown;
    if(b.activeCount)chips.append(n("span","usage-chip","현재 참조 "+b.activeCount+"개 · "+api.formatBytes(b.activeBytes)));
    if(b.revisionCount)chips.append(n("span","usage-chip","수정 이력 보존 "+b.revisionCount+"개 · "+api.formatBytes(b.revisionBytes)));
    if(b.trashedCount)chips.append(n("span","usage-chip is-warn","휴지통 참조 "+b.trashedCount+"개 · "+api.formatBytes(b.trashedBytes)));
    if(b.unreferencedCount)chips.append(n("span","usage-chip is-warn","확인된 참조 없음 "+b.unreferencedCount+"개 · "+api.formatBytes(b.unreferencedBytes)));
    if(b.unknownCount)chips.append(n("span","usage-chip is-warn","참조 불명 "+b.unknownCount+"개 · "+api.formatBytes(b.unknownBytes)));

    setDonut("dbUsage",db.displayCenter,db.arcPercent,db.level,db.levelLabel);
    $("dbUsageMode").textContent=db.modeLabel;
    $("dbUsageFigures").textContent=db.status==="actual"
      ?api.formatBytes(db.bytes)+" / "+api.formatBytes(db.limitBytes)+" (10진 기준)"
      :"미측정 / "+api.formatBytes(db.limitBytes)+" (10진 기준)";
    $("dbUsageRemaining").textContent=db.remainingBytes!==null
      ?"남은 공간: "+api.formatBytes(db.remainingBytes)
      :(db.contentEstimateBytes!==null?"보조 참고 · 조회된 CMS 콘텐츠 직렬화 "+api.formatBytes(db.contentEstimateBytes)+" (DB 전체 크기 아님)":"남은 공간: 공식 Supabase Usage에서 확인");
    $("dbUsageSub").textContent=(db.error?"오류: "+db.error+" · ":"")+db.scopeNote;

    const recHost=$("usageRecommendations");recHost.replaceChildren();
    const badgeLabel={high:"정리 검토",medium:"검토 후보",info:"운영 안내"};
    for(const rec of summary.recommendations){
      const box=n("div","usage-rec");box.dataset.severity=rec.severity;
      const head=n("div","usage-rec-head");
      head.append(n("span","usage-rec-badge",badgeLabel[rec.severity]||"안내"),n("strong","",rec.title));
      box.append(head,n("p","",rec.detail));
      if(rec.items?.length){
        const ul=n("ul","");
        for(const item of rec.items)ul.append(n("li","",item.title+(item.detail?" ("+item.detail+")":"")));
        box.append(ul);
      }
      recHost.append(box);
    }
    $("usageMonitor").dataset.checked=summary.checkedAt;
    $("usageCheckedAt").textContent="최근 확인: "+new Date(summary.checkedAt).toLocaleString("ko-KR")+" · 무료 플랜 기준(Storage 1 GB / DB 500 MB, 10진 기준)";
    $("usageAlertBanner").hidden=!summary.bannerNeeded;
    $("usageAlertText").textContent=summary.bannerMessage;
  }
  async function loadUsageMonitor(){
    const api=window.SFC_USAGE;
    if(!api||!$("usageMonitor")||usageBusy)return;
    const active=session(),owner=util().getUser()?.id,role=util().getRole();
    if(!active()||!["admin","developer"].includes(role))return;
    const btn=$("usageRefresh"),previous=$("usageMonitor").hasAttribute("data-checked");
    resetUsageMonitor(); // No earlier gauge, warning or cleanup advice survives a refresh.
    const seq=usageSequence,started=Date.now(),controller=new AbortController();
    usageController=controller;usageBusy=true;btn.disabled=true;
    const still=()=>active()&&seq===usageSequence&&role===util().getRole();
    still.request=build=>usageRequest(controller.signal,started+USAGE_TOTAL_MS,build);
    async function verifyAccess(){
      const table=role==="developer"?"cms_developers":"cms_admins";
      const result=await still.request(()=>client().from(table).select("user_id").eq("user_id",owner).maybeSingle());
      if(result?.error||result?.data?.user_id!==owner)throw Error("권한 확인 불가");
    }
    $("usageCheckedAt").textContent="읽기 전용 사용량 집계 중…";
    try{
      await verifyAccess();
      if(!still())return;
      const rpcPromise=typeof client().rpc==="function"
        ?still.request(()=>client().rpc("sfc_db_usage_bytes")).catch(()=>({error:{code:"TIMEOUT"}}))
        :Promise.resolve({error:{code:"UNSUPPORTED"}});
      const [rpcRes,storageRes,postsRes,revsRes,peopleRes,settingsRes]=await Promise.all([
        rpcPromise,
        listStorageFiles(still),
        readRefRows("cms_posts","id,kind,status,title,attachment_url,cover_url,body,published_at,scheduled_at,deleted_at",still),
        readRefRows("cms_post_revisions","id,snapshot",still),
        readRefRows("cms_people","id,photo_url",still,"id"),
        readRefRows("cms_site_settings","key,value",still)
      ]);
      if(!still())return;
      await verifyAccess();
      if(!still())return;
      let dbStatus="unmeasured",dbActualBytes=null,dbError=null;
      const rpcCode=String(rpcRes?.error?.code||"");
      if(!rpcRes?.error){
        const parsed=api.parseByteCount(rpcRes?.data);
        if(parsed!==null){dbStatus="actual";dbActualBytes=parsed;}
        else{dbStatus="error";dbError="RPC 응답 형식이 올바르지 않습니다.";}
      }else if(rpcCode==="PGRST202"||rpcCode==="42883"||rpcCode==="UNSUPPORTED"){
        dbStatus="unmeasured";
      }else if(rpcCode==="42501"||/permission|denied|superadmin/i.test(String(rpcRes.error.message||""))){
        dbStatus="error";dbError="권한 거부";
      }else{
        dbStatus="error";dbError="RPC 조회 오류 또는 시간 초과";
      }

      const refsIssues=[];
      for(const [label,r] of [["게시글",postsRes],["수정 이력",revsRes],["운영진",peopleRes],["사이트 설정",settingsRes]]){
        if(r.error)refsIssues.push(r.error);
        else if(r.truncated)refsIssues.push(label+" 조회 상한(2,000행) 도달");
      }
      const refsComplete=[postsRes,revsRes,peopleRes,settingsRes].every(r=>r.complete===true)&&dbError!=="권한 거부";
      if(dbError==="권한 거부")refsIssues.push("RPC 권한 확인 불가");
      const dbContentEstimateBytes=(dbStatus!=="actual"&&refsComplete)
        ?api.estimateJsonBytes({cms_posts:postsRes.rows,cms_post_revisions:revsRes.rows,cms_people:peopleRes.rows,cms_site_settings:settingsRes.rows})
        :null;


      const summary=api.classifyUsage({
        projectUrl:window.SFC_CMS_CONFIG?.url||"",
        files:storageRes.files,
        storageComplete:storageRes.complete,
        storageTruncatedReasons:storageRes.truncatedReasons,
        storageMissingSizeCount:storageRes.missingSizeCount,
        storageError:storageRes.error,
        posts:postsRes.rows,
        revisions:revsRes.rows,
        people:peopleRes.rows,
        settings:settingsRes.rows,
        refsComplete,refsIssues,
        dbStatus,dbActualBytes,dbError,dbContentEstimateBytes,
        tableCounts:{cms_posts:postsRes.rows.length,cms_post_revisions:revsRes.rows.length,cms_people:peopleRes.rows.length,cms_site_settings:settingsRes.rows.length}
      });
      if(Date.now()-started>=USAGE_TOTAL_MS)throw Error("전체 시간 초과");
      renderUsageSummary(summary);
      const counts=summary.db.tableCounts;
      $("usageCheckedAt").textContent+=" · Storage "+storageRes.requests+"회 / "+storageRes.folders+"폴더 · 참조 "+
        (summary.refsComplete?"조회 완료":"불완전")+" (게시글 "+counts.cms_posts+", 이력 "+counts.cms_post_revisions+
        ", 운영진 "+counts.cms_people+(peopleRes.legacy?" 사진 열 없음":"")+", 설정 "+counts.cms_site_settings+
        ") · "+new Date(started).toLocaleTimeString("ko-KR")+"부터 별도 요청으로 조회해 그 사이 변경될 수 있습니다.";
    }catch{
      if(!still())return;
      setDonut("storageUsage","—",0,"error","확인 불가");
      setDonut("dbUsage","—",0,"error","확인 불가");
      $("storageUsageMode").textContent=$("dbUsageMode").textContent="확인 불가";
      $("usageRecommendations").replaceChildren();
      $("usageAlertBanner").hidden=true;
      $("usageCheckedAt").textContent="최신 조회 실패 · 권한 또는 조회 시간 제한을 확인하고 다시 조회하세요."+
        (previous?" 오래된 결과와 권고를 지웠습니다.":"");
    }finally{
      if(still()){usageBusy=false;usageController=null;btn.disabled=false;}
    }
  }
  $("usageRefresh")?.addEventListener("click",()=>loadUsageMonitor());
  $("usageAlertOpen")?.addEventListener("click",()=>util().showPane("access"));
  window.addEventListener("sfc:admin-cleared",()=>{
    generation++;diagnosticSequence++;lastDiagnostic=null;for(const id of ["siteLoadState","peopleLoadState","sessionLoadState","recruitLoadState"])$(id).textContent="조회 전";clearInspection();$("inspectBackupFile").value="";
    resetUsageMonitor();
    state.site={};state.recruitment={};state.people=[];state.sessions=[];state.admins=[];
    for(const [key,id] of Object.entries(formIds)){
      settingVersions[key]=null;dirtyForms[key]=false;lockForm(key,false);$(id).reset();
      $(id).querySelectorAll("button[type=submit]").forEach(b=>b.disabled=false);
    }
    settingReadTickets.site++;settingReadTickets.recruitment++;
    fillSite();fillRecruitment();clearPerson(true);clearSession(true);
    for(const id of ["peopleList","sessionsList","memberList"])$(id).replaceChildren();
    for(const id of ["peopleSearch","peopleVisibility","sessionSearch","sessionVisibility","sessionFilterStage","memberEmail"])$(id).value="";
    for(const id of ["peopleSummary","sessionSummaryCount","memberCapacityNote"])$(id).textContent="조회 전";
    $("superadminCount").textContent="— / 3";$("memberAddButton").disabled=false;$("exportData").disabled=false;
    $("devRefresh").disabled=false;$("devExport").disabled=true;
  });
  async function openPane(pane){
    const active=session();if(!active())return;
    const id={site:"siteLoadState",people:"peopleLoadState",sessions:"sessionLoadState",recruitment:"recruitLoadState"}[pane];if(id)$(id).textContent="조회 중";
    try{
      if(pane==="site"||pane==="recruitment")await fetchSettings(pane);
      if(pane==="people")await loadPeople();
      if(pane==="sessions")await loadSessions();
      if(pane==="access")await loadAdmins();
      if(pane==="developer")await developerDiagnostic();
      if(active()&&id)$(id).textContent=(pane==="people"&&!state.people.length||pane==="sessions"&&!state.sessions.length)?"등록된 자료 없음":"조회 완료 · 미저장 입력은 유지";
    }catch(e){if(active()){if(id)$(id).textContent="조회 실패 · 기존 화면의 정보가 최신이 아닐 수 있습니다.";toast("데이터를 불러오지 못했습니다: "+(e.message||e),true);}}
  }
  window.SFC_STUDIO_FORMS=Object.freeze({hasUnsaved:()=>Object.values(dirtyForms).some(Boolean),hasPendingWrite:()=>Object.values(busyForms).some(Boolean)});
  window.addEventListener("sfc:pane",e=>openPane(e.detail.pane));
})();
