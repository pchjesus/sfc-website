"""Opt-in research table/graph presentation QA. Synthetic data, no production writes."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import shutil, re

ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=shutil.which('chromium') or None,args=['--no-sandbox'])
  context=browser.new_context(viewport={'width':1440,'height':900},reduced_motion='reduce')
  context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  context.add_init_script(path=str(ROOT/'tests/fixtures/supabase-mock.js'))
  page=context.new_page();errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base+'/admin.html');expect(page.locator('#studioPanel')).to_be_visible()
  body=page.locator('#postBody')
  page.locator('#postKind').select_option('research')
  page.locator('#postTitle').fill('TEST ONLY optional style')
  body.fill('INTRO\n\nOUTRO')
  body.evaluate('(e)=>{e.focus();e.setSelectionRange(e.value.length,e.value.length)}')
  page.locator('#openRichEditor').click()
  expect(page.locator('#richLayout')).to_have_value('row')
  page.locator('#richGrid thead input').nth(0).fill('항목')
  page.locator('#richGrid thead input').nth(1).fill('2025')
  page.locator('#richGrid tbody input').nth(0).fill('매출')
  page.locator('#richGrid tbody input').nth(1).fill('125')
  page.locator('#richLayout').select_option('column')
  expect(page.locator('#richPreview .sfc-rich-table.is-column-highlight')).to_be_visible()
  page.locator('#richAddRow').click()
  page.locator('#richLayout').select_option('row')
  page.on('dialog',lambda d:d.accept())
  page.locator('#richUndo').click()
  expect(page.locator('#richLayout')).to_have_value('column')
  expect(page.locator('#richPreview .sfc-rich-table.is-column-highlight')).to_be_visible()
  expect(page.locator('#richPreview .sfc-rich-table tbody th[scope="row"]')).to_have_text('매출')
  page.locator('#richApply').click()
  expect(body).to_have_value('INTRO\n\nOUTRO\n\n:::table-column\n| 항목 | 2025 |\n| --- | --- |\n| 매출 | 125 |\n:::end')
  page.locator('#previewButton').click()
  expect(page.locator('#previewBody .sfc-rich-table.is-column-highlight')).to_be_visible()
  page.locator('#previewBody .sfc-rich-table tbody th').first.click()
  expect(page.locator('#richLayout')).to_have_value('column')
  page.locator('#richLayout').select_option('row')
  expect(page.locator('#richPreview .sfc-rich-table.is-column-highlight')).to_have_count(0)
  page.locator('#richApply').click()
  assert ':::table-column' not in body.input_value(),'legacy Markdown restored when row emphasis selected'
  expect(page.locator('#previewBody .sfc-rich-table')).to_be_visible()
  page.locator('#closePreview').click()

  body.evaluate('(e)=>{e.focus();e.setSelectionRange(e.value.length,e.value.length)}')
  page.locator('#openRichEditor').click()
  page.locator('#richType').select_option('bars')
  page.locator('#richTitle').fill('TEST · % · 2025')
  page.locator('#richGrid tbody input').nth(0).fill('기본')
  page.locator('#richGrid tbody input').nth(1).fill('-3.250')
  page.locator('#richGrid tbody input').nth(2).fill('TEST ONLY')
  page.locator('#richAddRow').click()
  page.locator('#richGrid tbody tr').nth(1).locator('input').nth(0).fill('개선')
  page.locator('#richGrid tbody tr').nth(1).locator('input').nth(1).fill('+5.50')
  page.locator('#richLayout').select_option('vertical')
  expect(page.locator('#richPreview .sfc-rich-bars.is-vertical')).to_be_visible()
  expect(page.locator('#richPreview .sfc-rich-vertical-bar.is-negative')).to_have_count(1)
  expect(page.locator('#richPreview .sfc-rich-vertical-bar.is-positive')).to_have_count(1)
  page.locator('#richApply').click()
  assert ':::bars-vertical TEST · % · 2025' in body.input_value()
  assert '-3.250' in body.input_value() and '+5.50' in body.input_value()
  page.locator('#previewButton').click()
  expect(page.locator('#previewBody .sfc-rich-bars.is-vertical')).to_be_visible()
  for width in [360,390,768,1440]:
   page.set_viewport_size({'width':width,'height':900})
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
   expect(page.locator('#previewBody .sfc-rich-vertical-scroll')).to_be_visible()
  page.locator('#previewBody .sfc-rich-vertical-label').first.click()
  expect(page.locator('#richLayout')).to_have_value('vertical')
  page.locator('#richRefField summary').click()
  page.locator('#richRefValue').fill('10.50')
  page.locator('#richRefLabel').fill('가상 기준선')
  page.locator('#richMutedList .component-muted-btn').first.click()
  page.locator('#richGrid tbody input').first.fill('이름 변경')
  page.locator('#richGrid tbody tr').nth(1).locator('input').nth(1).fill('00000000000000000000000000000000000000005.50')
  expect(page.locator('#richMutedList .component-muted-btn').first).to_contain_text('이름 변경')
  expect(page.locator('#richMutedList .component-muted-btn').first).to_have_attribute('aria-pressed','true')
  expect(page.locator('#richPreview .sfc-rich-ref-legend')).to_contain_text('가상 기준선 (10.50)')
  expect(page.locator('#richPreview .sfc-rich-chart-note')).to_contain_text('비교 기준선 중')
  expect(page.locator('#richPreview .sfc-rich-vertical-detail').first).to_contain_text('[비강조]')
  assert page.locator('#richPreview .sfc-rich-vertical-ref').first.evaluate('(e)=>parseFloat(e.style.bottom)')==99.5
  for width in [360,390,768,1440]:
   page.set_viewport_size({'width':width,'height':900})
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
   expect(page.locator('#richPreview .sfc-rich-ref-legend')).to_be_visible()
   tracks=page.locator('#richPreview .sfc-rich-vertical-track').evaluate_all('(es)=>es.map(e=>e.getBoundingClientRect().top)')
   assert max(tracks)-min(tracks)<1,(width,tracks)
  label_colors=page.locator('#richPreview .sfc-rich-vertical-value').evaluate_all('(es)=>es.map(e=>getComputedStyle(e).color)')
  assert len(set(label_colors))==1,label_colors
  expect(page.locator('#richPreview .sfc-rich-vertical-ref')).to_have_count(2)
  expect(page.locator('#richPreview .sfc-rich-vertical-bar.is-muted')).to_have_count(1)
  page.locator('#richLayout').select_option('horizontal')
  expect(page.locator('#richPreview .sfc-rich-bar-ref')).to_have_count(2)
  expect(page.locator('#richPreview .sfc-rich-bar.is-muted')).to_have_count(1)
  page.locator('#richApply').click()
  assert ':::bars-vertical' not in body.input_value(),'horizontal bars serialize in legacy syntax'
  assert ':::bars TEST · % · 2025' in body.input_value()
  assert '::ref | 10.50 | 가상 기준선 | reference' in body.input_value()
  assert '| muted' in body.input_value()
  expect(page.locator('#previewBody .sfc-rich-ref-legend')).to_contain_text('가상 기준선 (10.50)')
  expect(page.locator('#previewBody .sfc-rich-bar.is-muted')).to_have_count(1)
  # Reopen from the common Reader and confirm persisted optional cues.
  page.locator('#previewBody .sfc-rich-bar-label').first.click()
  expect(page.locator('#richRefValue')).to_have_value('10.50')
  expect(page.locator('#richRefLabel')).to_have_value('가상 기준선')
  expect(page.locator('#richMutedList .component-muted-btn').first).to_have_attribute('aria-pressed','true')
  page.locator('#richApply').click()
  assert '::ref | 10.50 | 가상 기준선 | reference' in body.input_value()
  page.locator('#closePreview').click()
  saved=body.input_value()
  page.locator('#saveDraft').click()
  expect(page.locator('#editorSavedAt')).to_have_text(re.compile('서버에 저장됨|자동 임시저장 완료'),timeout=10000)
  assert page.evaluate('body=>mock.rows.some(r=>r.body===body)',saved)
  page.locator('#newPost').click()
  page.locator('.admin-post-item',has_text='TEST ONLY optional style').click()
  expect(body).to_have_value(saved)
  page.locator('#previewButton').click()
  expect(page.locator('#previewBody .sfc-rich-ref-legend')).to_contain_text('가상 기준선 (10.50)')
  expect(page.locator('#previewBody .sfc-rich-bar.is-muted')).to_have_count(1)
  assert not errors,errors
  assert not page.evaluate("mock.calls.some(c=>c.payload?.status==='published')")
  context.close();browser.close()
finally:
 server.shutdown();server.server_close()
print('PASS RH-C styles + RP-3: reversible table/graph axes, ::ref line, muted bars, Reader parity and 4 widths')
