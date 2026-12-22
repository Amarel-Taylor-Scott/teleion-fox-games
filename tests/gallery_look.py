"""Uses the front page like a person: types, clicks, goes back. gallery_look.py URL"""
import sys
from playwright.sync_api import sync_playwright
u=sys.argv[1]; bad=[]
def ok(n,c): print('ok ' if c else 'BAD',n); bad.append(n) if not c else 0
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in((1440,900),(768,1000),(390,844),(360,640)):
        c=b.new_context(viewport={'width':w,'height':h}); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:200])); g.on('console',lambda m:E.append(m.text[:200]) if m.type=='error' else 0); g.goto(u); g.wait_for_timeout(700); n=lambda:g.evaluate("()=>document.querySelectorAll('.list li:not([hidden])').length"); a=n(); ok(f'{w}: starts with a few',a==8); g.click('#all'); a=n(); ok(f'{w}: one button shows all',a>60)
        ok(f'{w}: no sideways scroll',g.evaluate('()=>document.documentElement.scrollWidth<=innerWidth')); ok(f'{w}: hero button on the first screen',g.evaluate("()=>document.querySelector('#play').getBoundingClientRect().bottom<innerHeight"))
        ok(f'{w}: today is filled in',g.inner_text('.today b').startswith('Today: '))
        g.keyboard.press('/'); g.keyboard.type('pie'); g.wait_for_timeout(500); ok(f'{w}: search finds Pie Night',1<=n()<6 and 'Pie Night' in g.inner_text('.list')); ok(f'{w}: the finds are in view',g.evaluate("()=>{const r=document.querySelector('.list li:not([hidden])').getBoundingClientRect();return r.top>0&&r.top<innerHeight*.9}"))
        g.fill('#q','zzzz'); ok(f'{w}: nothing found is said',n()==0 and g.is_visible('#none')); g.click('#none button'); ok(f'{w}: all back',n()==a)
        g.click('[data-c=race]'); k=n(); ok(f'{w}: chip narrows',0<k<a); ok(f'{w}: link carries it','kind=race' in g.url); g.reload(); g.wait_for_timeout(400); ok(f'{w}: link opens the same',n()==k)
        ok(f'{w}: no errors {E}',not E); c.close()
    b.close()
sys.exit(1 if bad else 0)
