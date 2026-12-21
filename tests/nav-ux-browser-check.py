"""NAV-1/2/3: synthetic, network-isolated discovery tests (not production analytics)."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT)))
Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}"

with sync_playwright() as p:
    browser = p.chromium.launch()
    for width in [360, 390, 768, 1440]:
        context = browser.new_context(viewport={"width":width,"height":900}, reduced_motion="reduce")
        context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
        context.add_init_script(path=str(ROOT/"tests/fixtures/supabase-mock.js"))
        context.add_init_script("window.mock.mode='anonymous'")
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.goto(base)
        expect(page.locator("#navLinks button")).to_have_count(7)
        expect(page.locator(".home-shortcuts-grid a")).to_have_count(4)
        assert page.locator(".home-shortcuts-grid a").evaluate_all(
            "(xs)=>xs.map(x=>x.getAttribute('href')).join(',')"
        ) == "#research,#activities,#recruitment,#about"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), width

        if width <= 760:
            assert page.locator("#hero").bounding_box()["height"] <= 560, width
            expect(page.locator("#navLinks")).to_have_attribute("inert", "")
            page.locator("#menuToggle").click()
            expect(page.locator("#menuToggle")).to_have_attribute("aria-expanded", "true")
            expect(page.locator("#navLinks")).not_to_have_attribute("inert", "")
            expect(page.locator('#navLinks [data-page="research"]')).to_be_visible()
            page.locator('#navLinks [data-page="research"]').click()
            expect(page.locator("#research")).to_be_visible()
            expect(page.locator("#menuToggle")).to_have_attribute("aria-expanded", "false")
            page.locator("#menuToggle").click()
            page.keyboard.press("Escape")
            expect(page.locator("#menuToggle")).to_have_attribute("aria-expanded", "false")
            page.evaluate("navigate('home')")
            expect(page.locator("#home")).to_be_visible()
        else:
            expect(page.locator("#navLinks")).not_to_have_attribute("inert", "")

        page.locator('.home-shortcuts-grid a[href="#activities"]').click()
        expect(page.locator("#activities")).to_be_visible()
        expect(page.locator('#navLinks button[data-page="activities"]')).to_have_attribute("aria-current","page")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), width
        # Every public route, including short pages and the Reader, uses
        # document scroll position, not a route-specific allowlist.
        progress_ok = """() => {
          const root=document.scrollingElement, bar=document.getElementById('readingProgress');
          const max=Math.max(0,root.scrollHeight-root.clientHeight);
          const expected=max>1?Math.max(0,Math.min(1,root.scrollTop/max)):0;
          // display:none has computed transform "none", even with an inline scaleX(0).
          if(max<=1)return bar.hidden&&getComputedStyle(bar).display==='none';
          if(bar.hidden||getComputedStyle(bar).display==='none')return false;
          const actual=new DOMMatrix(getComputedStyle(bar).transform).a;
          return Math.abs(actual-expected)<0.012;
        }"""
        for route in ["home","about","research","activities","people","recruitment","updates","reader-demo-0"]:
            page.evaluate("(route)=>navigate(route)",route)
            page.wait_for_function("route=>document.querySelector('.view.active')?.id===(route==='reader-demo-0'?'post':route)",arg=route)
            page.wait_for_function(progress_ok)
            print(f"PASS progress route {width}px {route}",flush=True)
            # Scroll the real document; if it fits, the progress line stays hidden.
            for fraction in [0,0.5,1]:
                page.evaluate("f=>window.scrollTo({top:(document.scrollingElement.scrollHeight-document.scrollingElement.clientHeight)*f,behavior:'instant'})",fraction)
                page.wait_for_function(progress_ok)
            page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
            page.wait_for_function(progress_ok)
        # Changing content height without scroll must refresh the fraction.
        page.evaluate("navigate('home')")
        page.wait_for_function("document.querySelector('#home').classList.contains('active')")
        page.evaluate("window.scrollTo({top:document.scrollingElement.scrollHeight/2,behavior:'instant'})")
        page.wait_for_function(progress_ok)
        page.evaluate("()=>{const e=document.createElement('div');e.id='progressTestSpacer';e.style.height='1600px';document.querySelector('#home').append(e)}")
        page.wait_for_function(progress_ok)
        page.evaluate("document.getElementById('progressTestSpacer').remove()")
        page.wait_for_function(progress_ok)
        page.set_viewport_size({"width":width,"height":1100})
        page.wait_for_function(progress_ok)
        page.set_viewport_size({"width":width,"height":900})
        page.wait_for_function(progress_ok)
        assert not errors, (width, errors)
        print(f"PASS NAV: links, bilingual navigation, mobile drawer, viewport {width}px")
        context.close()

    # Verify 연구 기록 / ARCHIVE tab naming, #archive alias, and zero DEMO flash while loading live research
    context = browser.new_context(viewport={"width":1440,"height":900}, reduced_motion="reduce")
    context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    context.add_init_script(path=str(ROOT/"tests/fixtures/supabase-mock.js"))
    context.add_init_script("""
      window.mock.mode='anonymous';
      window.mock.readDelay=350;
      window.mock.rows=[{
        id:'11111111-1111-4111-8111-111111111111',
        kind:'research',status:'published',deleted_at:null,scheduled_at:null,
        published_at:'2026-12-20T00:00:00Z',
        title:'합성 공개 연구 — 로딩 테스트',excerpt:'합성 요약',body:'# 개요\\n합성 본문',
        research_sector:'금융',research_company:'가상기업',research_author:'SFC 테스트'
      }];
    """)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(base + "/#archive")
    expect(page.locator("#research")).to_be_visible()
    expect(page.locator("#research h1")).to_have_text("Archive.")
    expect(page.locator('#navLinks [data-page="research"] .nav-label')).to_have_text("연구 기록")
    expect(page.locator('#navLinks [data-page="research"] .nav-english')).to_have_text("ARCHIVE")
    assert page.title() == "Archive | Sangmyung Financial Club", page.title()
    # During delayed Supabase load, temporary DEMO content must never flash
    loading_text = page.locator("#researchWorkbench").inner_text()
    assert "불러오는 중" in loading_text and "예시 자료" not in loading_text and "DEMO /" not in loading_text and "SAMPLE" not in loading_text, loading_text
    expect(page.locator("#archiveMode")).to_have_text("OFFICIAL / PUBLISHED")
    expect(page.locator("#archiveResults")).to_contain_text("합성 공개 연구 — 로딩 테스트")
    page.evaluate("navigate('updates')")
    expect(page.locator("#updates")).to_be_visible()
    expect(page.locator("#updatesFilters")).to_contain_text("연구 기록")
    expect(page.locator("#updatesFilters")).not_to_contain_text("리서치")
    expect(page.locator("#updatesList .cms-card-type").first).to_have_text("연구 기록 / SFC")
    assert not errors, errors
    print("PASS ARCHIVE: 연구 기록/ARCHIVE label, #archive alias, zero DEMO flash, and Updates label sync")
    context.close()

    browser.close()
server.shutdown()
