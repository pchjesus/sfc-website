"""People profile protection QA: publicly selectable photo URL, absent-column fallback, safe media and consent-only display.
All data/images are synthetic and Supabase is mocked. Never exercises production auth/storage."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import base64
import shutil

ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}"
image_url="https://nnoicikkennbihjdoivt.supabase.co/storage/v1/object/public/sfc-media/people/test.webp"
# A single transparent synthetic pixel; never an actual person portrait.
png=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL/nwAAAABJRU5ErkJggg==")
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=shutil.which("chromium") or None,args=["--no-sandbox"])
  context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce")
  context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  context.route(image_url,lambda r:r.fulfill(status=200,content_type="image/png",body=png))
  context.add_init_script(path=str(ROOT/"tests/fixtures/supabase-mock.js"))
  page=context.new_page();errors=[]
  page.on("pageerror",lambda e:errors.append(str(e)))
  page.goto(base+"/index.html#people")
  expect(page.locator("#roleList .team-node")).to_have_count(3)
  expect(page.locator("#roleList .sfc-protected-media")).to_have_count(0)

  # Public CMS selects photo_url when supported and displays structured bio.
  page.evaluate("""async url=>{
   mock.peoplePhotoColumn=true;
   mock.people=[
    {id:'test-photo',name:'가상 연구장',position:'리서치',term:'2027',bio:'TEST ONLY 소개\\n- 기업 분석\\n* 리스크 평가\\n• 원문 검증',photo_url:url,visible:true,sort_order:1},
    {id:'test-text',name:'가상 총무',position:'총무',term:'2027',bio:'사진 없는 소개',visible:true,sort_order:2}
   ];
   await SFC_PUBLIC.load();
  }""",image_url)
  expect(page.locator('#roleList [data-person-id="test-photo"] .sfc-protected-media')).to_have_count(1)
  expect(page.locator('#roleList [data-person-id="test-photo"] .team-node-profile li')).to_have_text(["기업 분석","리스크 평가","원문 검증"])
  expect(page.locator('#roleList [data-person-id="test-photo"] .team-node-description')).to_have_text("TEST ONLY 소개")
  expect(page.locator('#roleList [data-person-id="test-photo"] .team-node-photo')).to_have_attribute("alt","가상 연구장 프로필 사진")
  expect(page.locator('#roleList [data-person-id="test-photo"] .team-node-photo')).to_have_attribute("draggable","false")
  expect(page.locator('#roleList [data-person-id="test-photo"] .team-node-photo')).to_have_attribute("referrerpolicy","no-referrer")
  expect(page.locator('#roleList [data-person-id="test-text"] .sfc-protected-media')).to_have_count(0)
  assert page.evaluate("mock.peoplePhotoReads>=2"),"CMS must include optional photo URL on supported schema"

  # The photo shield blocks only ordinary image interactions, not text selection/copy.
  behavior=page.evaluate("""()=>{
    const shield=document.querySelector('[data-person-id="test-photo"] .sfc-protected-shield');
    const bio=document.querySelector('[data-person-id="test-photo"] .team-node-profile');
    const check=(target,type)=>{
      const e=type==='contextmenu'?new MouseEvent(type,{bubbles:true,cancelable:true}):new Event(type,{bubbles:true,cancelable:true});
      target.dispatchEvent(e);return e.defaultPrevented;
    };
    return {blocked:['contextmenu','dragstart','copy','selectstart'].map(t=>check(shield,t)),
            text:['contextmenu','copy','selectstart'].map(t=>check(bio,t)),
            noPointer:getComputedStyle(shield.previousElementSibling).pointerEvents==='none'};
  }""")
  assert behavior=={"blocked":[True,True,True,True],"text":[False,False,False],"noPointer":True},behavior

  # Every malicious, mixed-content or third-party URL must remain text-only.
  rejected=[
    "http://nnoicikkennbihjdoivt.supabase.co/storage/v1/object/public/sfc-media/people/test.webp",
    "https://example.invalid/portrait.webp",
    "https://nnoicikkennbihjdoivt.supabase.co/storage/v1/object/public/other/people/test.webp",
    "https://nnoicikkennbihjdoivt.supabase.co/storage/v1/object/public/sfc-media/private/test.webp",
    "https://nnoicikkennbihjdoivt.supabase.co/storage/v1/object/public/sfc-media/people/test.webp?token=secret",
    "javascript:alert(1)","data:image/png;base64,a","assets/other/photo.webp",
    "assets/people/../secrets.jpg","assets/people/photo.svg",
    "https://user:pass@nnoicikkennbihjdoivt.supabase.co/storage/v1/object/public/sfc-media/people/test.webp"
  ]
  for candidate in rejected:
    page.evaluate("""url=>SFC_PEOPLE_RECRUITMENT.setPeople([
      {id:'guarded',name:'TEST ONLY',position:'관리자',bio:'- 사진 없음',photo_url:url,visible:true}
    ])""",candidate)
    assert page.locator('#roleList .sfc-protected-media').count()==0,candidate
    expect(page.locator('#roleList .team-node-profile li')).to_have_count(1)

  # Photo missing from schema: an exact 42703 missing-column error triggers
  # a legacy fallback, not an empty people section and not repeated risky reads.
  page.evaluate("""async()=>{
    mock.peoplePhotoColumn=false;
    mock.people=[{id:'fallback',name:'가상 후보',position:'리서치',bio:'사진 없이 나타나는 프로필',photo_url:'https://example.invalid/not-allowed.webp',visible:true,sort_order:1}];
    await SFC_PUBLIC.load();
  }""")
  expect(page.locator('#roleList [data-person-id="fallback"] .team-node-name')).to_have_text("가상 후보")
  expect(page.locator('#roleList [data-person-id="fallback"] .sfc-protected-media')).to_have_count(0)
  previous=page.evaluate("mock.peoplePhotoReads")
  page.evaluate("SFC_PUBLIC.load()")
  assert page.evaluate("mock.peoplePhotoReads")==previous,"missing photo column should be cached"
  assert not page.evaluate("mock.calls.length || mock.uploads.length"),"Never write/upload to backend"

  # A genuine read error must not be confused with missing schema or leak stale profiles.
  page.evaluate("""async()=>{
    mock.readFailTable='cms_people'; await SFC_PUBLIC.load();
  }""")
  expect(page.locator('#roleList [data-person-id="fallback"]')).to_have_count(0)
  expect(page.locator('#roleList .team-node')).to_have_count(3)
  page.evaluate("mock.readFailTable=null")

  # Render an allowed but broken photo: only the photo disappears.
  page.evaluate("""()=>SFC_PEOPLE_RECRUITMENT.setPeople([
   {id:'broken',name:'가상 인물',position:'운영',bio:'- 공개 약력',visible:true,
    photo_url:'https://nnoicikkennbihjdoivt.supabase.co/storage/v1/object/public/sfc-media/people/broken.webp'}
  ])""")
  expect(page.locator('#roleList [data-person-id="broken"] .sfc-protected-media')).to_have_count(0)
  expect(page.locator('#roleList [data-person-id="broken"] .team-node-profile li')).to_have_count(1)
  for width in [360,390,768,1440]:
    page.set_viewport_size({"width":width,"height":900})
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
  assert not errors,errors
  context.close();browser.close()
finally:
 server.shutdown();server.server_close()
print("PASS People photo release: read path, missing-column fallback, URL policy, copy deterrence, accessibility, responsive and no writes")
