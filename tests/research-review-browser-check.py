"""RP-4H3 synthetic private review. Local browser and mocked posts only."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import shutil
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
  fixture=(ROOT/'tests/fixtures/supabase-mock.js').read_text()
  context.add_init_script(script=fixture+"\nif(localStorage.mockRows)mock.rows=JSON.parse(localStorage.mockRows);")
  page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));reject=[];page.on('dialog',lambda d:d.dismiss() if reject else d.accept())
  page.goto(base+'/admin.html');expect(page.locator('#studioPanel')).to_be_visible()
  import json
  page.set_default_timeout(12000)
  ri={"schema_version":"0.1","kind":"research","source":{"filename":"PRIVATE-TEST"},
      "article":{"title":"TEST ONLY local review","body":"Synthetic body"},
      "evidence":[{"claim":"PRIVATE-TEST evidence","review_status":"unverified"}],
      "references":[{"citation":"TEST citation","locator":"PRIVATE-TEST locator"},{"citation":"PRIVATE-TEST reference"}],
      "issues":[{"severity":"info","category":"Synthetic","message":"PRIVATE-TEST issue"}]}
  page.click('#openImporter');page.fill('#importText',json.dumps(ri));page.click('#validateImport')
  page.click('#applyImport')
  expect(page.locator('#limitationsHint')).to_be_visible()
  expect(page.locator('#postBody')).to_have_value('Synthetic body')
  expect(page.locator('#edition')).to_have_value('PRIVATE-TEST')
  expect(page.locator('#approver')).to_have_value('test@example.invalid')
  expect(page.locator('#scope')).to_have_value('full')
  expect(page.locator('#date')).to_have_value(page.evaluate("new Date().toLocaleDateString('sv-SE')"))
  page.click('#importReviewContent details.review-advanced summary')
  page.locator('#importReview details.review-advanced summary').first.click()
  for width in [360,390,768,1440]:
   page.set_viewport_size(dict(width=width,height=900))
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
   assert page.evaluate("['resolveAllReview','sealReview','insertReferences'].every(id=>document.getElementById(id).offsetHeight>=44)"),width
  expect(page.locator('#insertReferences')).to_be_disabled()
  page.locator('#importReviewContent fieldset input').first.check()
  with page.expect_event('dialog') as confirmation:
   page.click('#insertReferences')
  assert 'TEST citation' in confirmation.value.message and 'PRIVATE-TEST' not in confirmation.value.message
  expect(page.locator('#postBody')).to_have_value('Synthetic body\n\n# 참고문헌\n- TEST citation')
  page.click('#undoFormat')
  expect(page.locator('#postBody')).to_have_value('Synthetic body')
  page.click('#saveDraft')
  expect(page.locator('#editorSavedAt')).to_have_text('서버에 저장됨')
  def blocked():
   page.click('#publishPost');expect(page.locator('#publicationReview')).to_be_hidden()
   expect(page.locator('#importReview')).to_be_focused()
   expect(page.locator('#reviewState')).to_have_text(page.locator('#studioMessage').inner_text())
   assert not page.evaluate("mock.calls.some(c=>c.payload.status==='published')")
  blocked()
  panel=page.locator('#importReview')
  panel.locator('select[aria-label="카테고리"]').select_option('Synthetic')
  assert panel.locator('article').count()==1
  panel.locator('select[aria-label="카테고리"]').select_option('')
  panel.locator('[type=search]').fill('evidence')
  assert panel.locator('article').count()==1
  panel.locator('[type=search]').fill('')
  page.select_option('[data-item=issues-1] [data-review=group]','block')
  for field in ['web','names','pdf','thirdParty','original']: page.check('#'+field)
  page.click('#sealReview')
  expect(page.locator('#studioMessage')).to_contain_text('미해결')
  blocked()
  reject.append(True)
  with page.expect_event('dialog') as confirmation: page.click('#resolveAllReview')
  assert '미확인 항목 2건' in confirmation.value.message
  assert panel.locator('[data-review=decision]').evaluate_all("els=>els.map(e=>e.value)")==['pending']*2
  reject.clear();page.click('#resolveAllReview')
  expect(page.locator('#resolveAllReview')).to_be_disabled()
  page.fill('#edition','PRIVATE-TEST v1')
  for item in panel.locator('article').all():
   expect(item.locator('[data-review=owner]')).to_have_value('test@example.invalid')
   expect(item.locator('[data-review=decision]')).to_have_value('resolved')
   assert item.locator('small').inner_text()
  expect(page.locator('#pdf')).to_be_checked()
  page.uncheck('#pdf');page.click('#sealReview')
  expect(page.locator('#studioMessage')).to_contain_text('권리')
  blocked()
  page.fill('#approver','');page.fill('#date','')
  page.check('#pdf');page.click('#sealReview')
  expect(page.locator('#approver')).to_have_value('test@example.invalid')
  expect(page.locator('#date')).to_have_value(page.evaluate("new Date().toLocaleDateString('sv-SE')"))
  expect(page.locator('#reviewState')).to_contain_text('확정됨')
  page.locator('#importReview details.review-advanced').first.evaluate('el=>el.open=true')
  page.fill('#sourceSha','a'*64)
  expect(page.locator('#publishAfterReview')).to_be_hidden()
  expect(page.locator('#pdf')).to_be_checked()
  expect(page.locator('#resolveAllReview')).to_be_disabled()
  blocked();page.click('#sealReview')
  expect(page.locator('#publishAfterReview')).to_be_visible()
  with page.expect_download() as download: page.click('#exportReviewBundle')
  bundle=download.value.path()
  assert json.loads(bundle.read_text())['bundle_version']=='1.0'
  for field in ['#postTitle','#postExcerpt']:
   original=page.input_value(field)
   page.fill(field,'Changed synthetic text')
   expect(page.locator('#reviewState')).to_contain_text('만료')
   blocked();page.fill(field,original)
   page.set_input_files('#readReviewBundle',bundle)
   expect(page.locator('#reviewState')).to_contain_text('확정됨')
  page.fill('#postBody','Changed before PDF')
  expect(page.locator('#pdf')).to_be_checked()
  page.set_input_files('#postPdfFile',dict(name='fixture.pdf',mimeType='application/pdf',buffer=b'%PDF-TEST'))
  expect(page.locator('#reviewState')).to_contain_text('만료')
  for field in ['pdf','thirdParty','original']: expect(page.locator('#'+field)).not_to_be_checked()
  expect(page.locator('#names')).to_be_checked()
  blocked();page.set_input_files('#postPdfFile',[])
  page.fill('#postBody','Synthetic body')
  page.set_input_files('#readReviewBundle',bundle)
  expect(page.locator('#reviewState')).to_contain_text('확정됨')
  page.fill('#researchAuthor','Changed author')
  expect(page.locator('#names')).not_to_be_checked()
  expect(page.locator('#pdf')).to_be_checked()
  blocked();page.fill('#researchAuthor','')
  page.set_input_files('#readReviewBundle',bundle)
  expect(page.locator('#reviewState')).to_contain_text('확정됨')
  page.fill('#postBody','Changed synthetic body')
  expect(page.locator('#reviewState')).to_contain_text('만료')
  assert page.is_checked('#pdf')
  expect(panel.locator('[data-item=issues-1] [data-review=decision]')).to_have_value('resolved')
  blocked()
  page.fill('#edition','different edition')
  page.set_input_files('#readReviewBundle',bundle)
  expect(page.locator('#edition')).to_have_value('PRIVATE-TEST v1')
  expect(page.locator('#reviewState')).to_contain_text('만료')
  for field in ['names','pdf','thirdParty','original']: expect(page.locator('#'+field)).not_to_be_checked()
  expect(panel.locator('[data-item=issues-1] [data-review=decision]')).to_have_value('resolved')
  blocked()
  page.fill('#postBody','Synthetic body')
  page.set_input_files('#readReviewBundle',bundle)
  expect(page.locator('#reviewState')).to_contain_text('확정됨')
  page.click('#publishAfterReview');expect(page.locator('#publicationReview')).to_be_visible()
  expect(page.locator('#publicationChecks input')).to_have_count(1)
  for check in page.locator('#publicationChecks input').all(): check.check()
  page.click('#confirmPublication');expect(page.locator('#editorMode')).to_contain_text('게시됨')
  saved=json.dumps(page.evaluate('[mock.calls,mock.rows,JSON.stringify(sessionStorage)]'))
  for private in ['PRIVATE-TEST','bundle_version','review_status','approver','fingerprint']: assert private not in saved
  # A separate tab has only the public row, never the first tab's decisions.
  page.evaluate('localStorage.mockRows=JSON.stringify(mock.rows)')
  other=context.new_page()
  other.on('dialog',lambda d:d.accept())
  other.on('pageerror',lambda e:errors.append(str(e)))
  other.set_default_timeout(12000)
  other.goto(base+'/admin.html')
  other.locator('.admin-post-item').filter(has_text='TEST ONLY local review').click()
  expect(other.locator('#importReviewContent')).to_contain_text('검수 파일')
  expect(other.locator('#resetMissingBundle')).to_be_visible()
  other.click('#publishPost');expect(other.locator('#publicationReview')).to_be_hidden()
  other.set_input_files('#readReviewBundle',bundle)
  expect(other.locator('#reviewState')).to_contain_text('확정됨')
  other.fill('#researchSector','TEST ONLY metadata')
  expect(other.locator('#reviewState')).to_contain_text('만료')
  other.click('#publishPost');expect(other.locator('#publicationReview')).to_be_hidden()
  other.close()
  # Verify lost-bundle escape hatch unblocks editing a published article in a fresh tab.
  escape=context.new_page()
  exit_dialogs=[];cancel_exit=[]
  def escape_dialog(d):
   exit_dialogs.append(d.message)
   if cancel_exit: d.dismiss()
   else: d.accept()
  escape.on('dialog',escape_dialog)
  escape.on('pageerror',lambda e:errors.append(str(e)))
  escape.set_default_timeout(12000)
  escape.goto(base+'/admin.html')
  escape.locator('.admin-post-item').filter(has_text='TEST ONLY local review').click()
  escape.click('#resetMissingBundle')
  expect(escape.locator('#resetMissingBundle')).to_be_hidden()
  for field in ['web','names','pdf','thirdParty','original']: escape.check('#'+field)
  escape.click('#sealReview')
  expect(escape.locator('#reviewState')).to_contain_text('확정됨')
  cancel_exit.append(True)
  escape.click('#studioLogout')
  assert '비공개 검수 기록' in exit_dialogs[-1]
  expect(escape.locator('#studioPanel')).to_be_visible()
  escape.locator('.studio-top-actions a[href^="index.html"]').click()
  assert '비공개 검수 기록' in exit_dialogs[-1] and '홈페이지' in exit_dialogs[-1]
  expect(escape.locator('#studioPanel')).to_be_visible()
  escape.close()
  page.click('#trashPost');expect(page.locator('#restorePost')).to_be_visible()
  page.uncheck('#web')
  page.click('#restorePost');expect(page.locator('#publicationReview')).to_be_hidden()
  assert not errors,errors
  ok('rights, queue, unresolved block, stale edit, private bundle and clean public payload')
  browser.close()
finally:
 server.shutdown()
