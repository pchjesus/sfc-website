"use strict";
/* Free-tier capacity calculator and read-only retention advisor for SFC Studio (v3.0.2).
 * Pure logic only: never mutates database rows or deletes Storage objects.
 *
 * Units follow Supabase Billing/Usage decimal SI standards:
 *   - DB Free Tier baseline:      500 MB = 500,000,000 bytes
 *   - Storage Free Tier baseline:   1 GB = 1,000,000,000 bytes
 * Thresholds (70% / 80% / 85% / 95%) are SFC internal operational advisories,
 * not official Supabase billing or lockout triggers. */
(function(root){
  const STORAGE_LIMIT_BYTES=1000*1000*1000; // 1 GB (decimal SI, Supabase Storage Free Tier)
  const DB_LIMIT_BYTES=500*1000*1000;       // 500 MB (decimal SI, Supabase DB Free Tier)
  const WARN_RATIO=0.70;
  const BANNER_RATIO=0.80;
  const DANGER_RATIO=0.85;
  const CRITICAL_RATIO=0.95;
  const TRASH_AGE_DAYS=30;
  const REPORT_AGE_DAYS=730;                // 24 months
  const LARGE_FILE_BYTES=10*1000*1000;      // 10 MB (decimal SI)
  const MEDIA_PREFIXES=[
    "/storage/v1/object/public/sfc-media/",
    "/storage/v1/object/sign/sfc-media/",
    "/storage/v1/render/image/public/sfc-media/"
  ];

  function formatBytes(bytes){
    const n=Number(bytes);
    if(!Number.isFinite(n)||n<0)return "—";
    if(n===0)return "0 B";
    if(n<1000)return Math.round(n)+" B";
    if(n<1000*1000)return (n/1000).toFixed(1)+" KB";
    if(n<1000*1000*1000)return (n/(1000*1000)).toFixed(1)+" MB";
    return (n/(1000*1000*1000)).toFixed(2)+" GB";
  }

  function parseByteCount(value){
    if(typeof value==="number"){
      return Number.isFinite(value)&&value>=0?Math.floor(value):null;
    }
    if(typeof value==="string"){
      const trimmed=value.trim();
      if(!/^\d+$/.test(trimmed))return null;
      const num=Number(trimmed);
      return Number.isSafeInteger(num)&&num>=0?num:null;
    }
    return null;
  }

  function normalizeOrigin(projectUrl){
    if(!projectUrl||typeof projectUrl!=="string")return "";
    try{return new URL(projectUrl).origin.toLowerCase();}catch{return "";}
  }

  function extractMediaPath(url,projectUrl=""){
    if(!url||typeof url!=="string")return "";
    let parsed;
    try{parsed=new URL(url.trim());}catch{return "";}
    if(parsed.protocol!=="https:"&&parsed.protocol!=="http:")return "";
    const expectedOrigin=normalizeOrigin(projectUrl);
    if(expectedOrigin&&parsed.origin.toLowerCase()!==expectedOrigin)return "";
    for(const prefix of MEDIA_PREFIXES){
      if(parsed.pathname.startsWith(prefix)){
        const raw=parsed.pathname.slice(prefix.length).replace(/^\/+/,"");
        if(!raw)return "";
        try{return decodeURIComponent(raw);}catch{return raw;}
      }
    }
    return "";
  }

  function extractMediaPathsFromText(text,projectUrl=""){
    const out=[];
    if(!text||typeof text!=="string")return out;
    const matches=text.match(/https?:\/\/[^\s"'<>)\]]+/g);
    if(!matches)return out;
    for(const raw of matches){
      const cleaned=raw.replace(/[.,;:!?]+$/,"");
      const path=extractMediaPath(cleaned,projectUrl);
      if(path)out.push(path);
    }
    return out;
  }

  function extractMediaPathsFromJson(value,projectUrl="",depth=0,out=[]){
    if(depth>6||value===null||value===undefined)return out;
    if(typeof value==="string"){
      const direct=extractMediaPath(value,projectUrl);
      if(direct)out.push(direct);
      else if(value.includes("sfc-media/")){
        for(const p of extractMediaPathsFromText(value,projectUrl))out.push(p);
      }
      return out;
    }
    if(Array.isArray(value)){
      for(const item of value)extractMediaPathsFromJson(item,projectUrl,depth+1,out);
      return out;
    }
    if(typeof value==="object"){
      for(const v of Object.values(value))extractMediaPathsFromJson(v,projectUrl,depth+1,out);
    }
    return out;
  }

  function levelForRatio(ratio){
    if(ratio>=CRITICAL_RATIO)return "critical";
    if(ratio>=DANGER_RATIO)return "danger";
    if(ratio>=WARN_RATIO)return "warn";
    return "ok";
  }

  function levelLabel(level){
    return {
      critical:"긴급",
      danger:"위험",
      warn:"주의",
      ok:"정상",
      partial:"부분 집계",
      unmeasured:"미측정",
      error:"확인 불가"
    }[level]||"미측정";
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

  function collectPostMediaPaths(post,projectUrl){
    const set=new Set();
    if(!post||typeof post!=="object")return set;
    for(const field of ["attachment_url","cover_url"]){
      const p=extractMediaPath(post[field],projectUrl);
      if(p)set.add(p);
    }
    for(const p of extractMediaPathsFromText(post.body,projectUrl))set.add(p);
    return set;
  }

  function classifyUsage({
    projectUrl="",
    files=[],
    storageComplete=true,
    storageTruncatedReasons=[],
    storageMissingSizeCount=0,
    storageError=null,
    posts=[],
    revisions=[],
    people=[],
    settings=[],
    recruitment=null,
    refsComplete=true,
    refsIssues=[],
    dbStatus="unmeasured", // "actual" | "unmeasured" | "error" | "partial"
    dbActualBytes=null,
    dbError=null,
    dbContentEstimateBytes=null,
    tableCounts={},
    now=Date.now()
  }={}){
    const nowMs=typeof now==="number"?now:Date.parse(now)||Date.now();
    const activePaths=new Set();
    const revisionPaths=new Set();
    const trashedPaths=new Set();
    const sharedCounts=new Map();

    const bumpShare=path=>sharedCounts.set(path,(sharedCounts.get(path)||0)+1);

    for(const post of posts||[]){
      const paths=collectPostMediaPaths(post,projectUrl);
      const target=post.deleted_at?trashedPaths:activePaths;
      for(const p of paths){target.add(p);bumpShare(p);}
    }
    for(const rev of revisions||[]){
      const snap=rev?.snapshot&&typeof rev.snapshot==="object"?rev.snapshot:rev;
      for(const p of collectPostMediaPaths(snap,projectUrl))revisionPaths.add(p);
    }
    for(const person of people||[]){
      const p=extractMediaPath(person?.photo_url,projectUrl);
      if(p){activePaths.add(p);bumpShare(p);}
    }
    if(recruitment&&typeof recruitment==="object"){
      for(const p of extractMediaPathsFromJson(recruitment,projectUrl)){activePaths.add(p);bumpShare(p);}
    }
    for(const row of settings||[]){
      for(const p of extractMediaPathsFromJson(row?.value??row,projectUrl)){activePaths.add(p);bumpShare(p);}
    }

    // Deduplicate storage files by path and detect invalid/missing metadata sizes.
    const fileMap=new Map();
    let missingSize=Math.max(0,Number(storageMissingSizeCount)||0);
    for(const item of files||[]){
      const path=String(item?.path||item?.name||"").replace(/^\/+/,"");
      if(!path||fileMap.has(path))continue;
      const rawSize=item.size!==undefined?item.size:item.metadata?.size;
      const parsed=parseByteCount(rawSize);
      if(parsed===null){
        missingSize++;
        fileMap.set(path,{path,size:null,updated_at:item.updated_at||item.created_at||null});
      }else{
        fileMap.set(path,{path,size:parsed,updated_at:item.updated_at||item.created_at||null});
      }
    }

    const storageIssues=[...(storageTruncatedReasons||[])];
    if(missingSize>0)storageIssues.push("파일 크기 메타데이터 누락 "+missingSize+"건");
    if(storageError)storageIssues.push(String(storageError));

    const isStorageComplete=Boolean(storageComplete)&&!storageError&&storageIssues.length===0&&missingSize===0;
    const isRefsComplete=Boolean(refsComplete)&&(!refsIssues||refsIssues.length===0);
    const canClassifyUnreferenced=isStorageComplete&&isRefsComplete;

    let confirmedStorageBytes=0;
    const breakdown={
      activeBytes:0,activeCount:0,
      revisionBytes:0,revisionCount:0,
      trashedBytes:0,trashedCount:0,
      unreferencedBytes:0,unreferencedCount:0,
      unknownBytes:0,unknownCount:0
    };
    const unreferencedFiles=[];

    for(const f of fileMap.values()){
      const sz=f.size||0;
      confirmedStorageBytes+=sz;
      if(activePaths.has(f.path)){
        breakdown.activeBytes+=sz;breakdown.activeCount++;
      }else if(revisionPaths.has(f.path)){
        breakdown.revisionBytes+=sz;breakdown.revisionCount++;
      }else if(trashedPaths.has(f.path)){
        breakdown.trashedBytes+=sz;breakdown.trashedCount++;
      }else if(canClassifyUnreferenced){
        breakdown.unreferencedBytes+=sz;breakdown.unreferencedCount++;
        unreferencedFiles.push(f);
      }else{
        breakdown.unknownBytes+=sz;breakdown.unknownCount++;
      }
    }

    const storageRatio=confirmedStorageBytes/STORAGE_LIMIT_BYTES;
    let storageState="complete";
    let storageLevel=levelForRatio(storageRatio);
    let storagePercent=Number((storageRatio*100).toFixed(1));
    let storageArcPercent=Math.min(100,Math.max(0,storageRatio*100));
    let storageDisplayCenter=storagePercent<0.1&&confirmedStorageBytes>0?"<0.1%":storagePercent+"%";
    let storageRemainingBytes=Math.max(0,STORAGE_LIMIT_BYTES-confirmedStorageBytes);

    if(storageError&&fileMap.size===0){
      storageState="error";
      storageLevel="error";
      storagePercent=null;
      storageArcPercent=0;
      storageDisplayCenter="—";
      storageRemainingBytes=null;
    }else if(!isStorageComplete){
      storageState="partial";
      storageLevel=storageRatio>=WARN_RATIO?levelForRatio(storageRatio):"partial";
      storagePercent=null; // Never present partial bytes as full bucket percentage
      storageArcPercent=storageRatio>=WARN_RATIO?Math.min(100,storageRatio*100):0;
      storageDisplayCenter=storageRatio>=WARN_RATIO?"≥"+Math.floor(storageRatio*100)+"%":"—";
      storageRemainingBytes=null;
    }

    // Database usage: strictly separate verified RPC actual cluster size from unmeasured/error/estimate.
    const parsedDbActual=dbStatus==="actual"?parseByteCount(dbActualBytes):null;
    const validActualDb=dbStatus==="actual"&&parsedDbActual!==null;
    const safeEstimate=parseByteCount(dbContentEstimateBytes);

    let dbFinalStatus=validActualDb?"actual":(dbStatus==="error"?"error":(dbStatus==="partial"?"partial":"unmeasured"));
    let dbRatio=validActualDb?parsedDbActual/DB_LIMIT_BYTES:null;
    let dbLevel=validActualDb?levelForRatio(dbRatio):(dbFinalStatus==="error"?"error":"unmeasured");
    let dbPercent=validActualDb?Number((dbRatio*100).toFixed(1)):null;
    let dbArcPercent=validActualDb?Math.min(100,Math.max(0,dbRatio*100)):0;
    let dbDisplayCenter=validActualDb?(dbPercent<0.1&&parsedDbActual>0?"<0.1%":dbPercent+"%"):"—";
    let dbRemainingBytes=validActualDb?Math.max(0,DB_LIMIT_BYTES-parsedDbActual):null;
    let dbModeLabel={
      actual:"PostgreSQL 실측 (클러스터 합계)",
      unmeasured:"RPC 미적용 · 미측정",
      partial:"부분 집계 · 미측정",
      error:"조회 오류 · 확인 불가"
    }[dbFinalStatus];

    // 3-tier read-only recommendations (review candidates only; never auto-delete or overclaim space).
    const recommendations=[];

    // Warn explicitly if reference or storage scan was incomplete (and block orphan recommendation).
    if(!canClassifyUnreferenced){
      const reasons=[...storageIssues,...(refsIssues||[])].filter(Boolean);
      recommendations.push({
        code:"incomplete-scan",
        severity:"medium",
        title:"부분 집계 상태 — 미참조 파일 정리 권고를 보류합니다",
        detail:"일부 Storage 목록 또는 참조 테이블(게시글·수정 이력·운영진·설정) 조회가 완전하지 않아 미참조 파일을 확정할 수 없습니다."+(reasons.length?" ("+reasons.join(" · ")+")":""),
        items:[]
      });
    }

    // 1a. Trashed posts >= 30 days (review candidate; note permanent delete does NOT auto-remove Storage files)
    const oldTrashed=(posts||[]).filter(p=>p.deleted_at&&daysSince(p.deleted_at,nowMs)>=TRASH_AGE_DAYS);
    if(oldTrashed.length){
      const countedPaths=new Set();
      let refBytes=0;
      const items=oldTrashed.map(p=>{
        let sz=0;
        for(const mp of collectPostMediaPaths(p,projectUrl)){
          if(!countedPaths.has(mp)&&fileMap.has(mp)&&fileMap.get(mp).size!==null){
            countedPaths.add(mp);sz+=fileMap.get(mp).size;
          }
        }
        refBytes+=sz;
        return {title:p.title||"제목 없는 글",detail:Math.floor(daysSince(p.deleted_at,nowMs))+"일 경과"+(sz?" · 참조 파일 "+formatBytes(sz):"")};
      });
      recommendations.push({
        code:"trash-old",
        severity:oldTrashed.length>=5?"high":"medium",
        title:"휴지통 30일 이상 방치 글 "+oldTrashed.length+"건 검토 후보",
        detail:"복구·보존 필요성을 확인하세요. 게시글 영구 삭제는 첨부파일을 자동 삭제하지 않으며, DB 물리 공간도 즉시 동일하게 줄지 않을 수 있습니다. 정리 전 JSON 백업과 수정 이력을 확인하세요.",
        items:items.slice(0,5)
      });
    }

    // 1b. Unreferenced files (ONLY when both Storage listing and all reference tables are complete!)
    if(canClassifyUnreferenced&&unreferencedFiles.length){
      unreferencedFiles.sort((a,b)=>(b.size||0)-(a.size||0));
      recommendations.push({
        code:"unreferenced-files",
        severity:breakdown.unreferencedBytes>=LARGE_FILE_BYTES||storageRatio>=WARN_RATIO?"high":"medium",
        title:"확인된 참조 없는 파일 "+unreferencedFiles.length+"개 ("+formatBytes(breakdown.unreferencedBytes)+") 검토 후보",
        detail:"현재 게시글·수정 이력·운영진·사이트 설정에서 확인된 참조가 없는 sfc-media 파일입니다. 외부 직접 링크·로컬 검수 자료·백업 여부를 먼저 확인한 뒤 필요 시 Supabase Storage에서 직접 정리하세요.",
        items:unreferencedFiles.slice(0,5).map(f=>({title:f.path,detail:formatBytes(f.size)}))
      });
    }

    // 2. Published research reports >= 24 months or >= 10 MB PDF (preserve web body by default!)
    const reportCandidates=[];
    const seenReportPaths=new Set();
    for(const p of posts||[]){
      if(p.deleted_at||p.kind!=="research")continue;
      const attPath=extractMediaPath(p.attachment_url,projectUrl);
      const attSize=attPath&&fileMap.has(attPath)&&fileMap.get(attPath).size!==null?fileMap.get(attPath).size:0;
      const ageDays=daysSince(p.published_at||p.updated_at,nowMs);
      const isPublished=p.status==="published";
      if(ageDays>=REPORT_AGE_DAYS||attSize>=LARGE_FILE_BYTES||(isStorageComplete&&storageRatio>=WARN_RATIO&&attSize>=2*1000*1000)){
        const reasons=[];
        if(isPublished)reasons.push("공개 연구(웹 본문 보존 권장)");
        else reasons.push("초안/비공개");
        if(ageDays>=REPORT_AGE_DAYS)reasons.push(Math.floor(ageDays/365)+"년 이상 경과");
        if(attSize>=LARGE_FILE_BYTES)reasons.push("대용량 PDF "+formatBytes(attSize));
        else if(attSize>0)reasons.push("PDF "+formatBytes(attSize));
        if(attPath&&(sharedCounts.get(attPath)||0)>1)reasons.push("공유 파일");
        if(attPath)seenReportPaths.add(attPath);
        reportCandidates.push({title:p.title||"제목 없는 연구",size:attSize,ageDays,detail:reasons.join(" · ")});
      }
    }
    reportCandidates.sort((a,b)=>b.size-a.size||b.ageDays-a.ageDays);
    if(reportCandidates.length){
      recommendations.push({
        code:"old-or-large-reports",
        severity:storageRatio>=DANGER_RATIO?"high":"medium",
        title:"장기 보관·대용량 PDF 보고서 "+reportCandidates.length+"건 압축·아카이브 검토 후보",
        detail:"공식 공개 연구의 웹 본문과 학회 기록은 기본 보존하세요. 오래됐다는 이유만으로 공개 연구를 삭제하지 말고, 원본 백업·공개 권리·기존 직접 링크·복구 가능성을 확인한 뒤 PDF 압축 또는 외부 아카이브 전환을 검토하세요.",
        items:reportCandidates.slice(0,5).map(r=>({title:r.title,detail:r.detail}))
      });
    }

    // 3. Free-tier 7-day inactivity pause reminder (always info)
    recommendations.push({
      code:"free-tier-pause",
      severity:"info",
      title:"무료 플랜 7일 비활성 일시정지 및 공식 한도 안내",
      detail:"70%/80%/85%/95%는 SFC 내부 운영 권고 기준이며 Supabase 공식 제한·요금 기준과 다릅니다. 무료 플랜은 7일 이상 DB 활동이 없으면 일시정지될 수 있으니 공식 Usage Dashboard와 Live public guard를 주기적으로 확인하세요.",
      items:[]
    });

    // Banner triggers ONLY on verified >= 80% DB actual OR >= 80% Storage (complete or partial confirmed floor).
    const storageBanner=storageState!=="error"&&storageRatio>=BANNER_RATIO;
    const dbBanner=validActualDb&&dbRatio>=BANNER_RATIO;
    const bannerNeeded=storageBanner||dbBanner;
    const bannerParts=[];
    if(storageBanner)bannerParts.push("Storage "+(isStorageComplete?"":"최소 ")+Math.round(storageRatio*100)+"%");
    if(dbBanner)bannerParts.push("DB "+Math.round(dbRatio*100)+"%");
    const bannerMessage=bannerNeeded
      ?"무료 플랜 용량 주의 · "+bannerParts.join(" / ")+" — [계정 관리]에서 백업 및 정리 권고를 확인하세요."
      :"";

    return {
      checkedAt:new Date(nowMs).toISOString(),
      storage:{
        state:storageState, // "complete" | "partial" | "error"
        complete:isStorageComplete,
        bytes:confirmedStorageBytes,
        limitBytes:STORAGE_LIMIT_BYTES,
        remainingBytes:storageRemainingBytes,
        ratio:isStorageComplete?storageRatio:null,
        confirmedRatio:storageRatio,
        percent:storagePercent,
        arcPercent:storageArcPercent,
        displayCenter:storageDisplayCenter,
        level:storageLevel,
        levelLabel:levelLabel(storageLevel),
        fileCount:fileMap.size,
        missingSizeCount:missingSize,
        issues:storageIssues,
        breakdown,
        scopeNote:"sfc-media 현재 객체 스냅샷 합계 (조직 전체·청구기간 평균 Storage 사용량과 다를 수 있음)"
      },
      db:{
        status:dbFinalStatus, // "actual" | "unmeasured" | "partial" | "error"
        bytes:validActualDb?parsedDbActual:null,
        limitBytes:DB_LIMIT_BYTES,
        remainingBytes:dbRemainingBytes,
        ratio:dbRatio,
        percent:dbPercent,
        arcPercent:dbArcPercent,
        displayCenter:dbDisplayCenter,
        level:dbLevel,
        levelLabel:levelLabel(dbLevel),
        modeLabel:dbModeLabel,
        contentEstimateBytes:safeEstimate,
        error:dbError?String(dbError):null,
        tableCounts:{...tableCounts},
        scopeNote:validActualDb
          ?"PostgreSQL 클러스터 전체 DB 합계 스냅샷 (공식 디스크 2 GB·청구 집계와 별도)"
          :"DB 실측 RPC 미적용/미확인 — 500 MB 기준 사용률은 공식 Supabase Dashboard에서 확인"
      },
      refsComplete:isRefsComplete,
      refsIssues:[...(refsIssues||[])],
      recommendations,
      bannerNeeded,
      bannerMessage
    };
  }

  const api=Object.freeze({
    STORAGE_LIMIT_BYTES,
    DB_LIMIT_BYTES,
    WARN_RATIO,
    BANNER_RATIO,
    DANGER_RATIO,
    CRITICAL_RATIO,
    TRASH_AGE_DAYS,
    REPORT_AGE_DAYS,
    LARGE_FILE_BYTES,
    formatBytes,
    parseByteCount,
    extractMediaPath,
    extractMediaPathsFromText,
    extractMediaPathsFromJson,
    estimateJsonBytes,
    classifyUsage
  });

  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.SFC_USAGE=api;
})(typeof window!=="undefined"?window:globalThis);
