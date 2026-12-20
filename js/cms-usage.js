"use strict";
/* Free-tier capacity calculator and read-only retention advisor for SFC Studio.
 * Pure logic only: never mutates database rows or deletes Storage objects. */
(function(root){
  const STORAGE_LIMIT_BYTES=1024*1024*1024; // 1 GiB (Supabase Free Tier Storage)
  const DB_LIMIT_BYTES=500*1024*1024;       // 500 MiB (Supabase Free Tier Database)
  const WARN_RATIO=0.70;
  const DANGER_RATIO=0.85;
  const BANNER_RATIO=0.80;
  const TRASH_AGE_DAYS=30;
  const REPORT_AGE_DAYS=730;                // 24 months
  const LARGE_FILE_BYTES=10*1024*1024;      // 10 MiB
  const MEDIA_MARKER="/storage/v1/object/public/sfc-media/";

  function formatBytes(bytes){
    const n=Number(bytes);
    if(!Number.isFinite(n)||n<=0)return "0 B";
    if(n<1024)return Math.round(n)+" B";
    if(n<1024*1024)return (n/1024).toFixed(1)+" KB";
    if(n<1024*1024*1024)return (n/(1024*1024)).toFixed(1)+" MB";
    return (n/(1024*1024*1024)).toFixed(2)+" GB";
  }

  function extractMediaPath(url){
    if(!url||typeof url!=="string")return "";
    const idx=url.indexOf(MEDIA_MARKER);
    if(idx<0)return "";
    const raw=url.slice(idx+MEDIA_MARKER.length).split(/[?#]/)[0].replace(/^\/+/,"");
    if(!raw)return "";
    try{return decodeURIComponent(raw);}catch{return raw;}
  }

  function levelForRatio(ratio){
    if(ratio>=DANGER_RATIO)return "danger";
    if(ratio>=WARN_RATIO)return "warn";
    return "ok";
  }

  function levelLabel(level){
    return level==="danger"?"위험":level==="warn"?"주의":"정상";
  }

  function daysSince(iso,nowMs){
    if(!iso)return 0;
    const t=Date.parse(iso);
    if(!Number.isFinite(t))return 0;
    return Math.max(0,(nowMs-t)/(86400*1000));
  }

  function estimateJsonBytes(tables){
    let total=0;
    const enc=typeof TextEncoder!=="undefined"?new TextEncoder():null;
    for(const rows of Object.values(tables||{})){
      const str=JSON.stringify(rows||[]);
      total+=enc?enc.encode(str).length:str.length*2;
    }
    return total;
  }

  function classifyUsage({files=[],posts=[],people=[],recruitment=null,dbBytes=0,dbMode="estimated",tableCounts={},storageError=null,now=Date.now()}={}){
    const nowMs=typeof now==="number"?now:Date.parse(now)||Date.now();
    const activePaths=new Map();
    const trashedPaths=new Map();

    const addRef=(map,path,ref)=>{
      if(!path)return;
      if(!map.has(path))map.set(path,[]);
      map.get(path).push(ref);
    };

    for(const post of posts||[]){
      const target=post.deleted_at?trashedPaths:activePaths;
      const label=post.title||"제목 없는 글";
      for(const field of ["attachment_url","cover_url"]){
        const p=extractMediaPath(post[field]);
        if(p)addRef(target,p,{type:"post",id:post.id,title:label,kind:post.kind,field,published_at:post.published_at,deleted_at:post.deleted_at});
      }
    }
    for(const person of people||[]){
      const p=extractMediaPath(person.photo_url);
      if(p)addRef(activePaths,p,{type:"person",id:person.id,title:person.name||"운영진"});
    }
    if(recruitment&&typeof recruitment==="object"){
      for(const field of ["pdf_url","docx_url","application_pdf_url","application_docx_url"]){
        const p=extractMediaPath(recruitment[field]);
        if(p)addRef(activePaths,p,{type:"recruitment",title:"모집 지원서 양식"});
      }
    }

    const fileMap=new Map();
    const breakdown={activeBytes:0,activeCount:0,trashedBytes:0,trashedCount:0,orphanBytes:0,orphanCount:0};
    const orphanFiles=[];
    let storageBytes=0;

    for(const item of files||[]){
      const path=String(item.path||item.name||"").replace(/^\/+/,"");
      const size=Math.max(0,Number(item.size??item.metadata?.size??0)||0);
      if(!path)continue;
      storageBytes+=size;
      fileMap.set(path,{path,size,updated_at:item.updated_at||item.created_at||null});
      if(activePaths.has(path)){
        breakdown.activeBytes+=size;
        breakdown.activeCount++;
      }else if(trashedPaths.has(path)){
        breakdown.trashedBytes+=size;
        breakdown.trashedCount++;
      }else{
        breakdown.orphanBytes+=size;
        breakdown.orphanCount++;
        orphanFiles.push({path,size,updated_at:item.updated_at||item.created_at||null});
      }
    }

    const storageRatio=storageBytes/STORAGE_LIMIT_BYTES;
    const storageLevel=levelForRatio(storageRatio);
    const safeDbBytes=Math.max(0,Number(dbBytes)||0);
    const dbRatio=safeDbBytes/DB_LIMIT_BYTES;
    const dbLevel=levelForRatio(dbRatio);

    const recommendations=[];

    // Priority 1a: Old trashed posts (>= 30 days)
    const oldTrashed=(posts||[]).filter(p=>p.deleted_at&&daysSince(p.deleted_at,nowMs)>=TRASH_AGE_DAYS);
    if(oldTrashed.length){
      let trashBytes=0;
      const items=oldTrashed.map(p=>{
        const att=extractMediaPath(p.attachment_url),cov=extractMediaPath(p.cover_url);
        const sz=(att&&fileMap.get(att)?.size||0)+(cov&&fileMap.get(cov)?.size||0);
        trashBytes+=sz;
        return {title:p.title||"제목 없는 글",detail:Math.floor(daysSince(p.deleted_at,nowMs))+"일 경과"+(sz?" · "+formatBytes(sz):"")};
      });
      recommendations.push({
        code:"trash-old",
        severity:oldTrashed.length>=5||trashBytes>=LARGE_FILE_BYTES?"high":"medium",
        title:"휴지통 30일 이상 방치 글 "+oldTrashed.length+"건 정리 권고",
        detail:"게시글 탭의 [휴지통]에서 필요 없는 글을 영구 삭제하면 불필요한 데이터와 첨부파일을 정리할 수 있습니다.",
        reclaimableBytes:trashBytes,
        items:items.slice(0,5)
      });
    }

    // Priority 1b: Orphan files in sfc-media
    if(orphanFiles.length){
      orphanFiles.sort((a,b)=>b.size-a.size);
      recommendations.push({
        code:"orphan-files",
        severity:breakdown.orphanBytes>=LARGE_FILE_BYTES||storageRatio>=WARN_RATIO?"high":"medium",
        title:"미참조(고아) 파일 "+orphanFiles.length+"개 ("+formatBytes(breakdown.orphanBytes)+") 확인 권고",
        detail:"현재 공개·임시글, 운영진, 모집 양식 어디에서도 참조하지 않는 sfc-media 파일입니다. Supabase Storage에서 확인 후 삭제하면 즉시 용량을 확보할 수 있습니다.",
        reclaimableBytes:breakdown.orphanBytes,
        items:orphanFiles.slice(0,5).map(f=>({title:f.path,detail:formatBytes(f.size)}))
      });
    }

    // Priority 2: Old (>= 24 months) or Large (>= 10 MB) published reports (or top heavy reports when >= 70%)
    const reportCandidates=[];
    for(const p of posts||[]){
      if(p.deleted_at||p.kind!=="research")continue;
      const attPath=extractMediaPath(p.attachment_url);
      const attSize=attPath&&fileMap.get(attPath)?.size||0;
      const ageDays=daysSince(p.published_at||p.updated_at,nowMs);
      if(ageDays>=REPORT_AGE_DAYS||attSize>=LARGE_FILE_BYTES||(storageRatio>=WARN_RATIO&&attSize>=2*1024*1024)){
        const reasons=[];
        if(ageDays>=REPORT_AGE_DAYS)reasons.push(Math.floor(ageDays/365)+"년 이상 경과");
        if(attSize>=LARGE_FILE_BYTES)reasons.push("대용량 PDF "+formatBytes(attSize));
        else if(attSize>0)reasons.push("PDF "+formatBytes(attSize));
        reportCandidates.push({title:p.title||"제목 없는 연구",size:attSize,ageDays,detail:reasons.join(" · ")});
      }
    }
    reportCandidates.sort((a,b)=>b.size-a.size||b.ageDays-a.ageDays);
    if(reportCandidates.length){
      const sumBytes=reportCandidates.reduce((acc,r)=>acc+r.size,0);
      recommendations.push({
        code:"old-or-large-reports",
        severity:storageRatio>=DANGER_RATIO?"high":"medium",
        title:"장기 보관·대용량 보고서 "+reportCandidates.length+"건 용량 관리 권고",
        detail:"웹 본문(텍스트)은 용량이 거의 없으니 학회 기록으로 유지하고, 오래되거나 큰 PDF 첨부만 압축 교체하거나 외부 아카이브(Google Drive 등) 링크로 전환하면 용량을 크게 줄일 수 있습니다.",
        reclaimableBytes:sumBytes,
        items:reportCandidates.slice(0,5).map(r=>({title:r.title,detail:r.detail}))
      });
    }

    // Priority 3: Free-tier 7-day inactivity pause notice (always shown as info)
    recommendations.push({
      code:"free-tier-pause",
      severity:"info",
      title:"무료 플랜 7일 비활성 일시정지 주의",
      detail:"Supabase 무료 플랜은 7일 이상 DB 활동이 없으면 프로젝트가 자동 일시정지될 수 있습니다. 방학 중에도 주기적으로 홈페이지와 Live public guard 동작을 확인하세요.",
      reclaimableBytes:0,
      items:[]
    });

    const bannerNeeded=storageRatio>=BANNER_RATIO||dbRatio>=BANNER_RATIO;
    const bannerMessage=bannerNeeded
      ?"무료 플랜 용량 주의 · Storage "+Math.min(999,Math.round(storageRatio*100))+"% / DB "+Math.min(999,Math.round(dbRatio*100))+"% — [계정 관리]에서 정리 권고를 확인하세요."
      :"";

    return {
      checkedAt:new Date(nowMs).toISOString(),
      storage:{
        bytes:storageBytes,
        limitBytes:STORAGE_LIMIT_BYTES,
        ratio:storageRatio,
        percent:Number((storageRatio*100).toFixed(1)),
        arcPercent:Math.min(100,Math.max(0,storageRatio*100)),
        level:storageLevel,
        levelLabel:levelLabel(storageLevel),
        fileCount:fileMap.size,
        breakdown,
        error:storageError?String(storageError):null
      },
      db:{
        bytes:safeDbBytes,
        limitBytes:DB_LIMIT_BYTES,
        ratio:dbRatio,
        percent:Number((dbRatio*100).toFixed(2)),
        arcPercent:Math.min(100,Math.max(0,dbRatio*100)),
        level:dbLevel,
        levelLabel:levelLabel(dbLevel),
        mode:dbMode==="actual"?"actual":"estimated",
        modeLabel:dbMode==="actual"?"PostgreSQL 실측":"콘텐츠 추정치",
        tableCounts:{...tableCounts}
      },
      recommendations,
      bannerNeeded,
      bannerMessage
    };
  }

  const api=Object.freeze({
    STORAGE_LIMIT_BYTES,
    DB_LIMIT_BYTES,
    WARN_RATIO,
    DANGER_RATIO,
    BANNER_RATIO,
    TRASH_AGE_DAYS,
    REPORT_AGE_DAYS,
    LARGE_FILE_BYTES,
    formatBytes,
    extractMediaPath,
    estimateJsonBytes,
    classifyUsage
  });

  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.SFC_USAGE=api;
})(typeof window!=="undefined"?window:globalThis);
