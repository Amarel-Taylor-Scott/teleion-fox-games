"""The big game, played with thumbs, by real touches. thumbs_look.py URL OUT_DIR [up|lying]"""
import sys
from playwright.sync_api import sync_playwright
U,O,D=sys.argv[1],sys.argv[2],sys.argv[3] if len(sys.argv)>3 else 'up'; bad=0
def ok(t,c,x=''):
    global bad; bad+=not c; print('ok  ' if c else 'BAD ',t,'' if c else x,flush=True)
OVER="""()=>{const L=[...document.querySelectorAll('#pad button,#bar button,#quick button')].filter(b=>b.offsetWidth).map(b=>[b.textContent.trim()||b.title,b.getBoundingClientRect()]),o=[];for(let i=0;i<L.length;i++){const a=L[i][1];if(a.left<-1||a.right>innerWidth+1||a.top<-1||a.bottom>innerHeight+1)o.push(L[i][0]+' outside');for(let j=i+1;j<L.length;j++){const b=L[j][1],x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>6&&y>6&&Math.hypot((a.left+a.right-b.left-b.right)/2,(a.top+a.bottom-b.top-b.bottom)/2)<(a.width+b.width)/2-4)o.push(L[i][0]+' on '+L[j][0])}}return o}"""
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()); w,h=(390,780) if D=='up' else (800,380); c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:200])); g.set_default_timeout(50000); g.goto(U,wait_until='commit'); g.wait_for_function('window.foundry')
    g.evaluate("()=>{foundry.enter('story');foundry.goRealm('FoxValley')}"); g.wait_for_function('foundry.world&&foundry.world.player'); 
    for i in range(24): # the story may be skipped, and a card may be closed, as a player would
        if g.evaluate("!document.getElementById('hud').hidden&&document.getElementById('skip').hidden&&!document.querySelector('#card.on')"): break
        g.evaluate("()=>{const s=document.getElementById('skip');if(!s.hidden)s.click();else document.querySelector('#card.on button')?.click()}"); g.wait_for_timeout(500)
    g.wait_for_timeout(600)
    ring="()=>{const e=document.getElementById('stick'),r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,e.className,getComputedStyle(e).opacity]}"
    ok('the stick can be seen while it waits',float(g.evaluate(ring)[3])>.3,g.evaluate(ring)); ok('no button lies on another',not g.evaluate(OVER),g.evaluate(OVER)); g.screenshot(path=f'{O}/thumb-{D}-wait.png')
    s=c.new_cdp_session(g); T=lambda t,*P:s.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(P)]}); X,Y=w*.24,h*.66; at=lambda:g.evaluate('[foundry.world.player.x,foundry.world.player.z]'); a=at(); T('touchStart',(X,Y)); T('touchMove',(X+4,Y-50)); g.wait_for_timeout(1500); z=at(); r=g.evaluate(ring)
    ok('a thumb on the left makes the fox walk',abs(a[0]-z[0])+abs(a[1]-z[1])>.8,[a,z]); ok('the ring is under the thumb',abs(r[0]-X)<4 and abs(r[1]-Y)<4 and r[2]=='on',r)
    T('touchMove',(X+4,Y-110)); g.wait_for_timeout(500); ok('pushed far, it glows',g.evaluate(ring)[2]=='on far',g.evaluate(ring)); g.screenshot(path=f'{O}/thumb-{D}-sprint.png'); T('touchEnd'); g.wait_for_timeout(300); ok('let go, it waits again',g.evaluate(ring)[2]=='')
    g.evaluate("()=>{const w=foundry.world;w.law={...w.law,spirit:12}}"); g.wait_for_timeout(300); ok('Spirit shows when the fox can do it',g.evaluate("!document.querySelector('[data-k=spirit]').hidden")); g.evaluate("()=>{const w=foundry.world;if(!w.kits.length)w.kits.push('x')}"); g.wait_for_timeout(250); ok('Call shows when there are kits',g.evaluate("!document.querySelector('[data-k=call]').hidden")); ok('still no button on another',not g.evaluate(OVER),g.evaluate(OVER)); g.screenshot(path=f'{O}/thumb-{D}-all.png'); ok('no errors',not E,E); b.close()
sys.exit(1 if bad else 0)
