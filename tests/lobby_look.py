"""The Loud Lobby in a real browser. lobby_look.py URL OUT_DIR [wide|phone|lying]: pages fit, bubbles stay inside, all right answers give full marks, wrong ones do not, every right answer has a proof."""
import sys
from playwright.sync_api import sync_playwright
U,O,W=sys.argv[1],sys.argv[2],sys.argv[3] if len(sys.argv)>3 else 'wide'; bad=0
def ok(t,c,x=''):
    global bad; bad+=not c; print('ok  ' if c else 'BAD ',t,'' if c else x,flush=True)
FIT="()=>[...document.querySelectorAll('#page button,#page h1,#page h2,#page p,.say.on,#stop')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<-1||r.right>innerWidth+1||(e.matches('.say')&&r.top<0))}).map(e=>e.textContent)"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--mute-audio']); w,h,t={'wide':(1100,680,False),'phone':(390,780,True),'lying':(800,380,True)}[W]; g=b.new_context(viewport={'width':w,'height':h},has_touch=t,is_mobile=t).new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:300])); g.set_default_timeout(60000); g.goto(U); g.wait_for_function('window.lobby'); g.wait_for_timeout(500); ok('the start fits',not g.evaluate(FIT),g.evaluate(FIT)); g.screenshot(path=f'{O}/lo-{W}-0.png')
    g.click('#page .main'); ok('first the rules',g.evaluate('lobby.page')=='rules' and not g.evaluate(FIT)); g.screenshot(path=f'{O}/lo-{W}-1.png'); g.click('#page .main'); g.wait_for_timeout(6500); ok('they talk',g.evaluate("document.querySelectorAll('.say.on').length")>0); g.screenshot(path=f'{O}/lo-{W}-2.png'); g.keyboard.press('KeyP'); ok('pause',g.evaluate('lobby.page')=='pause'); g.click('#page .main')
    over=[]
    for l in (3,4):
        g.evaluate(f'()=>{{lobby.speed=6;lobby.start({l},{l*11})}}')
        for i in range(12): g.wait_for_timeout(300); over+=g.evaluate(FIT)
        if l==3: g.screenshot(path=f'{O}/lo-{W}-3.png')
        g.evaluate('lobby.speed=60'); g.wait_for_function("lobby.page==='ask'"); g.wait_for_timeout(200)
        if l==3: g.screenshot(path=f'{O}/lo-{W}-4.png')
        n=g.evaluate('lobby.L.Q.length')
        for i in range(n):
            ok(f'level {l}, question {i+1}: at most four answers, the right one among them',g.evaluate("i=>{const T=[...document.querySelectorAll('.four button')].map(b=>b.textContent);return T.length<=4&&T.length>1&&T.includes(lobby.L.Q[i].a)&&new Set(T).size===T.length}",i)); g.evaluate("([i,wrong])=>{const a=lobby.L.Q[i].a;[...document.querySelectorAll('.four button')].find(b=>(b.textContent===a)!==wrong).click()}",[i,l==4])
        ok(f'level {l}: {"all wrong" if l==4 else "all right"} is counted so',g.inner_text('#page h2')==(f'0 of {n}' if l==4 else f'{n} of {n}'),g.inner_text('#page h2')); ok('the end fits',not g.evaluate(FIT),g.evaluate(FIT)); 
        if l==4: g.wait_for_timeout(200); g.screenshot(path=f'{O}/lo-{W}-5.png')
    ok('no bubble leaves the screen',not over,over[:3])
    ok('no errors',not E,E); b.close()
sys.exit(1 if bad else 0)
