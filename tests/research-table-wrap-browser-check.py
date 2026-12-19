"""Reader tables on narrow screens: a number or a one-word label must stay on one line.
The table scrolls sideways inside its own region instead.
TEST ONLY: every label and figure below is synthetic (repeated digits). External network denied."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import shutil
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
BODY='\n'.join([
 '| 항목 | 2031A | 2032E | 2033E | 2034E | 2035E | 2036E |',
 '| --- | --- | --- | --- | --- | --- | --- |',
 '| 합성성장률 | - | -1.1% | +2.2% | +3.3% | +4.4% | +5.5% |',
 '| 합성매출액 | 111,111 | 222,222 | 333,333 | 444,444 | 555,555 | 666,666 |',
 '| 합성이익률 | 1.1% | 2.2% | 3.3% | 4.4% | 5.5% | 6.6% |',
 '| 합성현금흐름 | 1,111* | -2,222 | 3,333 | 4,444 | 5,555 | 6,666 |',
 '| 합성수치 | (−1,111.1%p)* | -2.2 ~ +2.2bp | 3조원 | 4억원 | 5배 | 6원 |',
 '',
 '| 구분 | TEST ONLY 설명 |',
 '| --- | --- |',
 '| 합성기준 | 이 문장은 여러 낱말로 이루어져 있어 낱말 사이에서는 줄이 바뀌어도 됩니다 |',
])
MEASURE="""()=>{
 const single=/^(?:[+\\-−]?[\\d,.]+%?\\*?|[가-힣]+|-)$/;const broken=[];
 for(const cell of document.querySelectorAll('#cmsPostBody .sfc-rich-table th,#cmsPostBody .sfc-rich-table td')){
  const text=cell.textContent.trim();if(!single.test(text)&&!cell.matches('.is-numeric'))continue;
  const range=document.createRange();range.selectNodeContents(cell);
  const lines=new Set([...range.getClientRects()].filter(r=>r.width>0).map(r=>Math.round(r.top)));
  if(lines.size>1)broken.push(text);
 }
 const boxes=[...document.querySelectorAll('#cmsPostBody .sfc-rich-table-scroll')];
 return {broken,cells:document.querySelectorAll('#cmsPostBody .sfc-rich-table td').length,
  pageOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
  wideScrolls:boxes[0].scrollWidth>boxes[0].clientWidth,
  sentenceLines:(()=>{const c=boxes[1].querySelector('tbody td:last-child');const r=document.createRange();r.selectNodeContents(c);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size})()};
}"""
count=0
def ok(name):
 global count
 count+=1;print('PASS',name,flush=True)
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=shutil.which('chromium') or None,args=['--no-sandbox'])
  for width in [360,390,768,1440]:
   ctx=browser.new_context(viewport={'width':width,'height':844},reduced_motion='reduce')
   ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
   page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(base+'/preview/research-reader-review.html')
   page.wait_for_function("()=>window.SFC_RESEARCH_RICH&&document.getElementById('cmsPostBody')")
   result=page.evaluate("body=>SFC_RESEARCH_RICH.render(document.getElementById('cmsPostBody'),body)",BODY)
   assert result['ok'],result
   state=page.evaluate(MEASURE)
   assert state['cells']==37,state
   assert state['broken']==[],(width,state['broken'])
   assert state['pageOverflow']<=0,(width,state)
   if width<=390:
    assert state['wideScrolls'],(width,'a seven-column table must scroll inside its region')
    assert state['sentenceLines']>1,(width,'a sentence cell must still wrap between words')
   box=page.locator('#cmsPostBody .sfc-rich-table-scroll').first
   assert box.get_attribute('role')=='region' and box.get_attribute('aria-label')
   assert box.locator('tbody tr:last-child td.is-numeric').count()==6
   assert not page.locator('#cmsPostBody .sfc-rich-table').last.locator('td.is-numeric').count()
   page.evaluate("document.documentElement.style.zoom='200%'")
   zoom=page.evaluate(MEASURE)
   assert not zoom['broken'] and zoom['pageOverflow']<=0,(width,zoom)
   assert box.evaluate('(el)=>{el.scrollLeft=el.scrollWidth;return el.scrollLeft>0 && el.scrollLeft+el.clientWidth>=el.scrollWidth-1}'),width
   assert not errors,errors
   ok(str(width)+'px: numbers and one-word labels stay on one line; the wide table scrolls in its region; the page does not overflow')
   ctx.close()
  browser.close()
finally:
 server.shutdown()
print('RESULT',count,'reader table wrap scenarios passed')
