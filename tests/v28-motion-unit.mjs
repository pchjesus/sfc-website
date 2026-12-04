import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const code=fs.readFileSync(new URL('../js/v2.8-motion.js',import.meta.url),'utf8');
let reduced=false;
const all=[];
function node(name){
  return {name,dataset:{},
    getClientRects(){return [1]},
    closest(){return {id:"home",className:"view active"}},
    querySelector(sel){return node(name+"/"+sel)},
    querySelectorAll(){return []},
    animate(frames,options){
      const a={name,frames,options,cancelled:false,finished:Promise.resolve(),
        cancel(){this.cancelled=true}};
      all.push(a);return a;
    }};
}
function root(id,config={}){
  const el=node("root-"+id);
  el.id=id;
  el.dataset={};
  el.querySelector=sel=>config[sel]||node(id+":"+sel);
  el.querySelectorAll=sel=>config[sel+"[]"]||[];
  return el;
}
function actionsFor(prefix){return all.filter(a=>a.name.startsWith(prefix))}
function last(name){return all.filter(a=>a.name===name).at(-1)}
function assertSignature(el,kind){assert.equal(el.dataset.motionSignature,kind)}
const stageElements=[
  {rects:[node("observe-node")],paths:[Object.assign(node("observe-edge"),{getTotalLength:()=>100})]},
  {rects:[node("analyze-bar")],paths:[Object.assign(node("analyze-trend"),{getTotalLength:()=>100})]},
  {rects:[Object.assign(node("value-frame"),{getTotalLength:()=>80})],
   paths:[Object.assign(node("value-line"),{getTotalLength:()=>100})]},
  {rects:[node("defend-paper")],paths:[Object.assign(node("defend-line"),{getTotalLength:()=>100})]}
].map((items,i)=>{
  const e=node("stage"+i);
  e.querySelectorAll=sel=>{
    if(sel==="rect"||sel==="rect[stroke]")return items.rects;
    if(sel==="path[stroke]")return items.paths;
    return [];
  };
  e.querySelector=sel=>sel==="rect[stroke]"?items.rects[0]:node("stage"+i+":"+sel);
  return e;
});
const context={
  window:{SFC_MOTION:{reduced:()=>reduced}},
  innerWidth:1440,
  document:{
    getElementById:()=>null,
    querySelector:sel=>{
      const n=sel.match(/data-experience-visual="(\d+)"/);
      return n?stageElements[Number(n[1])]:null;
    }
  },
  requestAnimationFrame:fn=>fn()
};
vm.runInNewContext(code,context,{filename:"v28-motion.js"});
const api=context.window.SFC_V28;
assert.ok(Object.isFrozen(api));
assert.equal(new Set(Object.values(api.signatures)).size,7,"Each public tab requires a unique visual grammar");

const home=root("home",{
  ".hero-photo.active":node("hero-photo"),
  "#heroHeading":node("hero-title"),
  "#heroDescription":node("hero-description"),
  "#heroButton":node("hero-cta"),
  ".hero-controls":node("hero-controls")
});
api.enter(home);
assertSignature(home,"photographic-typographic-mask");
assert.equal(last("hero-title").frames[0].clipPath,"inset(90% 0 0 0)");
assert.equal(last("hero-title").options.duration,1260);
assert.equal(last("hero-title").options.fill,"backwards");
assert.equal(last("hero-photo").options.duration,1180);
const before=all.length;
api.enter(home);
assert.equal(all.length,before,"Returning Home must not replay its cinematic arrival");
assert.ok(all.slice(0,before).some(a=>a.cancelled),"Leaving a scene cancels interrupted effects");
api.slide(node("slide-copy"));
assert.equal(last("slide-copy").options.duration,930,"User-controlled Hero slide motion is preserved");

// NAV-5: an information page receives at most one quiet title cue on first entry,
// with no chained card/row/section reveal and no replay after leaving it.
const expected={
  about:"diagram-connect-and-column-reveal",
  research:"workspace-expand-and-spatial-flip",
  activities:"fifteen-week-timeline-drop",
  people:"typographic-index-print",
  recruitment:"fact-grid-center-bloom",
  updates:"publication-line-ink"
};
for(const [id,signature] of Object.entries(expected)){
  const page=root(id);
  const count=all.length;
  api.enter(page);
  assertSignature(page,signature);
  const arrivals=all.slice(count);
  assert.equal(arrivals.length,1,id+" should have one first-visit animation only");
  assert.ok(arrivals[0].name.includes(".page-head h1"),id+" should only cue the heading");
  assert.ok(arrivals[0].options.duration<=350,id+" entrance is deliberately brief");
  assert.ok(arrivals[0].frames[0].opacity>=.8,id+" heading must remain readable");
  assert.equal(arrivals[0].frames[0].clipPath,undefined,id+" may not mask its text");
  api.enter(page);
  assert.equal(all.length,count+1,id+" repeat visit must not add an animation");
}
const passiveCount=all.length;
api.firstList(node("archive-root"),".archive-report");
api.people();
assert.equal(all.length,passiveCount,"Scroll list and People cards must not animate passively");
assert.equal(api.visible(node("static-content")),true,"Document content may appear immediately");

api.stage(0);
assert.equal(last("observe-edge").options.duration,850);
const edge=last("observe-edge");
api.stage(1);
assert.equal(edge.cancelled,true);
assert.ok(last("analyze-bar").frames[0].transform.includes("scaleY"));
api.stage(2);
assert.equal(last("value-line").options.duration,950);
api.stage(3);
assert.equal(last("defend-paper").frames[0].clipPath,"inset(0 0 100% 0)");

const action=node("recruit-action");
action.dataset.state="planned";
const count=all.length;
api.recruitment(action);
assert.equal(all.length,count);
action.dataset.state="open";
api.recruitment(action);
assert.equal(last("recruit-action").options.duration,380);

for(const a of all){
  assert.ok(a.options.duration<=1360,"Only ambient photo CSS may exceed 1.36s: "+a.name);
  assert.equal(a.options.fill,"backwards");
}
reduced=true;
const beforeReduced=all.length;
api.enter(root("home"));
api.slide(node("reduced-slide"));
api.stage(0);
assert.equal(all.length,beforeReduced,"Reduced-motion preference disables nonessential animations");
console.log("PASS: Home cinematic, calm information pages, no route replay, semantic stage interactions and reduced-motion");
