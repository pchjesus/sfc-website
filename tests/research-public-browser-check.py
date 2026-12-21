"""RH-D: synthetic public Archive/Home/Reader. External network denied."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import shutil
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
count=0
def ok(name):
 global count
 count+=1;print('PASS',name,flush=True)
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=shutil.which('chromium') or None,args=['--no-sandbox'])
  ctx=browser.new_context(reduced_motion='reduce')
  ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  ctx.add_init_script(path=str(ROOT/'tests/fixtures/supabase-mock.js'))
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base+'/#research');expect(page.locator('#archiveResults .archive-report')).to_have_count(4)
  image=page.locator('.featured-photo img').get_attribute('src')
  initial=page.locator('.featured-copy').text_content();ok('zero official reports retain honest DEMO and approved photo')
  seed="""async n=>{mock.rows=Array.from({length:n},(_,i)=>({id:'00000000-0000-4000-8000-'+String(i+1).padStart(12,'0'),kind:'research',title:'TEST ONLY report '+(i+1),status:'published',deleted_at:null,scheduled_at:null,published_at:'2025-01-01T00:00:00Z',excerpt:'TEST ONLY summary',body:'## TEST ONLY question\\nTEST ONLY method\\n## TEST ONLY limitation\\nTEST ONLY caveat',research_method:'TEST ONLY method',research_limitations:'TEST ONLY caveat',research_sector:i%2?'TEST B':'TEST A',attachment_url:null}));await SFC_PUBLIC.load();}"""
  for n in [1,5,20]:
   page.evaluate(seed,n);expect(page.locator('#archiveResults .archive-report')).to_have_count(min(n,6))
   expect(page.locator('#archivePager')).to_be_visible() if n>6 else expect(page.locator('#archivePager')).to_be_hidden()
   if n<=5:
    expect(page.locator('#archiveTools')).to_be_hidden();page.locator('#archiveToolsToggle').click();expect(page.locator('#archiveSearch')).to_be_focused()
    expect(page.locator('#archiveTools')).to_be_visible();page.locator('#archiveToolsToggle').click();expect(page.locator('#archiveTools')).to_be_hidden()
   else:expect(page.locator('#archiveTools')).to_be_visible()
   assert page.locator('.featured-photo img').get_attribute('src')==image
   assert page.locator('.featured-work').get_attribute('href').startswith('#post-')
   ok(f'{n} public reports: adaptive controls/pager and Home photo/link')
  page.evaluate(seed,1)
  page.locator('#archiveToolsToggle').click();page.locator('#archiveSearch').fill('NO MATCH')
  expect(page.locator('#archiveCount')).to_contain_text('0 REPORTS');expect(page.locator('#archiveTools')).to_be_visible()
  assert 'sfcq=' in page.url
  page.locator('#archiveReset').click();expect(page.locator('#archiveResults .archive-report')).to_have_count(1)
  page.evaluate("history.pushState({},'', '?sfcq=TEST#research');dispatchEvent(new PopStateEvent('popstate'))")
  expect(page.locator('#archiveSearch')).to_have_value('TEST');expect(page.locator('#archiveTools')).to_be_visible()
  ok('small-library active queries remain visible and history-compatible')
  page.evaluate(seed,1);page.evaluate("navigate('updates')")
  research_filter=page.locator('#updatesFilters button[data-value="research"]')
  expect(research_filter).to_have_text('연구 기록')
  research_filter.click()
  expect(page.locator('#updatesList .cms-card')).to_have_count(1)
  expect(page.locator('#updatesList .cms-card-type')).to_have_text('연구 기록 / SFC')
  ok('Updates research filter and published badge use the same Archive terminology')
  page.evaluate("navigate('home')")
  page.locator('.featured-work').click();expect(page.locator('#cmsPostTitle')).to_contain_text('TEST ONLY report')
  assert page.locator('#cmsPostBody').inner_text().count('TEST ONLY method')==1
  assert page.locator('#cmsPostBody').inner_text().count('TEST ONLY caveat')==1
  expect(page.locator('#researchPdfFrame')).not_to_have_attribute('src',__import__('re').compile('.+'))
  ok('Home opens actual Reader, methods/caveats are not duplicated, no mandatory PDF')
  raw='## TEST ONLY\n| Column A | Column B |\n| --- | --- |\n| text | 1 |\n:::bars TEST ONLY % / 2020 / p.TEST\n'+('Long label '*20)+' | -0.2500 | unit %, TEST period/source\n:::end'
  page.evaluate('(body)=>SFC_READER.render({kind:"research",title:"TEST ONLY responsive",body},SFC_CMS)',raw)
  for width in [360,390,768,1440]:
   page.set_viewport_size({'width':width,'height':900})
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
   scroll=page.locator('.sfc-rich-table-scroll');scroll.focus();page.keyboard.press('ArrowRight')
   expect(scroll).to_be_focused();expect(page.locator('.sfc-rich-bar-value')).to_have_text('-0.2500')
  page.evaluate('document.body.style.zoom="2"');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.evaluate('document.body.style.zoom=""')
  page.screenshot(path='/tmp/sfc-rich-reader.png');ok('tables/long chart labels at four widths, keyboard and 200% desktop zoom')
  page.evaluate(seed,0);page.evaluate("navigate('home')")
  assert page.locator('.featured-copy').text_content()==initial
  assert page.locator('.featured-photo img').get_attribute('src')==image
  expect(page.locator('#homeLiveResearch')).to_be_hidden();ok('removal restores original Home SAMPLE copy and picture')
  assert not errors,errors;assert not page.evaluate('mock.calls.length')
  ctx.close();browser.close()
finally:server.shutdown();server.server_close()
print(f'{count} RH-D scenarios passed; actual security/files NOT RUN')
