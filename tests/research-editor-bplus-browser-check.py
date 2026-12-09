"""RH-C B+ (issue #35) network-isolated synthetic Studio table/chart editing. No live writes."""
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
PASTE="(el,text)=>{const data=new DataTransfer();data.setData('text/plain',text);return el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));}"
MARKUP="el=>{const copy=el.cloneNode(true);copy.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));return copy.innerHTML;}"
OUTER="el=>{const copy=el.cloneNode(true);copy.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));return copy.outerHTML;}"
STYLE="(el,selectors)=>selectors.map(s=>{const c=getComputedStyle(el.querySelector(s));return [s,c.fontSize,c.lineHeight,c.fontWeight,c.color,c.backgroundColor,c.paddingTop,c.paddingLeft].join('|');})"
PARSE="raw=>{const r=window.SFC_RESEARCH_RICH.parse(raw);return {ok:r.ok,blocks:r.blocks};}"
HEAD=['구분','2022','2023','2024']
ROWS=[['가상 A사','4.2','5.1','6.3'],['가상 B사','-1.5','0.8','2.4'],['가상 C사','3.0','2.2','-0.6']]
TABLE='| 구분 | 2022 | 2023 | 2024 |\n| --- | --- | --- | --- |\n| 가상 A사 | 4.2 | 5.1 | 6.3 |\n| 가상 B사 | -1.5 | 0.8 | 2.4 |\n| 가상 C사 | 3.0 | 2.2 | -0.6 |'
SHEET='\r\n'.join('\t'.join(line) for line in [HEAD]+ROWS)+'\r\n'
SERIES=[['가상 A사','6.3','2024 회계연도'],['가상 B사','2.4','2024 회계연도'],['가상 C사','-0.6','적자 전환'],['업종 평균','-1.25','가상 표본 12개사']]
CHART_TITLE='영업이익률 비교 · % · 2024 회계연도 (가상 자료)'
CHART=':::bars '+CHART_TITLE+'\n'+'\n'.join(' | '.join(line) for line in SERIES)+'\n:::end'
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=shutil.which('chromium') or None,args=['--no-sandbox'])
  context=browser.new_context(reduced_motion='reduce',viewport={'width':1440,'height':900})
  context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  context.add_init_script(path=str(ROOT/'tests/fixtures/supabase-mock.js'))
  page=context.new_page();errors=[];answers=[];asked=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def on_dialog(d):
   asked.append(d.message)
   if answers.pop(0) if answers else True:d.accept()
   else:d.dismiss()
  page.on('dialog',on_dialog)
  page.goto(base+'/admin.html');expect(page.locator('#studioPanel')).to_be_visible()
  dialog=page.locator('#richEditorDialog');body=page.locator('#postBody');opener=page.locator('#openRichEditor')
  status=page.locator('#richGridStatus');heads=page.locator('#richGrid th input');rows=page.locator('#richGrid tbody tr')
  def start(text,caret=None,title=''):
   page.locator('#newPost').click();page.locator('#postKind').select_option('research')
   page.locator('#postTitle').fill(title);body.fill(text);put(len(text) if caret is None else caret)
  def put(caret):
   body.evaluate('(e,at)=>{e.focus();e.setSelectionRange(at,at);}',caret)
  def cell(row,col):
   return rows.nth(row).locator('input').nth(col)
  def values():
   return page.locator('#richGrid input').evaluate_all('els=>els.map(e=>e.value)')
  def paste(target,text):
   return target.evaluate(PASTE,text)
  def text():
   return body.input_value()

  # 1. A 3x4 table by buttons and typing only; a caret inside a sentence never splits it.
  opening='# TEST 연구 질문\n가상 문장 하나입니다.';closing='## TEST 핵심 근거\n가상 문장 둘입니다.'
  start(opening+'\n\n'+closing,len('# TEST 연구 질문\n')+3)
  opener.click();expect(dialog).to_be_visible();expect(page.locator('#richExisting')).to_be_focused()
  expect(page.locator('#richEditorTitle')).to_have_text('새 표 넣기')
  expect(page.locator('#richWhere')).to_contain_text('본문 2행 「가상 문장 하나입니다.」 바로 아래')
  expect(page.locator('#richPreview')).to_be_hidden();expect(page.locator('#richPreviewIssues')).to_contain_text('열 제목을 입력하세요')
  expect(page.locator('#richDelete')).to_be_hidden();expect(page.locator('#richUndo')).to_be_hidden()
  for _ in range(2):page.locator('#richAddCol').click()
  for _ in range(2):page.locator('#richAddRow').click()
  expect(heads).to_have_count(4);expect(rows).to_have_count(3)
  expect(page.locator('#richGridMeta')).to_contain_text('표 크기 4열 × 3행 (최대 8열 × 60행)')
  for i,value in enumerate(HEAD):heads.nth(i).fill(value)
  for r,line in enumerate(ROWS):
   for c,value in enumerate(line):cell(r,c).fill(value)
  expect(page.locator('#richPreview .sfc-rich-table th')).to_have_text(HEAD)
  expect(page.locator('#richPreview .sfc-rich-table tbody tr')).to_have_count(3)
  expect(page.locator('#richPreviewIssues')).to_be_hidden()
  table_preview=page.locator('#richPreview').evaluate(MARKUP)
  table_style=page.locator('#richPreview').evaluate(STYLE,['.sfc-rich-table th','.sfc-rich-table td'])
  page.locator('#richApply').click();expect(dialog).to_be_hidden();expect(body).to_be_focused()
  article=opening+'\n\n'+TABLE+'\n\n'+closing
  assert text()==article,text()
  expect(page.locator('#editorCounts')).to_contain_text('본문 '+str(len(article))+'/50,000')
  ok('3x4 table is built with buttons and cells only, at a stated position, without splitting the sentence')

  # 2. A signed four-item chart: title, pasted spreadsheet columns, inline number advice, live preview.
  put(len(article));opener.click();expect(dialog).to_be_visible()
  page.locator('#richType').select_option('bars');expect(page.locator('#richEditorTitle')).to_have_text('새 비교 그래프 넣기')
  page.locator('#richTitle').fill(CHART_TITLE);expect(page.locator('#richTitleNote')).to_have_text(str(len(CHART_TITLE))+'/140자')
  first=page.locator('#richGrid tbody input').first;first.focus()
  assert paste(first,'\n'.join('\t'.join(line) for line in SERIES)) is False
  expect(rows).to_have_count(4);expect(status).to_contain_text('3열 4행을 붙여넣었습니다');expect(first).to_be_focused()
  expect(page.locator('#richPreview .sfc-rich-bar-row')).to_have_count(4)
  expect(page.locator('#richPreview .sfc-rich-bar.is-negative')).to_have_count(2)
  expect(page.locator('#richPreview .sfc-rich-bar.is-positive')).to_have_count(2)
  expect(page.locator('#richPreview .sfc-rich-bar-value')).to_have_text(['6.3','2.4','-0.6','-1.25'])
  expect(page.locator('#richPreview figcaption')).to_have_text(CHART_TITLE)
  cell(1,1).fill('12.5%')
  expect(page.locator('#richNote-1-1')).to_contain_text('12.5 만 남기고, 단위(%)는 제목이나 설명에 적어 주세요')
  expect(cell(1,1)).to_have_attribute('aria-invalid','true');expect(cell(1,1)).to_have_attribute('aria-describedby','richNote-1-1')
  expect(page.locator('#richPreview')).to_be_hidden();expect(page.locator('#richPreviewIssues')).to_contain_text('2번 항목 값')
  page.locator('#richApply').click();expect(page.locator('#richEditorStatus')).to_contain_text('유한 숫자')
  expect(cell(1,1)).to_be_focused();expect(cell(1,1)).to_have_value('12.5%');assert text()==article
  cell(1,1).fill('1,250');expect(page.locator('#richNote-1-1')).to_contain_text('쉼표 없이 숫자만 입력하세요. 예: 1250')
  cell(1,1).fill('2.4');expect(page.locator('#richNote-1-1')).to_be_hidden();expect(page.locator('#richEditorStatus')).to_have_text('')
  expect(page.locator('#richPreview .sfc-rich-bar-row')).to_have_count(4)
  cell(2,0).focus();page.locator('#richRowUp').click()
  expect(page.locator('#richPreview .sfc-rich-bar-label')).to_have_text(['가상 A사','가상 C사','가상 B사','업종 평균'])
  page.locator('#richRowDown').click()
  expect(page.locator('#richPreview .sfc-rich-bar-label')).to_have_text([line[0] for line in SERIES])
  cell(3,0).focus();page.locator('#richAddRow').click();expect(rows).to_have_count(5)
  expect(page.locator('#richEmptyRows')).to_contain_text('빈 항목 1개는 적용할 때 넣지 않습니다');expect(page.locator('#richPreview .sfc-rich-bar-row')).to_have_count(4)
  page.locator('#richRemoveRow').click();expect(rows).to_have_count(4);expect(page.locator('#richEmptyRows')).to_be_hidden()
  cell(0,0).focus();answers.append(False);page.locator('#richRemoveRow').click();expect(rows).to_have_count(4)
  assert '1번 항목에 입력한 내용이 있습니다' in asked[-1]
  page.locator('#richRemoveRow').click();expect(rows).to_have_count(3)
  page.locator('#richUndo').click();expect(rows).to_have_count(4)
  assert values()==[value for line in SERIES for value in line]
  kept=values()
  assert paste(cell(0,0),'\n'.join('TEST\t1' for _ in range(17))) is False
  expect(status).to_contain_text('최대 16개 항목');expect(status).to_have_class(re.compile('is-warning'));assert values()==kept
  assert paste(cell(0,0),'a\t1\tb\textra') is False
  expect(status).to_contain_text('4열 1행');assert values()==kept
  chart_preview=page.locator('#richPreview').evaluate(MARKUP)
  chart_style=page.locator('#richPreview').evaluate(STYLE,['.sfc-rich-bars figcaption','.sfc-rich-bar-label','.sfc-rich-bar-value','.sfc-rich-bar.is-negative','.sfc-rich-bar.is-positive'])
  page.locator('#richApply').click();expect(dialog).to_be_hidden()
  article=article+'\n\n'+CHART
  assert text()==article,text()
  ok('four-item chart with negative and decimal values: pasted columns, in-cell unit advice, reorder, undo and preview')

  # 3. The dialog preview, the Studio preview and the public Reader draw the same DOM with the same styles.
  page.locator('#previewButton').click();expect(page.locator('#previewPanel')).to_be_visible()
  assert page.locator('#previewBody .sfc-rich-table-scroll').evaluate(OUTER)==table_preview
  assert page.locator('#previewBody .sfc-rich-bars').evaluate(OUTER)==chart_preview
  assert page.locator('#previewBody').evaluate(STYLE,['.sfc-rich-table th','.sfc-rich-table td'])==table_style
  assert page.locator('#previewBody').evaluate(STYLE,['.sfc-rich-bars figcaption','.sfc-rich-bar-label','.sfc-rich-bar-value','.sfc-rich-bar.is-negative','.sfc-rich-bar.is-positive'])==chart_style
  studio_markup=page.locator('#previewBody').evaluate(MARKUP)
  reader=context.new_page();reader.goto(base)
  reader.evaluate("(body)=>SFC_READER.render({kind:'research',title:'TEST ONLY B+',body},SFC_CMS)",article)
  assert reader.locator('#cmsPostBody').evaluate(MARKUP)==studio_markup
  reader.close()
  ok('editor preview equals Studio preview equals public Reader markup; computed styles match')

  # 4. Preview elements open their own editor; the preview redraws and focus returns to the same control.
  links=page.locator('#previewComponents button')
  expect(links).to_have_text(['본문 4~8행 · 표 편집','본문 13~18행 · 비교 그래프 · '+CHART_TITLE[:22]+'… 편집'])
  page.locator('#previewBody .sfc-rich-bars').click();expect(dialog).to_be_visible()
  expect(page.locator('#richEditorTitle')).to_have_text('비교 그래프 편집')
  expect(page.locator('#richWhere')).to_contain_text('본문 13~18행에 있는 비교 그래프를 고칩니다')
  expect(page.locator('#richGrid tbody input').first).to_be_focused();expect(page.locator('#richDelete')).to_be_visible()
  assert values()==[value for line in SERIES for value in line]
  cell(0,1).fill('7.5');page.locator('#richApply').click();expect(dialog).to_be_hidden()
  expect(page.locator('#previewBody .sfc-rich-bar-value').first).to_have_text('7.5');expect(links.nth(1)).to_be_focused()
  article=article.replace('가상 A사 | 6.3 | 2024','가상 A사 | 7.5 | 2024');assert text()==article
  links.first.focus();page.keyboard.press('Enter');expect(dialog).to_be_visible()
  expect(page.locator('#richEditorTitle')).to_have_text('표 편집');assert values()==HEAD+[value for line in ROWS for value in line]
  count=len(asked);page.keyboard.press('Escape');expect(dialog).to_be_hidden();expect(links.first).to_be_focused();assert len(asked)==count
  body.evaluate('e=>{e.value=e.value+"\\n\\nTEST 뒤늦은 문장"}');links.first.click()
  expect(page.locator('#studioMessage')).to_contain_text('미리보기를 다시 그렸습니다');expect(dialog).to_be_hidden()
  expect(page.locator('#previewBody')).to_contain_text('TEST 뒤늦은 문장')
  article=article+'\n\nTEST 뒤늦은 문장'
  page.locator('#closePreview').click();expect(page.locator('#postForm')).to_be_visible()
  ok('rendered table and chart in the Studio preview open the matching editor by click or keyboard and redraw after apply')

  # 5. The toolbar button names the element under the caret; row and column edits land at any position.
  put(article.index('가상 B사'));page.keyboard.press('ArrowRight');expect(opener).to_have_text('이 표 편집')
  put(article.index('가상 C사 | -0.6'));page.keyboard.press('ArrowRight');expect(opener).to_have_text('이 비교 그래프 편집')
  put(3);page.keyboard.press('ArrowRight');expect(opener).to_have_text('표·지표·그래프 편집')
  put(article.index('가상 B사'));page.keyboard.press('ArrowRight');opener.click();expect(dialog).to_be_visible()
  expect(page.locator('#richExisting')).to_have_value('0');expect(page.locator('#richEditorTitle')).to_have_text('표 편집')
  expect(page.locator('#richWhere')).to_contain_text('본문 4~8행에 있는 표를 고칩니다')
  count=len(asked);page.locator('#richType').select_option('bars');expect(page.locator('#richEditorTitle')).to_have_text('표 → 비교 그래프 교체')
  expect(page.locator('#richWhere')).to_contain_text('표 자리에 비교 그래프를 대신 넣습니다')
  page.locator('#richType').select_option('table');expect(page.locator('#richEditorTitle')).to_have_text('표 편집')
  assert len(asked)==count and values()==HEAD+[value for line in ROWS for value in line]
  cell(1,2).focus();expect(page.locator('#richGridMeta')).to_contain_text('선택한 칸: 2행 3열')
  page.locator('#richColLeft').click();expect(heads).to_have_count(5);expect(heads.nth(2)).to_have_value('')
  expect(page.locator('#richPreviewIssues')).to_contain_text('제목 행 3열: 열 제목을 입력하세요')
  heads.nth(2).fill('2022 하반기')
  for r,value in enumerate(['4.6','-0.2','2.9']):cell(r,2).fill(value)
  cell(1,0).focus();page.locator('#richRowAbove').click();expect(rows).to_have_count(4)
  for c,value in enumerate(['가상 D사','0.5','0.7','0.9','1.1']):cell(1,c).fill(value)
  cell(3,4).focus();page.locator('#richColLeft').click();expect(heads).to_have_count(6)
  page.locator('#richRemoveCol').click();expect(heads).to_have_count(5)
  cell(0,0).focus();answers.append(True);page.locator('#richRemoveRow').click();expect(rows).to_have_count(3)
  assert '1행에 입력한 내용이 있습니다' in asked[-1]
  page.locator('#richApply').click();expect(dialog).to_be_hidden()
  edited='| 구분 | 2022 | 2022 하반기 | 2023 | 2024 |\n| --- | --- | --- | --- | --- |\n| 가상 D사 | 0.5 | 0.7 | 0.9 | 1.1 |\n| 가상 B사 | -1.5 | -0.2 | 0.8 | 2.4 |\n| 가상 C사 | 3.0 | 2.9 | 2.2 | -0.6 |'
  assert text()==article.replace(TABLE,edited),text()
  article=article.replace(TABLE,edited)
  ok('caret inside a table or chart turns the toolbar button into a direct edit; rows and columns insert and delete anywhere')

  # 6. Replacing keeps same-shaped data; deleting needs confirmation, removes only that element and is undone.
  put(article.index('가상 C사 | -0.6'));opener.click();expect(dialog).to_be_visible();expect(page.locator('#richExisting')).to_have_value('1')
  page.locator('#richType').select_option('metrics');expect(page.locator('#richEditorTitle')).to_have_text('비교 그래프 → 핵심 지표 교체')
  expect(page.locator('#richPreview .sfc-rich-metric')).to_have_count(4)
  page.locator('#richApply').click();expect(dialog).to_be_hidden()
  assert text()==article.replace(':::bars ',':::metrics '),text()
  page.locator('#undoFormat').click();assert text()==article
  put(article.index('가상 C사 | -0.6'));opener.click();expect(dialog).to_be_visible();expect(page.locator('#richExisting')).to_have_value('1')
  answers.append(False);page.locator('#richDelete').click();expect(dialog).to_be_visible();assert text()==article
  assert '본문 13~18행의 비교 그래프를 본문에서 지울까요' in asked[-1]
  page.locator('#richDelete').click();expect(dialog).to_be_hidden()
  without=article.replace('\n\n'+CHART.replace('6.3','7.5'),'')
  assert without!=article and text()==without,text()
  page.locator('#undoFormat').click();assert text()==article
  page.locator('#redoFormat').click();assert text()==without
  page.locator('#undoFormat').click();assert text()==article
  ok('replace and delete act on one element only, ask before deleting, and are restored by the existing undo/redo')

  # 7. Cancel, Escape, type switch and element switch never drop typed input without confirmation.
  put(len(article));opener.click();expect(dialog).to_be_visible()
  count=len(asked);page.keyboard.press('Escape');expect(dialog).to_be_hidden();expect(opener).to_be_focused();assert len(asked)==count
  opener.click();heads.nth(0).fill('TEST 미적용');cell(0,1).fill('-3.25')
  answers.append(False);page.locator('#richCancel').click();expect(dialog).to_be_visible()
  assert '적용하지 않은 입력이 있습니다. 버리고 닫을까요?'==asked[-1]
  cell(0,1).focus()
  for _ in range(3):
   answers.append(False);page.keyboard.press('Escape');expect(dialog).to_be_visible();expect(cell(0,1)).to_be_focused()
   expect(heads.nth(0)).to_have_value('TEST 미적용');expect(cell(0,1)).to_have_value('-3.25')
  assert not answers
  answers.append(False);page.locator('#richType').select_option('note')
  expect(page.locator('#richType')).to_have_value('table');expect(heads.nth(0)).to_have_value('TEST 미적용')
  answers.append(False);page.locator('#richExisting').select_option('0')
  expect(page.locator('#richExisting')).to_have_value('');expect(cell(0,1)).to_have_value('-3.25')
  assert page.evaluate("()=>{const e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e);return e.defaultPrevented;}")
  assert text()==article
  page.locator('#richCancel').click();expect(dialog).to_be_hidden();expect(opener).to_be_focused();assert text()==article
  ok('cancel, repeated Escape, type or element switch and page unload keep unapplied input until the operator confirms')

  # 8. Spreadsheet and CSV paste fill from the focused cell; oversize or multiline clipboards change nothing.
  start('TEST 붙여넣기 본문');opener.click();expect(dialog).to_be_visible()
  heads.nth(0).focus();assert paste(heads.nth(0),SHEET) is False
  expect(heads).to_have_count(4);expect(rows).to_have_count(3);assert values()==HEAD+[value for line in ROWS for value in line]
  expect(status).to_contain_text('4열 4행을 붙여넣었습니다. 모자란 열 2개와 행 2개를 늘렸습니다');expect(heads.nth(0)).to_be_focused()
  kept=values()
  assert paste(cell(0,0),'TEST 쉼표가 있는, 한 칸 문장') is True;assert values()==kept
  answers.append(False);assert paste(cell(0,0),'X\tY\nZ\tW') is False
  assert '이미 입력한 칸 4개' in asked[-1];assert values()==kept;expect(status).to_contain_text('붙여넣지 않았습니다')
  assert paste(cell(0,0),'X\tY\nZ\tW') is False
  assert values()==HEAD+['X','Y','5.1','6.3','Z','W','0.8','2.4']+ROWS[2]
  page.locator('#richUndo').click();assert values()==kept
  assert paste(cell(2,0),'"TEST, 쉼표",1,2,3\n"said ""hi""",4,5,6') is False
  expect(rows).to_have_count(4);expect(status).to_contain_text('쉼표를 칸 구분으로 읽었습니다')
  assert values()[12:]==['TEST, 쉼표','1','2','3','said "hi"','4','5','6']
  kept=values()
  assert paste(cell(0,0),'\t'.join('c'+str(i) for i in range(9))) is False
  expect(status).to_contain_text('붙여넣은 표는 9열 1행입니다');expect(status).to_contain_text('최대 8열·60행');expect(status).to_contain_text('입력은 그대로입니다')
  expect(status).to_have_class(re.compile('is-warning'));assert values()==kept;expect(heads).to_have_count(4)
  assert paste(cell(0,0),'\n'.join('r\t'+str(i) for i in range(61))) is False
  expect(status).to_contain_text('2열 61행');assert values()==kept;expect(rows).to_have_count(4)
  assert paste(cell(0,2),'A\t"line one\nline two"') is False
  expect(status).to_contain_text('1행 2열 칸에 줄바꿈이 있습니다');assert values()==kept
  page.locator('#richApply').click();expect(dialog).to_be_hidden()
  parsed=page.evaluate(PARSE,text());table=[b for b in parsed['blocks'] if b['type']=='table'][0]
  assert parsed['ok'] and table['head']==HEAD and table['rows']==ROWS[:2]+[['TEST, 쉼표','1','2','3'],['said "hi"','4','5','6']]
  ok('spreadsheet and quoted CSV paste grow the grid; over-limit and multiline clipboards are refused with every input intact')

  # 9. Keyboard only: open, size, fill, extend with Tab, apply with Ctrl/Cmd+Enter; then a signed chart.
  start('TEST 키보드 본문')
  for _ in range(8):
   if page.evaluate('document.activeElement.id')=='openRichEditor':break
   page.keyboard.press('Shift+Tab')
  expect(opener).to_be_focused();page.keyboard.press('Enter');expect(dialog).to_be_visible()
  page.keyboard.press('Tab');expect(page.locator('#richType')).to_be_focused()
  for _ in range(5):page.keyboard.press('Tab')
  expect(page.locator('#richAddCol')).to_be_focused();page.keyboard.press('Enter');page.keyboard.press('Space');expect(heads).to_have_count(4)
  page.keyboard.press('Tab');expect(page.locator('#richRemoveCol')).to_be_focused()
  page.keyboard.press('Tab');expect(heads.nth(0)).to_be_focused()
  for i,value in enumerate(HEAD):
   page.keyboard.type(value)
   if i<3:page.keyboard.press('Tab')
  expect(heads.nth(3)).to_be_focused();page.keyboard.press('Enter');expect(cell(0,3)).to_be_focused()
  for _ in range(3):page.keyboard.press('ArrowLeft')
  expect(cell(0,0)).to_be_focused();page.keyboard.press('ArrowUp');expect(heads.nth(0)).to_be_focused()
  page.keyboard.press('ArrowRight');expect(heads.nth(0)).to_be_focused();page.keyboard.press('ArrowRight');expect(heads.nth(1)).to_be_focused()
  for _ in range(4):page.keyboard.press('ArrowLeft')
  expect(heads.nth(1)).to_be_focused();page.keyboard.press('ArrowLeft');expect(heads.nth(0)).to_be_focused()
  page.keyboard.press('ArrowDown');expect(cell(0,0)).to_be_focused()
  for r,line in enumerate(ROWS):
   for c,value in enumerate(line):
    page.keyboard.type(value)
    if r<2 or c<3:page.keyboard.press('Tab')
   if r<2:expect(cell(r+1,0)).to_be_focused()
  expect(rows).to_have_count(3);expect(cell(2,3)).to_be_focused()
  page.keyboard.press('ControlOrMeta+Enter');expect(dialog).to_be_hidden();expect(body).to_be_focused()
  assert text()=='TEST 키보드 본문\n\n'+TABLE,text()
  for _ in range(8):
   if page.evaluate('document.activeElement.id')=='openRichEditor':break
   page.keyboard.press('Shift+Tab')
  page.keyboard.press('Enter');expect(dialog).to_be_visible();page.keyboard.press('Tab');expect(page.locator('#richType')).to_be_focused()
  page.locator('#richType').select_option('bars')
  page.keyboard.press('Tab');expect(page.locator('#richTitle')).to_be_focused();page.keyboard.type(CHART_TITLE)
  for _ in range(6):page.keyboard.press('Tab')
  expect(cell(0,0)).to_be_focused()
  for r,line in enumerate(SERIES):
   for c,value in enumerate(line):
    page.keyboard.type(value)
    if r<3 or c<2:page.keyboard.press('Tab')
  expect(rows).to_have_count(4);expect(page.locator('#richPreview .sfc-rich-bar.is-negative')).to_have_count(2)
  page.keyboard.press('Tab');expect(rows).to_have_count(5);expect(cell(4,0)).to_be_focused()
  page.keyboard.press('Tab');page.keyboard.press('Tab');page.keyboard.press('Tab');expect(page.locator('#richUndo')).to_be_focused();expect(rows).to_have_count(5)
  expect(page.locator('#richEmptyRows')).to_contain_text('빈 항목 1개는 적용할 때 넣지 않습니다')
  page.keyboard.press('ControlOrMeta+Enter');expect(dialog).to_be_hidden()
  assert text()=='TEST 키보드 본문\n\n'+TABLE+'\n\n'+CHART,text()
  ok('keyboard alone completes a 3x4 table and a signed four-item chart; Tab leaves an empty last row instead of trapping focus')

  # 10. Apply runs through the article pipeline: save-in-flight guard, unload guard, autosave, undo, count.
  page.locator('#newPost').click();page.locator('#postKind').select_option('research')
  page.evaluate('()=>{mock.writeBarrier=new Promise(resolve=>{window.releaseWrite=resolve;});}')
  page.locator('#postTitle').fill('TEST B+ autosave');body.fill('TEST 자동저장 본문');put(len('TEST 자동저장 본문'))
  opener.click();expect(dialog).to_be_visible()
  heads.nth(0).fill('H1');heads.nth(1).fill('H2');cell(0,0).fill('-1.5');cell(0,1).fill('0.25')
  page.keyboard.press('ControlOrMeta+s');expect(page.locator('#editorSavedAt')).to_have_text('저장 중')
  page.locator('#richApply').click();expect(page.locator('#richEditorStatus')).to_contain_text('저장 또는 검수가 진행 중입니다')
  expect(dialog).to_be_visible();assert values()==['H1','H2','-1.5','0.25'];assert text()=='TEST 자동저장 본문'
  page.evaluate('()=>{mock.writeBarrier=null;window.releaseWrite();}')
  expect(page.locator('#editorSavedAt')).to_have_text(re.compile('서버에 저장됨|자동 임시저장 완료'))
  assert page.evaluate("()=>{const e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e);return e.defaultPrevented;}")
  page.locator('#richApply').click();expect(dialog).to_be_hidden()
  saved='TEST 자동저장 본문\n\n| H1 | H2 |\n| --- | --- |\n| -1.5 | 0.25 |'
  assert text()==saved;expect(page.locator('#editorCounts')).to_contain_text('본문 '+str(len(saved))+'/50,000')
  expect(page.locator('#editorSavedAt')).to_have_text('저장되지 않은 변경사항')
  expect(page.locator('#editorSavedAt')).to_have_text('자동 임시저장 완료',timeout=10000)
  assert page.evaluate('body=>mock.rows.some(r=>r.body===body)',saved)
  assert not page.evaluate("()=>{const e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e);return e.defaultPrevented;}")
  page.locator('#undoFormat').click();assert text()=='TEST 자동저장 본문'
  page.locator('#redoFormat').click();assert text()==saved
  ok('apply during an in-flight save is refused with input kept; unload is guarded; applied elements autosave with the draft')

  # 11. A save conflict keeps the applied element, still allows editing, and the device recovery restores it.
  page.locator('.admin-post-item',has_text='Article A').click();expect(page.locator('#postTitle')).to_have_value('Article A')
  page.evaluate('()=>{mock.conflict=true;}')
  page.locator('#postKind').select_option('research');body.fill('TEST 충돌 본문');put(len('TEST 충돌 본문'))
  opener.click();expect(dialog).to_be_visible();page.locator('#richType').select_option('metrics')
  page.locator('#richTitle').fill('TEST 핵심 지표 · 가상');cell(0,0).fill('가상 영업이익률');cell(0,1).fill('12.5%');cell(0,2).fill('2024 회계연도')
  expect(page.locator('#richPreview .sfc-rich-metric dd')).to_have_text('12.5%')
  page.locator('#richApply').click();expect(dialog).to_be_hidden()
  conflicted='TEST 충돌 본문\n\n:::metrics TEST 핵심 지표 · 가상\n가상 영업이익률 | 12.5% | 2024 회계연도\n:::end'
  assert text()==conflicted,text()
  page.locator('#saveDraft').click();expect(page.locator('#editorSavedAt')).to_have_text('저장 실패')
  expect(page.locator('#editorSaveDetail')).to_contain_text('저장 충돌 · 입력 유지');assert text()==conflicted
  put(conflicted.index('가상 영업이익률'));opener.click();expect(page.locator('#richEditorTitle')).to_have_text('핵심 지표 편집')
  cell(0,1).fill('13.0%');page.locator('#richApply').click();expect(dialog).to_be_hidden()
  conflicted=conflicted.replace('12.5%','13.0%');assert text()==conflicted
  page.reload();expect(page.locator('#studioPanel')).to_be_visible()
  choice=page.locator('#recoverySelect option').evaluate_all("els=>els.find(e=>e.textContent.startsWith('Article A')).value")
  page.locator('#recoverySelect').select_option(choice);page.locator('#recoverWork').click()
  expect(body).to_have_value(conflicted);expect(opener).to_be_visible()
  ok('save conflict keeps the applied element editable and the device recovery restores it after reload')

  # 12. Longest table (8 columns x 60 rows) stays editable and reviewable at 360px.
  page.set_viewport_size({'width':360,'height':740})
  start('TEST 긴 표 본문');opener.click();expect(dialog).to_be_visible()
  long=[['열'+str(c+1) for c in range(8)]]+[['r'+str(r+1)+'c'+str(c+1) for c in range(8)] for r in range(60)]
  heads.nth(0).focus();assert paste(heads.nth(0),'\n'.join('\t'.join(line) for line in long)) is False
  expect(heads).to_have_count(8);expect(rows).to_have_count(60)
  expect(page.locator('#richGridMeta')).to_contain_text('표 크기 8열 × 60행')
  expect(page.locator('#richAddRow')).to_have_attribute('aria-disabled','true');expect(page.locator('#richAddCol')).to_have_attribute('aria-disabled','true')
  page.locator('#richAddRow').click(force=True);expect(status).to_contain_text('표는 최대 60행입니다');expect(rows).to_have_count(60)
  page.locator('#richAddCol').click(force=True);expect(status).to_contain_text('표는 최대 8열입니다');expect(heads).to_have_count(8)
  cell(59,7).focus();page.keyboard.press('Enter');expect(status).to_contain_text('표는 최대 60행입니다');expect(rows).to_have_count(60)
  grid=page.locator('#richGrid')
  assert grid.evaluate('e=>e.scrollWidth>e.clientWidth&&e.scrollHeight>e.clientHeight')
  assert grid.evaluate('e=>{e.scrollTop=e.scrollHeight;e.scrollLeft=e.scrollWidth;const g=e.getBoundingClientRect(),h=e.querySelector("thead th:last-child").getBoundingClientRect(),n=e.querySelector("tbody tr:last-child th").getBoundingClientRect();return Math.abs(h.top-g.top)<3&&Math.abs(n.left-g.left)<3;}')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  box=page.locator('#richApply').bounding_box();assert box['y']>=0 and box['y']+box['height']<=740 and box['x']+box['width']<=360
  expect(page.locator('#richPreview .sfc-rich-table tbody tr')).to_have_count(60)
  assert page.locator('#richPreview .sfc-rich-table-scroll').evaluate('e=>e.scrollWidth>e.clientWidth')
  page.locator('#richApply').click();expect(dialog).to_be_hidden()
  parsed=page.evaluate(PARSE,text());table=[b for b in parsed['blocks'] if b['type']=='table'][0]
  assert parsed['ok'] and table['head']==long[0] and table['rows']==long[1:]
  page.locator('#previewButton').click();page.locator('#previewWidth').click()
  assert page.locator('#previewBody .sfc-rich-table-scroll').evaluate('e=>e.scrollWidth>e.clientWidth')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  page.locator('#previewBody .sfc-rich-table td').first.click();expect(dialog).to_be_visible();expect(rows).to_have_count(60)
  page.locator('#richCancel').click();expect(dialog).to_be_hidden();page.locator('#previewWidth').click();page.locator('#closePreview').click()
  ok('8-column 60-row table: limits explained, sticky headers, internal scrolling and mobile preview at 360px')

  # 13. Four widths: no page overflow, dialog and actions inside the viewport, 44px targets, reduced motion.
  start(TABLE+'\n\n'+CHART)
  for width in [360,390,768,1440]:
   page.set_viewport_size({'width':width,'height':800})
   for caret,kind in [(5,'table'),(len(TABLE)+12,'bars')]:
    put(caret);opener.click();expect(dialog).to_be_visible();expect(page.locator('#richType')).to_have_value(kind)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,kind)
    box=dialog.bounding_box();assert box['x']>=0 and box['y']>=0 and box['x']+box['width']<=width and box['y']+box['height']<=800,(width,kind,box)
    for target in ['#richApply','#richCancel','#richDelete']:
     box=page.locator(target).bounding_box();assert box['x']>=0 and box['x']+box['width']<=width and box['y']+box['height']<=800,(width,kind,target,box)
    small=page.evaluate("()=>[...document.querySelectorAll('#richEditorDialog button,#richEditorDialog select,#richEditorDialog input,#richEditorDialog textarea')].filter(e=>e.getClientRects().length).map(e=>[e.id||e.getAttribute('aria-label'),Math.round(e.getBoundingClientRect().width),Math.round(e.getBoundingClientRect().height)]).filter(v=>v[1]<44||v[2]<44)")
    assert not small,(width,kind,small)
    assert page.evaluate("()=>document.getElementById('richEditorDialog').getAnimations({subtree:true}).length===0&&matchMedia('(prefers-reduced-motion: reduce)').matches&&[...document.querySelectorAll('#richEditorDialog *')].every(e=>parseFloat(getComputedStyle(e).transitionDuration)<=0.001)")
    side=page.evaluate("()=>document.getElementById('richPreview').getBoundingClientRect().left>=document.getElementById('richGrid').getBoundingClientRect().right")
    assert side==(kind=='bars' and width>=1024),(width,kind,side)
    page.locator('#richCancel').click();expect(dialog).to_be_hidden()
  ok('360/390/768/1440px: no overflow, actions in view, 44px targets, no animation under reduced motion')

  assert not errors,errors
  assert not page.evaluate("mock.calls.some(c=>c.payload?.status==='published')")
  context.close();browser.close()
finally:
 server.shutdown();server.server_close()
print(f'{checks} RH-C B+ scenarios passed; live Auth/RLS/Storage, real reports and physical devices NOT RUN')
