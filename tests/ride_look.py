"""The Long Way Round in a real browser. ride_look.py URL OUT_DIR [wide|phone|styles|trails]
wide, phone: pages fit, steering steers, braking brakes, a letter is brought, the ride is remembered. styles: all styles draw without an error, and none is empty. trails: the same for Fox Trails."""
import sys
from playwright.sync_api import sync_playwright
U,O,W=sys.argv[1],sys.argv[2],sys.argv[3] if len(sys.argv)>3 else 'wide'; bad=0
def ok(t,c,x=''):
    global bad; bad+=not c; print('ok  ' if c else 'BAD ',t,'' if c else x,flush=True)
FIT="()=>[...document.querySelectorAll('#page button,#page h1,#page h2,#hud>*,#hud button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<-1||r.right>innerWidth+1)}).map(e=>e.textContent)"
QUICK="(s)=>{const r=ride,S=r.scene,d=S.styles.render;r.hand=true;S.styles.render=()=>{};for(let i=0;i<s*60;i++){r.tick(1/60);if(i%12===0)S.frame(.2)}S.styles.render=d;r.hand=false}"
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()); t=W=='phone'; c=b.new_context(viewport={'width':390,'height':780} if t else {'width':1000,'height':600},has_touch=t,is_mobile=t); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:300])); g.on('console',lambda m:('THREE' in m.text and 'rror' in m.text) and E.append(m.text[:500])); g.set_default_timeout(60000); g.goto(U)
    if W in('wide','phone'):
        g.wait_for_function('window.ride'); g.wait_for_timeout(800); g.screenshot(path=f'{O}/ride_{W}_title.png'); ok('title fits',not g.evaluate(FIT),g.evaluate(FIT))
        for q in ('rides','who','worlds'): g.evaluate(f'ride.{q}()'); g.wait_for_timeout(150); ok(q+' fits',not g.evaluate(FIT),g.evaluate(FIT))
        g.evaluate('ride.looks(ride.title)'); g.wait_for_timeout(400); g.screenshot(path=f'{O}/ride_{W}_looks.png'); ok('looks fits',not g.evaluate(FIT)); ok('a picture for every style',g.evaluate("[...document.querySelectorAll('#page img')].every(i=>i.loading==='lazy'||i.naturalWidth)")); g.evaluate('ride.title()'); g.click('#page .main'); g.wait_for_function("ride.page===''&&ride.run.p.f>4"); r=g.evaluate('ride.run.p.rot')
        if t:
            box=g.evaluate("[innerWidth/2,innerHeight*.6]"); g.evaluate("([x,y])=>{const v=document.getElementById('view'),e=(t,X)=>v.dispatchEvent(new PointerEvent(t,{pointerId:1,clientX:X,clientY:y,pointerType:'touch',bubbles:true}));v.setPointerCapture=()=>{};e('pointerdown',x);e('pointermove',x-60)}",box); g.wait_for_timeout(700); ok('the thumb steers left',g.evaluate('ride.run.p.rot')>r+.05); g.evaluate("()=>document.getElementById('view').dispatchEvent(new PointerEvent('pointerup',{pointerId:1}))")
        else: g.keyboard.down('ArrowRight'); g.wait_for_timeout(700); g.keyboard.up('ArrowRight'); ok('the right key steers right',g.evaluate('ride.run.p.rot')<r-.05)
        f=g.evaluate('ride.run.p.f'); g.evaluate("ride.hold('b',true)"); g.wait_for_timeout(900); ok('the brake brakes',g.evaluate('ride.run.p.f')<max(2,f*.6),[f,g.evaluate('ride.run.p.f')]); g.evaluate("ride.hold('b',false)"); g.evaluate('ride.watch(true)')
        for i in range(8):
            g.evaluate(QUICK,20)
            if g.evaluate('ride.run.letters')>0: break
        ok('a letter is brought',g.evaluate('ride.run.letters')>0); g.wait_for_timeout(500); g.screenshot(path=f'{O}/ride_{W}_ride.png'); ok('the ride fits',not g.evaluate(FIT),g.evaluate(FIT)); g.keyboard.press('KeyP'); ok('pause',g.evaluate('ride.page')=='card'); n=g.evaluate('ride.run.letters'); g.reload(); g.wait_for_function('window.ride'); ok('it is remembered',g.evaluate("ride.save.places[ride.save.world].letters")==n)
    else:
        T=W=='trails'; g.wait_for_function('window.trails' if T else 'window.ride'); g.wait_for_timeout(1500); g.evaluate("document.querySelectorAll('#page,#hud').forEach(e=>e.style.visibility='hidden')")
        N=g.evaluate("import('../styles.mjs').then(m=>Object.keys(m.STYLES))"); seen={}
        for n in N:
            g.evaluate('n=>trails.scene.look_(n)' if T else 'n=>{ride.scene.look(n);ride.scene.fresh=true}',n); g.wait_for_timeout(500); s=g.screenshot(); import hashlib,io; from PIL import Image; im=Image.open(io.BytesIO(s)).convert('L').resize((64,36)); d=list(im.tobytes()); m=sum(d)/len(d); v=(sum((x-m)**2 for x in d)/len(d))**.5; seen[n]=v; ok(f'{n} draws something',v>6 and not E,[round(v,1),E[:1]]); E.clear(); open(f'{O}/{"t" if T else "r"}-{n}.png','wb').write(s)
    ok('no errors',not E,E); b.close()
sys.exit(1 if bad else 0)
