"""NAV-5–8: verify readable page transitions and lean Home without changing CMS.
All tests use network-blocked mock Supabase, not real production credentials.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass

server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
count=0
try:
 with sync_playwright() as p:
  browser=p.chromium.launch()
  for width in [360,390,768,1440]:
   context=browser.new_context(viewport={'width':width,'height':900},reduced_motion='no-preference')
   context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
   context.add_init_script(path=str(ROOT/'tests/fixtures/supabase-mock.js'))
   context.add_init_script("window.mock.mode='anonymous'")
   page=context.new_page()
   errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(base,wait_until='domcontentloaded')
   expect(page.locator('#home .home-shortcuts-grid a')).to_have_count(4)
   expect(page.locator('#home .featured-work')).to_have_count(1)
   expect(page.locator('#homeLiveResearch')).to_be_hidden()
   assert page.locator('#home .home-value, #home .process-band, #home .join-strip, #homeWorks').count()==0
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
   for route in ['about','research','activities','people','recruitment','updates']:
    first=page.evaluate('''route=>{
     navigate(route);
     const head=document.querySelector('#'+route+' .page-head');
     return [...head.getAnimations()].map(a=>({duration:a.effect.getTiming().duration,delay:a.effect.getTiming().delay,opacity:a.effect.getKeyframes()[0].opacity,transform:a.effect.getKeyframes()[0].transform}));
    }''',route)
    expect(page.locator('#'+route)).to_be_visible()
    title=page.locator('#'+route+' .page-head h1')
    expect(title).to_be_visible()
    head=page.locator('#'+route+' .page-head')
    assert len(first)==1 and all(a['duration']==580 and a['delay']==0 and float(a['opacity'])==0 and not a.get('transform') for a in first),(width,route,first)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,route)
    assert page.locator('#'+route+' [data-motion]').first.evaluate('e=>e.classList.contains("visible")'),(width,route)
    page.evaluate("navigate('home')")
    again=page.evaluate('''route=>{
     navigate(route);
     const head=document.querySelector('#'+route+' .page-head');
     return [...head.getAnimations()].map(a=>({duration:a.effect.getTiming().duration,delay:a.effect.getTiming().delay,opacity:a.effect.getKeyframes()[0].opacity,transform:a.effect.getKeyframes()[0].transform}));
    }''',route)
    assert len(again)==1 and all(a['duration']==580 and a['delay']==0 and float(a['opacity'])==0 and not a.get('transform') for a in again),(width,route,'revisit',again)
   page.evaluate("navigate('about')")
   page.locator('.about-reason').first.scroll_into_view_if_needed()
   assert page.locator('.about-reason').first.evaluate('e=>e.getAnimations().length')==0
   page.locator('[data-experience-step="1"]').click()
   expect(page.locator('[data-experience-step="1"]')).to_have_attribute('aria-selected','true')
   home_again=page.evaluate('''()=>{
    navigate('home');
    return [...document.querySelector('#home .hero-inner').getAnimations()]
     .map(a=>({duration:a.effect.getTiming().duration,opacity:a.effect.getKeyframes()[0].opacity}));
   }''')
   assert len(home_again)==1 and home_again[0]['duration']==580 and float(home_again[0]['opacity'])==0,(width,'home revisit',home_again)
   assert page.locator('#heroHeading').evaluate('e=>e.getAnimations().length')==0,(width,'Home cinematic must not replay')
   assert not errors,(width,errors)
   print('PASS NAV-10: re-entry fade, Home calm return, semantic About control, lean Home',width)
   count+=1
   context.close()
  browser.close()
finally:
 server.shutdown()
print('PASS NAV-10 repeat fade:',count,'viewports, mock-only')
