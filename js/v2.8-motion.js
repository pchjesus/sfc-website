"use strict";
/* SFC v2.8.4: One shared optical tempo, seven different page signatures.
 * Shared: 0->1 opacity in ~1.2s, backwards fill during entrance delays,
 * interruptions cancel. Unique: image/typography, diagrams, spatial reflow,
 * weekly timeline, typeset index, facts/steps, publication ink.
 * This module NEVER rewrites editorial text, CMS state or navigation.
 */
(function(){
  const motion=window.SFC_MOTION;
  const reduced=()=>motion?.reduced?.()||false;
  const ease="cubic-bezier(.40,0,.20,1)";
  const moving=new WeakMap();
  const stages=[];
  const enteredViews=new WeakSet();
  let scene=[];
  const mobile=()=>innerWidth<760;
  const opt=(duration=1190,delay=0)=>({duration,delay,easing:ease,fill:"backwards"});
  function animate(el,frames,duration=1190,delay=0){
    if(!el||reduced()||!el.animate||!el.getClientRects().length)return null;
    const old=moving.get(el);
    try{old?.cancel()}catch(_){}
    const animation=el.animate(frames,opt(duration,delay));
    moving.set(el,animation);
    animation.finished.then(()=>{
      if(moving.get(el)===animation)moving.delete(el);
    },()=>{});
    return animation;
  }
  function track(animation){if(animation)scene.push(animation);return animation}
  function fade(el,d=1000,delay=0){
    return animate(el,[
      {opacity:0,offset:0},{opacity:.12,offset:.23},
      {opacity:.68,offset:.68},{opacity:1,offset:1}
    ],d,delay);
  }
  function float(el,d=1170,delay=0,from=21){
    const y=mobile()?Math.min(from,12):from;
    return animate(el,[
      {opacity:0,transform:`translate3d(0,${y}px,0)`,offset:0},
      {opacity:.17,transform:`translate3d(0,${y*.8}px,0)`,offset:.28},
      {opacity:.78,transform:"translate3d(0,2px,0)",offset:.78},
      {opacity:1,transform:"none",offset:1}
    ],d,delay);
  }
  // Text rises INSIDE a local mask (no off-canvas zigzag).
  function typeMask(el,d=1220,delay=0){
    return animate(el,[
      {opacity:0,clipPath:"inset(90% 0 0 0)",offset:0},
      {opacity:.20,clipPath:"inset(70% 0 0 0)",offset:.27},
      {opacity:.76,clipPath:"inset(8% 0 0 0)",offset:.79},
      {opacity:1,clipPath:"inset(0 0 0 0)",offset:1}
    ],d,delay);
  }
  // Information is 'printed' left-to-right: no object translation.
  function ink(el,d=1190,delay=0){
    return animate(el,[
      {opacity:0,clipPath:"inset(0 100% 0 0)",offset:0},
      {opacity:.28,clipPath:"inset(0 76% 0 0)",offset:.34},
      {opacity:.84,clipPath:"inset(0 11% 0 0)",offset:.82},
      {opacity:1,clipPath:"inset(0 0 0 0)",offset:1}
    ],d,delay);
  }
  // Editorial rows open down the reading flow.
  function dropReveal(el,d=1150,delay=0){
    return animate(el,[
      {opacity:0,clipPath:"inset(0 0 100% 0)",offset:0},
      {opacity:.18,clipPath:"inset(0 0 75% 0)",offset:.28},
      {opacity:.78,clipPath:"inset(0 0 12% 0)",offset:.76},
      {opacity:1,clipPath:"inset(0 0 0 0)",offset:1}
    ],d,delay);
  }
  // A published article rises as a paper sheet: bottom-up instead of
  // Research's top-down archive shelf or People's left-to-right typesetting.
  function publication(el,d=1130,delay=0){
    return animate(el,[
      {opacity:0,clipPath:"inset(100% 0 0 0)",transform:"translateY(9px)",offset:0},
      {opacity:.28,clipPath:"inset(58% 0 0 0)",transform:"translateY(5px)",offset:.37},
      {opacity:.83,clipPath:"inset(8% 0 0 0)",transform:"translateY(1px)",offset:.83},
      {opacity:1,clipPath:"inset(0 0 0 0)",transform:"none",offset:1}
    ],d,delay);
  }
  // Center-out expansion of factual groups; geometry and column widths stay fixed.
  function bloom(el,d=1240,delay=0){
    return animate(el,[
      {opacity:0,clipPath:"inset(45% 43% 45% 43%)",transform:"scale(.973)",offset:0},
      {opacity:.17,clipPath:"inset(33% 28% 33% 28%)",transform:"scale(.984)",offset:.30},
      {opacity:.76,clipPath:"inset(5% 3% 5% 3%)",transform:"scale(.997)",offset:.79},
      {opacity:1,clipPath:"inset(0 0 0 0)",transform:"none",offset:1}
    ],d,delay);
  }
  function sweep(el,d=1160,delay=0){
    return animate(el,[
      {opacity:0,clipPath:"inset(0 54% 0 46%)",offset:0},
      {opacity:.20,clipPath:"inset(0 39% 0 30%)",offset:.32},
      {opacity:.76,clipPath:"inset(0 6% 0 5%)",offset:.77},
      {opacity:1,clipPath:"inset(0 0 0 0)",offset:1}
    ],d,delay);
  }
  const PAGE_SHAPE=Object.freeze({
    home:"photographic-typographic-mask",
    about:"diagram-connect-and-column-reveal",
    research:"workspace-expand-and-spatial-flip",
    activities:"fifteen-week-timeline-drop",
    people:"typographic-index-print",
    recruitment:"fact-grid-center-bloom",
    updates:"publication-line-ink"
  });
  // NAV-10: every route re-entry gets the same calm, pure fade.
  // Home's detailed cinematic entrance is limited to the first entry;
  // on returning Home only the hero text layer gently fades in.
  function enter(root){
    if(!root)return;
    for(const a of scene){try{a.cancel()}catch(_){}}
    scene=[];
    root.dataset.motionSignature=PAGE_SHAPE[root.id]||"reader";
    if(reduced())return;
    if(root.id!=="home"){
      // Every interior tab navigation repeats the same synchronized fade.
      // No translate, stagger, clipping or passive scroll-triggered effects.
      const contentByPage={
        about:[".about-photo-panel"],
        research:["#researchWorkbench","#liveResearch","#demoResearchBlock"],
        activities:["#journeyContext"],
        people:[".people-editorial-lead"],
        recruitment:[".recruit-intro"],
        updates:[".updates-section-heading"]
      };
      const firstVisible=(contentByPage[root.id]||[])
        .map(selector=>root.querySelector(selector))
        .find(el=>el&&!el.hidden&&el.getClientRects().length);
      const frames=[{opacity:0},{opacity:1}];
      const heading=root.querySelector(".page-head,.cms-post-head,.detail-masthead");
      track(animate(heading,frames,580));
      if(firstVisible)track(animate(firstVisible,frames,580));
      return;
    }
    if(enteredViews.has(root)){
      track(animate(root.querySelector(".hero-inner"),[{opacity:0},{opacity:1}],580));
      return;
    }
    enteredViews.add(root);
    track(fade(root.querySelector(".hero-top"),890,50));
    track(typeMask(root.querySelector("#heroHeading"),1260,70));
    track(fade(root.querySelector("#heroNumber"),860,90));
    track(typeMask(root.querySelector("#heroDescription"),1050,240));
    track(float(root.querySelector("#heroButton"),1090,290,14));
    track(ink(root.querySelector(".hero-controls"),1120,280));
    track(animate(root.querySelector(".hero-photo.active"),[
      {filter:"brightness(.86)",opacity:.75},
      {filter:"brightness(1)",opacity:1}
    ],1180));
  }
  // User-triggered slider changes should remain shorter than first page entry.
  function slide(el){typeMask(el,930,0)}
  // Passive scroll choreography was removed. Public API remains for older callers.
  function visible(){return true}
  // Search/filters are spatial; the results are editorial shelves, not zig-zags.
  // Informational lists and cards are immediately readable, even after filtering.
  function firstList(){return}
  function people(){return}
  // Four analytical diagrams receive four distinct semantic motions.
  function stage(index){
    stages.splice(0).forEach(a=>{try{a.cancel()}catch(_){}});
    if(reduced())return;
    const group=document.querySelector('[data-experience-visual="'+index+'"]');
    if(!group)return;
    const add=a=>{if(a)stages.push(a)};
    const pathDraw=(el,d=790,delay=0)=>{
      let length=0;
      try{length=el.getTotalLength()}catch(_){}
      if(!(length>0))return;
      add(animate(el,[
        {opacity:0,strokeDasharray:length+" "+length,strokeDashoffset:length},
        {opacity:.54,strokeDasharray:length+" "+length,strokeDashoffset:length*.25,offset:.69},
        {opacity:1,strokeDasharray:length+" "+length,strokeDashoffset:0}
      ],d,delay));
    };
    switch(index){
      case 0: // Observe: node boxes, then edges connect the relationships.
        [...group.querySelectorAll("rect")].forEach((el,i)=>add(bloom(el,850,i*105)));
        [...group.querySelectorAll("path[stroke]")].forEach((el,i)=>pathDraw(el,850,220+i*80));
        break;
      case 1: // Analyze: financial bars rise from their baseline; trend follows.
        [...group.querySelectorAll("rect")].forEach((el,i)=>
          add(animate(el,[
            {opacity:0,transform:"translateY(15px) scaleY(.65)",offset:0},
            {opacity:1,transform:"none",offset:1}
          ],800,i*85)));
        [...group.querySelectorAll("path[stroke]")].forEach((el,i)=>pathDraw(el,850,260+i*80));
        break;
      case 2: // Value: compare 2 distinct estimated-value trajectories.
        [...group.querySelectorAll("path[stroke]")].forEach((el,i)=>pathDraw(el,950,i*145));
        add(bloom(group.querySelector("rect[stroke]"),800,270));
        break;
      case 3: // Defend: report pages layer front to back, then evidence lines.
        [...group.querySelectorAll("rect")].forEach((el,i)=>add(dropReveal(el,870,i*120)));
        [...group.querySelectorAll("path[stroke]")].forEach((el,i)=>pathDraw(el,870,300+i*75));
        break;
    }
  }
  function recruitment(action){
    if(!action)return;
    const state=action.dataset.state;
    if(!action.dataset.v28State){action.dataset.v28State=state;return}
    if(action.dataset.v28State===state)return;
    action.dataset.v28State=state;
    animate(action,[{filter:"brightness(1.045)"},{filter:"brightness(1)"}],380);
  }
  const api=Object.freeze({enter,visible,slide,stage,people,firstList,recruitment,
    signatures:PAGE_SHAPE});
  window.SFC_V28=api;
})();
