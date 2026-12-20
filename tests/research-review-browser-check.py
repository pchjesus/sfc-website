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
  page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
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
  def rights():
   page.fill('#edition','PRIVATE-TEST v1')
   page.select_option('#scope','summary')
   for field in ['web','names','pdf','thirdParty','original']: page.check('#'+field)
   page.fill('#approver','PRIVATE-TEST');page.fill('#date','2025-01-01');page.fill('#note','PRIVATE-TEST')
  rights();page.click('#sealReview')
  expect(page.locator('#studioMessage')).to_contain_text('미해결')
  blocked()
  for item in panel.locator('article').all():
   item.locator('[data-review=owner]').fill('PRIVATE-TEST')
   item.locator('[data-review=note]').fill('PRIVATE-TEST checked')
   item.locator('[data-review=decision]').select_option('resolved')
  page.uncheck('#pdf');page.click('#sealReview')
  expect(page.locator('#studioMessage')).to_contain_text('권리')
  blocked()
  page.check('#pdf');page.click('#sealReview')
  expect(page.locator('#reviewState')).to_contain_text('확정됨')
  with page.expect_download() as download: page.click('#exportReviewBundle')
  bundle=download.value.path()
  assert json.loads(bundle.read_text())['bundle_version']=='1.0'
  page.fill('#postBody','Changed synthetic body')
  expect(page.locator('#reviewState')).to_contain_text('만료')
  assert not page.is_checked('#pdf')
  blocked()
  page.fill('#edition','different edition')
  page.set_input_files('#readReviewBundle',bundle)
  expect(page.locator('#edition')).to_have_value('PRIVATE-TEST v1')
  expect(page.locator('#reviewState')).to_contain_text('만료')
  expect(panel.locator('[data-item=issues-1] [data-review=decision]')).to_have_value('pending')
  blocked()
  page.fill('#postBody','Synthetic body')
  page.set_input_files('#readReviewBundle',bundle)
  expect(page.locator('#reviewState')).to_contain_text('확정됨')
  page.click('#publishPost');expect(page.locator('#publicationReview')).to_be_visible()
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
  other.click('#publishPost');expect(other.locator('#publicationReview')).to_be_hidden()
  other.set_input_files('#readReviewBundle',bundle)
  expect(other.locator('#reviewState')).to_contain_text('확정됨')
  other.fill('#researchSector','TEST ONLY metadata')
  expect(other.locator('#reviewState')).to_contain_text('만료')
  other.click('#publishPost');expect(other.locator('#publicationReview')).to_be_hidden()
  other.close()
  page.click('#trashPost');expect(page.locator('#restorePost')).to_be_visible()
  page.uncheck('#web')
  page.click('#restorePost');expect(page.locator('#publicationReview')).to_be_hidden()
  assert not errors,errors
  ok('rights, queue, unresolved block, stale edit, private bundle and clean public payload')
  browser.close()
finally:
 server.shutdown()
