"""RH-F local regression comparison, not PERF0, field metrics or a release benchmark.
Run after functional suites, on an otherwise idle machine. Output: /tmp/sfc-rh-lab.json.
No external requests; three fresh-context and same-context samples per route/viewport.
"""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import io,json,shutil,statistics,subprocess,tarfile,tempfile,hashlib
ROOT=Path(__file__).resolve().parents[1]
BASE='282c84c7933bff787564bb636969aed00c9bb414'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
servers=[]
def serve(root):
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)));servers.append(server)
 Thread(target=server.serve_forever,daemon=True).start();return f'http://127.0.0.1:{server.server_port}'
report={'baseline':BASE,'candidate':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'limits':'Synthetic local DCL/parse lab only. No external photos/fonts, field LCP/INP, CPU throttling or live backend. Not formal PERF0.','navigation':[],'components':[]}
report['application_sha256']={str(path.relative_to(ROOT)):hashlib.sha256(path.read_bytes()).hexdigest() for path in sorted([ROOT/'index.html',ROOT/'admin.html',*ROOT.glob('js/*.js'),*ROOT.glob('css/*.css')])}
try:
 with tempfile.TemporaryDirectory(prefix='sfc-rhf-base-',dir='/tmp') as temp:
  with tarfile.open(fileobj=io.BytesIO(subprocess.check_output(['git','archive',BASE],cwd=ROOT))) as archive:archive.extractall(temp,filter='data')
  sites={'RH-A':serve(Path(temp)),'candidate':serve(ROOT)}
  mock=(ROOT/'tests/fixtures/supabase-mock.js').read_text()
  with sync_playwright() as p:
   browser=p.chromium.launch(executable_path=shutil.which('chromium') or None,args=['--no-sandbox'])
   for label,base in sites.items():
    for width in [390,1440]:
     for path in ['/','/#research','/admin.html']:
      samples={'fresh_context':[],'repeat_context':[]};sizes=[]
      for run in range(3):
       ctx=browser.new_context(viewport={'width':width,'height':900},reduced_motion='reduce')
       ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
       ctx.add_init_script(mock);page=ctx.new_page()
       for condition in samples:
        page.goto(base+path,wait_until='load') if condition=='fresh_context' else page.reload(wait_until='load')
        page.wait_for_timeout(30)
        data=page.evaluate('''()=>{const n=performance.getEntriesByType('navigation')[0];return {dcl:n.domContentLoadedEventEnd-n.startTime,bytes:performance.getEntriesByType('resource').filter(r=>r.name.startsWith(location.origin)).reduce((s,r)=>s+r.decodedBodySize,0)+n.decodedBodySize};}''')
        samples[condition].append(round(data['dcl'],2));sizes.append(data['bytes'])
       ctx.close()
      report['navigation'].append({'revision':label,'viewport':width,'route':path,'DCL_ms':{key:{'samples':values,'median':statistics.median(values),'min':min(values),'max':max(values)} for key,values in samples.items()},'local_decoded_bytes_median':statistics.median(sizes)})
    ctx=browser.new_context(reduced_motion='reduce');ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort());ctx.add_init_script(mock)
    page=ctx.new_page();page.goto(base+'/admin.html',wait_until='load')
    for rows in [1,60]:
     body='| '+ ' | '.join('TEST H'+str(i) for i in range(8))+' |\n| '+' | '.join(['---']*8)+' |\n'+'\n'.join('| '+' | '.join('TEST '+str(j)+':'+str(i) for i in range(8))+' |' for j in range(rows))
     values=[]
     for run in range(5):
      values.append(page.evaluate('''body=>{const target=document.createElement('div');document.body.append(target);const t=performance.now();SFC_RESEARCH_RICH.render(target,body);const elapsed=performance.now()-t;if(target.querySelectorAll('tbody tr').length!==body.split('\\n').length-2)throw Error('row loss');target.remove();return elapsed;}''',body))
     report['components'].append({'revision':label,'table_rows':rows,'table_cols':8,'render_ms_samples':values,'median':statistics.median(values)})
    ctx.close()
   browser.close()
 Path('/tmp/sfc-rh-lab.json').write_text(json.dumps(report,indent=2))
 for row in report['navigation']:print(row['revision'],row['viewport'],row['route'],{k:v['median'] for k,v in row['DCL_ms'].items()},'decoded',row['local_decoded_bytes_median'])
 print('Table rendering:',report['components']);print('Saved /tmp/sfc-rh-lab.json; no field/performance gain claim.')
finally:
 for server in servers:server.shutdown();server.server_close()
