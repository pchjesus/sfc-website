"""RH-E: six entirely synthetic research types, shared Studio/Reader output."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import json,shutil
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
cases=json.loads((ROOT/'tests/fixtures/research-cases.json').read_text())
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=shutil.which('chromium') or None,args=['--no-sandbox'])
  ctx=browser.new_context(reduced_motion='reduce')
  ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  ctx.add_init_script(path=str(ROOT/'tests/fixtures/supabase-mock.js'))
  studio=ctx.new_page();studio.on('dialog',lambda d:d.accept());errors=[];studio.on('pageerror',lambda e:errors.append(str(e)))
  studio.goto(base+'/admin.html');expect(studio.locator('#studioPanel')).to_be_visible()
  reader=ctx.new_page();reader.goto(base+'/#post-00000000-0000-4000-8000-000000000099')
  markup="el=>{const c=el.cloneNode(true);c.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));return c.innerHTML;}"
  for test in cases:
   payload=test['payload']
   studio.locator('#openImporter').click();studio.locator('#importType').select_option(test['type'])
   studio.locator('#importText').fill(json.dumps(payload));studio.locator('#validateImport').click();studio.locator('#applyImport').click()
   expect(studio.locator('#postBody')).to_have_value(payload['article']['body'])
   studio.locator('#previewButton').click();expected=studio.locator('#previewBody').evaluate(markup)
   article={**payload['article'],'kind':'research'}
   reader.evaluate('a=>SFC_READER.render(a,SFC_CMS)',article)
   assert reader.locator('#cmsPostBody').evaluate(markup)==expected,test['type']
   if test['type'] in ['qualitative','sparse']:expect(reader.locator('.sfc-rich-metric,.sfc-rich-bar-row')).to_have_count(0)
   for width in [360,390,768,1440]:
    reader.set_viewport_size({'width':width,'height':900});assert reader.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(test['type'],width)
   studio.locator('#closePreview').click();studio.locator('#saveDraft').click();expect(studio.locator('#editorSavedAt')).to_have_text('서버에 저장됨')
   assert studio.evaluate('(body)=>mock.rows.some(r=>r.body===body && r.status==="draft")',payload['article']['body'])
   print('PASS RH-E synthetic '+test['type']+': import, shared preview/Reader, four widths, draft only',flush=True)
  assert not errors,errors;assert not studio.evaluate('mock.calls.some(c=>c.payload?.status==="published")')
  ctx.close();browser.close()
finally:server.shutdown();server.server_close()
print('6 RH-E synthetic browser cases passed; original PDF/numbers/models NOT RUN')
