"use strict";
/* SFC Research Reader: safe content rendering, on-demand detail, no fake findings. */
(function(){
  const $=id=>document.getElementById(id);
  const node=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
  const dialog=$("researchPdfDialog");
  let pdfOpener=null;
  const toc=$("readerToc");
  function clear(){
    if(dialog?.open){pdfOpener=null;closePdf();}
    $("post")?.classList.remove("reader-active","reader-demo");
    toc?.replaceChildren();if(toc)toc.hidden=true;
    const summary=$("readerOverview");if(summary)summary.hidden=true;
    const actions=$("readerActions");if(actions)actions.hidden=true;
    $("cmsPostBody")?.replaceChildren();$("cmsPostAssets")?.replaceChildren();
  }
  function status(title,message){
    clear();
    $("cmsPostTitle").textContent=title;
    $("cmsPostMeta").textContent=message||"";
  }
  function render(article,cms){
    clear();
    const body=$("cmsPostBody"),assets=$("cmsPostAssets");
    const research=cms.renderArticle(article,{title:$("cmsPostTitle"),meta:$("cmsPostMeta"),body,overview:$("readerOverview"),overviewText:$("readerOverviewText"),toc,scroll:scrollToSection});
    $("post").classList.toggle("reader-active",research);
    $("readerActions").hidden=!research;
    const cover=cms.safeUrl(article.cover_url),pdf=cms.safeUrl(article.attachment_url);
    if(cover){
      const image=node("img","cms-post-cover");
      image.src=cover;image.alt="게시글 대표 이미지";image.loading="lazy";image.decoding="async";
      assets.append(image);
    }
    if(pdf){
      const link=node("a","cms-download","PDF 원문 열기 ↗");
      link.href=pdf;link.target="_blank";link.rel="noopener noreferrer";assets.append(link);
      if(research){
        const preview=node("button","reader-pdf-trigger","PREVIEW / PDF 미리보기 ↗");
        preview.type="button";preview.addEventListener("click",()=>openPdf(pdf,preview));
        assets.append(preview);
      }
    }
  }
  function scrollToSection(el){
    el?.scrollIntoView({behavior:window.SFC_MOTION?.reduced()?"instant":"smooth",block:"start"});
  }
  function openPdf(url,opener){
    if(!dialog||dialog.open)return;
    const safe=window.SFC_CMS?.safeUrl(url);
    if(!safe)return;
    pdfOpener=opener;
    $("researchPdfFrame").src=safe+"#toolbar=0";
    $("researchPdfDownload").href=safe;
    dialog.showModal();$("researchPdfClose").focus({preventScroll:true});
  }
  function releasePdf(){
    if(dialog.open)return;
    $("researchPdfFrame").removeAttribute("src");$("researchPdfDownload").removeAttribute("href");
    if(pdfOpener?.isConnected&&pdfOpener.getClientRects().length)pdfOpener.focus({preventScroll:true});
    pdfOpener=null;
  }
  function closePdf(){dialog.close();releasePdf();}
  $("researchPdfClose")?.addEventListener("click",closePdf);
  dialog?.addEventListener("cancel",e=>{e.preventDefault();closePdf();});
  dialog?.addEventListener("close",releasePdf);
  dialog?.addEventListener("click",e=>{if(e.target===dialog)closePdf();});
  $("readerCopyLink")?.addEventListener("click",async()=>{
    const feedback=$("readerShareFeedback");
    try{await navigator.clipboard.writeText(location.href);feedback.textContent="링크를 복사했습니다.";}
    catch(_error){feedback.textContent="링크 복사 기능을 사용할 수 없습니다.";}
  });
  function renderDemo(item){
    const article={
      kind:"research",
      title:item.title,
      excerpt:"DEMONSTRATION / 실제로 발표·발행된 연구가 아닙니다. 연구 결과물의 구성과 열람 경험을 보여주는 예시입니다.",
      published_at:null,research_sector:item.category,research_company:"",
      research_author:"SFC / DEMO",cover_url:"",attachment_url:"",
      research_method:item.method||"",
      research_limitations:item.risk||"",
      body:[
        "# 연구 질문",
        item.question||"연구를 시작할 질문이 이곳에 표시됩니다.",
        "",
        "## 분석 구조",
        "사업구조와 재무적 맥락, 주요 평가 가정을 검토하는 연구 목차의 예시입니다.",
        "",
        "## 자료와 근거",
        "실제 연구보고서가 등록되면 출처와 검증 근거를 여기에 제시합니다. 임의의 재무 수치나 분석 결과를 사용하지 않았습니다.",
        "",
        "## 해석 및 결론",
        "본 문서는 화면 구성을 위한 시안으로, 실제 조사 결과나 투자 의견을 포함하지 않습니다."
      ].join("\n")
    };
    render(article,window.SFC_CMS);
    $("post").classList.add("reader-demo");
    $("cmsPostMeta").textContent="DEMONSTRATION / NOT A PUBLISHED RESEARCH REPORT";
  }
  window.SFC_READER=Object.freeze({clear,status,render,renderDemo});
})();
