"""Integrated RH-C Studio B+ QA. Isolated synthetic data; never contacts production Supabase."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import json

ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
try:
 with sync_playwright() as p:
  browser=p.chromium.launch()
  context=browser.new_context(viewport={'width':1440,'height':900},reduced_motion='reduce')
  context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  context.add_init_script(path=str(ROOT/'tests/fixtures/supabase-mock.js'))
  page=context.new_page()
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base+'/admin.html')
  expect(page.locator('#studioPanel')).to_be_visible()
  body=page.locator('#postBody')
  page.locator('#postKind').select_option('research')
  page.locator('#postTitle').fill('TEST ONLY integrated research')

  # New headings / enumerated list are reversible and preserve natural lines.
  body.fill('첫 줄\n둘째 줄')
  body.evaluate('el=>el.setSelectionRange(0,el.value.length)')
  page.locator('[data-format="1. "]').click()
  expect(body).to_have_value('1. 첫 줄\n2. 둘째 줄')
  page.locator('#undoFormat').click()
  expect(body).to_have_value('첫 줄\n둘째 줄')
  body.evaluate('el=>el.setSelectionRange(0,el.value.length)')
  page.locator('[data-format="### "]').click()
  expect(body).to_have_value('### 첫 줄\n### 둘째 줄')
  page.locator('#undoFormat').click()
  expect(body).to_have_value('첫 줄\n둘째 줄')

  body.fill('2024. 3Q 실적 리뷰\n12.  31. 기준\n1. 첫 항목')
  body.evaluate('el=>el.setSelectionRange(0,el.value.length)')
  page.locator('[data-format="### "]').click()
  expect(body).to_have_value('### 2024. 3Q 실적 리뷰\n### 12.  31. 기준\n### 첫 항목')
  page.locator('#undoFormat').click()

  table='| 항목 | 2024 | 2025 |\n| --- | --- | --- |\n| 매출 | 120 | 140 |\n| 이익 | -4 | 7 |'
  chart=':::bars TEST 가상 비교\nA | -3.2 | TEST\nB | 4.1 | TEST\n:::end'
  body.fill('# TEST 연구\n\n'+table+'\n\n'+chart)
  page.locator('#splitPreviewToggle').click()
  expect(page.locator('#splitPreviewPane')).to_be_visible()
  expect(page.locator('#splitPreviewBody .sfc-rich-table tbody tr')).to_have_count(2)
  expect(page.locator('#splitPreviewBody .sfc-rich-bar')).to_have_count(2)
  expect(page.locator('#bodyWorkspace')).to_have_class('studio-body-workspace split-active')
  page.locator('#postTitle').fill('TEST ONLY revised title')
  expect(page.locator('#splitPreviewTitle')).to_have_text('TEST ONLY revised title')
  for width in [1440,768,390,360]:
   page.set_viewport_size({'width':width,'height':900})
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
   expect(page.locator('#splitPreviewBody .sfc-rich-table')).to_be_visible()
  page.locator('#splitPreviewToggle').click()
  expect(page.locator('#splitPreviewPane')).to_be_hidden()
  expect(page.locator('#splitPreviewBody')).to_be_empty()

  # The embedded Reader is the same underlying shared article renderer.
  page.locator('#previewButton').click()
  expect(page.locator('#previewBody .sfc-rich-table tbody tr')).to_have_count(2)
  expect(page.locator('#previewBody .sfc-rich-bar')).to_have_count(2)
  page.locator('#closePreview').click()

  # Whole fenced AI output accepted; non-JSON language and public status rejected.
  valid={'schema_version':'0.1','kind':'research','source':{'filename':'TEST ONLY'},
         'article':{'title':'TEST ONLY JSON','body':'## TEST\nSynthetic evidence only'},
         'evidence':[],'references':[],'issues':[]}
  payload=json.dumps(valid,ensure_ascii=False)
  page.locator('#openImporter').click()
  page.locator('#importText').fill('```json\n'+payload+'\n```')
  page.locator('#validateImport').click()
  expect(page.locator('#importResult')).to_contain_text('형식 검사 완료')
  page.locator('#importText').fill('```javascript\n'+payload+'\n```')
  page.locator('#validateImport').click()
  expect(page.locator('#importResult')).to_contain_text('유효한 JSON')
  page.locator('#closeImporter').click()

  # Revocation clears draft as well as any rendered preview.
  page.evaluate("mock.authEvent('SIGNED_OUT')")
  expect(page.locator('#studioLogin')).to_be_visible()
  expect(page.locator('#splitPreviewPane')).to_be_hidden()
  expect(page.locator('#splitPreviewBody')).to_be_empty()
  expect(body).to_have_value('')
  assert not page.evaluate("mock.calls.some(c=>c.payload?.status==='published')")
  assert not errors,errors
  context.close()
  browser.close()
finally:
 server.shutdown()
 server.server_close()
print('PASS RH-C B+ integrated: reversible formats, live responsive Reader, fenced JSON guards, auth clear (mock only)')
