"""RH-B/C network-isolated synthetic Studio integration. No live writes."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import shutil
import re
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
checks=0
def ok(label):
 global checks
 checks+=1;print('PASS',label,flush=True)
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=shutil.which('chromium') or None,args=['--no-sandbox'])
  context=browser.new_context(reduced_motion='reduce')
  context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  context.add_init_script(path=str(ROOT/'tests/fixtures/supabase-mock.js'))
  page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
  page.goto(base+'/admin.html');expect(page.locator('#studioPanel')).to_be_visible()
  page.locator('#postKind').select_option('research');page.locator('#postTitle').fill('TEST ONLY editor')
  page.locator('#postBody').fill('Opening retained\n\nClosing retained')
  page.locator('#postBody').evaluate('e=>e.setSelectionRange(18,18)')
  page.locator('#openRichEditor').click();expect(page.locator('#richEditorDialog')).to_be_visible()
  expect(page.locator('#richExisting')).to_be_focused()
  for i,value in enumerate(['TEST heading A','TEST heading B']):page.locator('#richGrid th input').nth(i).fill(value)
  page.locator('#richGrid td input').nth(0).fill('Literal | delimiter')
  page.locator('#richGrid td input').nth(1).fill('1.200')
  page.locator('#richAddRow').click();page.locator('#richGrid tbody tr').nth(1).locator('input').nth(0).fill('Second row')
  page.locator('#richGrid tbody tr').nth(1).locator('input').nth(1).fill('unknown')
  page.locator('#richApply').click();expect(page.locator('#richEditorDialog')).to_be_hidden()
  body=page.locator('#postBody').input_value();assert 'Opening retained' in body and 'Closing retained' in body and 'Literal \\| delimiter' in body
  page.locator('#undoFormat').click();assert 'TEST heading' not in page.locator('#postBody').input_value()
  page.locator('#redoFormat').click();assert page.locator('#postBody').input_value()==body
  ok('table cells, rows and escaped delimiter insertion preserve text and undo/redo')
  page.locator('#postBody').evaluate('e=>e.setSelectionRange(23,23)')
  page.locator('#openRichEditor').click();expect(page.locator('#richExisting')).not_to_have_value('')
  page.locator('#richGrid tbody tr').first.locator('input').nth(1).fill('-2.500')
  page.locator('#richApply').click();assert '-2.500' in page.locator('#postBody').input_value()
  ok('existing table editing replaces only its exact range')
  page.locator('#postBody').evaluate('e=>e.setSelectionRange(e.value.length,e.value.length)')
  page.locator('#openRichEditor').click();page.locator('#richType').select_option('bars')
  page.locator('#richTitle').fill('TEST ONLY · % · period TEST')
  page.locator('#richGrid tbody input').nth(0).fill('TEST series')
  page.locator('#richGrid tbody input').nth(1).fill('NaN')
  page.locator('#richApply').click();expect(page.locator('#richEditorStatus')).to_contain_text('유한 숫자')
  expect(page.locator('#richGrid tbody input').nth(1)).to_have_value('NaN')
  page.locator('#richGrid tbody input').nth(1).fill('-0.2500');page.locator('#richGrid tbody input').nth(2).fill('unit %, period TEST, synthetic p.TEST')
  page.locator('#richApply').click();expect(page.locator('#richEditorDialog')).to_be_hidden()
  page.locator('#previewButton').click();expect(page.locator('#previewBody .sfc-rich-bar-value')).to_have_text('-0.2500')
  page.locator('#closePreview').click();ok('invalid graph stays editable, corrected decimal reaches shared Reader preview')
  page.locator('#postBody').evaluate('e=>e.setSelectionRange(e.value.length,e.value.length)')
  for kind in ['metrics','note','quote','formula']:
   page.locator('#openRichEditor').click();page.locator('#richType').select_option(kind)
   if kind=='metrics':
    page.locator('#richGrid tbody input').nth(0).fill('TEST metric');page.locator('#richGrid tbody input').nth(1).fill('3 units');page.locator('#richGrid tbody input').nth(2).fill('TEST period/source')
   else:page.locator('#richText').fill('TEST ONLY '+kind+'\nSecond line')
   page.locator('#richApply').click();expect(page.locator('#richEditorDialog')).to_be_hidden()
   page.locator('#postBody').evaluate('e=>e.setSelectionRange(e.value.length,e.value.length)')
  ok('metrics, note, quote and formula use data inputs without memorized markup')
  before=page.locator('#postBody').input_value()
  page.locator('#openRichEditor').click();page.locator('#richType').select_option('note');page.locator('#richText').fill('UNAPPLIED')
  page.keyboard.press('Escape');expect(page.locator('#openRichEditor')).to_be_focused();assert page.locator('#postBody').input_value()==before
  ok('Escape/cancel retains the host article and restores focus')
  page.locator('#openRichEditor').click()
  for width in [360,390,768,1440]:
   page.set_viewport_size({'width':width,'height':900})
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   assert page.locator('#richEditorDialog').bounding_box()['width']<=width
  page.screenshot(path='/tmp/sfc-rich-editor.png');page.locator('#richCancel').click()
  ok('component dialog fits four responsive viewports; data grid scrolls internally')
  page.locator('#saveDraft').click();expect(page.locator('#editorSavedAt')).to_have_text('서버에 저장됨')
  assert page.evaluate('mock.rows.some(r=>r.body.includes("-0.2500"))')
  page.locator('#newPost').click();page.locator('#postKind').select_option('research');page.locator('#postTitle').fill('TEST local recovery')
  page.locator('#postBody').fill(before+'\nUNSAVED recovery TEST');page.wait_for_timeout(500)
  page.reload();expect(page.locator('#studioPanel')).to_be_visible()
  page.locator('#recoverySelect').select_option(index=1);page.locator('#recoverWork').click()
  expect(page.locator('#postBody')).to_have_value(re.compile('UNSAVED recovery TEST'))
  ok('component article uses existing draft save and exact local recovery')
  page.locator('#postBody').fill(':::bars Invalid\nA | NaN\n:::end')
  expect(page.locator('#researchValidation')).to_be_visible();page.locator('#researchValidation button').first.click()
  expect(page.locator('#postBody')).to_be_focused()
  assert page.locator('#postBody').evaluate('e=>e.selectionStart')==0
  page.locator('#publishPost').click();expect(page.locator('#publicationReview')).to_be_hidden()
  ok('error locations navigate to author input and block publication')
  # Source changes while modal is open must not be overwritten, even programmatically.
  page.locator('#openRichEditor').click();page.locator('#richType').select_option('note');page.locator('#richText').fill('STALE')
  page.locator('#postBody').evaluate('e=>e.value="EXTERNAL CHANGE"');page.locator('#richApply').click()
  expect(page.locator('#richEditorStatus')).to_contain_text('편집 대상');assert page.locator('#postBody').input_value()=='EXTERNAL CHANGE'
  page.locator('#richCancel').click();ok('stale modal application cannot clobber a changed body')
  # Import stays draft-only, selected fields and review payload remain separate.
  page.locator('#openImporter').click();page.locator('#importType').select_option('qualitative')
  expect(page.locator('#importPrompt')).to_have_value(re.compile('수치가 없으면'))
  payload={'schema_version':'0.1','kind':'research','source':{'filename':'TEST ONLY'},'article':{'title':'TEST qualitative import','body':'## Question\nTEST ONLY source observation','research_author':'TEST synthetic author'},'evidence':[{'claim':'TEST observation','locator':'p.TEST','review_status':'needs_review'}],'references':[],'issues':[{'category':'AI suggestion','message':'TEST suggestion not author claim'}]}
  import json
  page.locator('#importText').fill(json.dumps(payload));page.locator('#validateImport').click()
  page.locator('[data-field="research_author"]').uncheck();page.locator('#applyImport').click()
  expect(page.locator('#researchAuthor')).to_have_value('');expect(page.locator('#importReview')).to_contain_text('TEST suggestion')
  n=page.evaluate('mock.calls.length');page.wait_for_timeout(2800);assert page.evaluate('mock.calls.length')==n
  page.locator('#saveDraft').click();expect(page.locator('#editorSavedAt')).to_have_text('서버에 저장됨')
  ok('qualitative import keeps optional fields, AI notes and first-manual-save gate')
  page.evaluate('window.savedRich=window.SFC_RESEARCH_RICH;window.SFC_RESEARCH_RICH=null')
  page.locator('#publishPost').click();expect(page.locator('#publicationReview')).to_be_hidden()
  expect(page.locator('#studioMessage')).to_contain_text('검증기를 불러오지 못했습니다')
  page.locator('#postBody').fill('TEST ONLY input retained without validator')
  expect(page.locator('#postBody')).to_have_value('TEST ONLY input retained without validator')
  expect(page.locator('#researchValidation')).to_contain_text('발행은 차단')
  page.evaluate('window.SFC_RESEARCH_RICH=window.savedRich')
  page.locator('#postBody').fill('TEST ONLY after validator recovery')
  ok('missing validator fails closed on publication while retaining editable source')
  # Studio B+ (Issue #35): TSV/CSV paste, live modal preview, row/col ops, outline jump, delete & split preview.
  page.locator('#postBody').fill('Intro paragraph')
  page.locator('#postBody').evaluate('e=>e.setSelectionRange(e.value.length,e.value.length)')
  page.locator('#openRichEditor').click()
  page.locator('#richPastePanel summary').click()
  page.locator('#richPasteInput').fill('항목\t2024\t2025\n매출\t100\t120\n영업이익\t15\t-5\n순이익\t10\t-8')
  page.locator('#richPasteApply').click()
  expect(page.locator('#richLivePreviewBody .sfc-rich-table tbody tr')).to_have_count(3)
  page.locator('#richGrid tbody tr').nth(1).locator('button[aria-label*="위로"]').click()
  expect(page.locator('#richGrid tbody tr').nth(0).locator('input').nth(0)).to_have_value('영업이익')
  page.locator('#richApply').click()
  expect(page.locator('#researchOutline')).to_be_visible()
  expect(page.locator('#researchOutline .rich-outline-chip')).to_have_count(1)
  ok('TSV 3x4 table paste, row reorder, live modal preview and outline chip work')
  page.locator('#postBody').evaluate('e=>e.setSelectionRange(e.value.length,e.value.length)')
  page.locator('#openRichEditor').click();page.locator('#richType').select_option('bars')
  page.locator('#richTitle').fill('시나리오 비교 · % · TEST')
  page.locator('#richPastePanel summary').click()
  page.locator('#richPasteInput').fill('상방,12.5,기준\n기본,4.0,중립\n하방,-6.5,위험\n극단,-11.2,스트레스')
  page.locator('#richPasteApply').click()
  expect(page.locator('#richLivePreviewBody .sfc-rich-bar.is-negative')).to_have_count(2)
  expect(page.locator('#richLivePreviewBody .sfc-rich-bar.is-positive')).to_have_count(2)
  page.locator('#richApply').click()
  expect(page.locator('#researchOutline .rich-outline-chip')).to_have_count(2)
  ok('CSV 4-item mixed positive/negative bar chart paste and live preview work')
  page.locator('#researchOutline .rich-outline-chip').nth(1).click()
  expect(page.locator('#richEditorDialog')).to_be_visible()
  expect(page.locator('#richDelete')).to_be_visible()
  page.locator('#richDelete').click()
  expect(page.locator('#researchOutline .rich-outline-chip')).to_have_count(1)
  page.locator('#undoFormat').click()
  expect(page.locator('#researchOutline .rich-outline-chip')).to_have_count(2)
  ok('outline chip jumps directly to component, delete removes it and undo restores it')
  page.locator('#splitPreviewToggle').click()
  expect(page.locator('#splitPreviewPane')).to_be_visible()
  expect(page.locator('#splitPreviewBody .sfc-rich-table')).to_be_visible()
  expect(page.locator('#splitPreviewBody .sfc-rich-bars')).to_be_visible()
  for width in [360,390,768,1440]:
   page.set_viewport_size({'width':width,'height':900})
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  page.locator('#splitPreviewToggle').click()
  expect(page.locator('#splitPreviewPane')).to_be_hidden()
  ok('live split Reader preview renders tables/charts and fits four responsive viewports')
  page.locator('#openImporter').click()
  page.locator('#importText').fill('```json\n'+json.dumps(payload)+'\n```')
  page.locator('#validateImport').click()
  expect(page.locator('#importResult')).to_contain_text('형식 검사 완료')
  page.locator('#closeImporter').click()
  ok('fenced ```json paste validates cleanly in Studio importer')
  page.locator('#postBody').evaluate('e=>e.setSelectionRange(e.value.length,e.value.length)')
  page.locator('#openRichEditor').click();page.locator('#richType').select_option('note');page.locator('#richText').fill('PRIVATE TEST UNAPPLIED')
  page.evaluate("mock.authEvent('SIGNED_OUT')")
  expect(page.locator('#studioLogin')).to_be_visible();expect(page.locator('#richEditorDialog')).to_be_hidden()
  expect(page.locator('#richText')).to_have_value('');expect(page.locator('#postBody')).to_have_value('')
  ok('session revocation clears article and unapplied component inputs')
  assert not errors,errors
  assert not page.evaluate("mock.calls.some(c=>c.payload?.status==='published')")
  context.close();browser.close()
finally:
 server.shutdown();server.server_close()
print(f'{checks} RH-B/C + Studio B+ scenarios passed; live services NOT RUN')
