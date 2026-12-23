"""Lantern Rows in a real browser. rows_look.py URL OUT_DIR [phone|wide|lying]
Every page at three sizes, a real pull with the finger, a wrong pull, a level won and lost, a duel to its end, and a start without any network."""
import sys
from playwright.sync_api import sync_playwright
U,O=sys.argv[1],sys.argv[2]; bad=0
def ok(t,c,x=''):
    global bad; bad+=not c; print('ok  ' if c else 'BAD ',t,'' if c else x,flush=True)
FIT="()=>[...document.querySelectorAll('#page button,#page h1,#page h2,#top>*,#foot>*,#perch img')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<-1||r.right>innerWidth+1)}).map(e=>e.textContent||e.alt)"
XY="i=>{const P=rows.P,r=document.getElementById('board').getBoundingClientRect();return[r.left+(P.ox+(i%P.w+.5)*P.u)/P.d,r.top+(P.oy+(Math.floor(i/P.w)+.5)*P.u)/P.d]}"
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,w,h,t in (('phone',390,844,True),('wide',1280,720,False),('lying',780,360,True)):
        if len(sys.argv)>3 and sys.argv[3]!=name: continue
        c=b.new_context(viewport={'width':w,'height':h},has_touch=t,is_mobile=t); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:300])); g.set_default_timeout(40000); g.goto(U); g.wait_for_function('window.rows'); g.wait_for_timeout(500)
        ok(name+': start fits',not g.evaluate(FIT),g.evaluate(FIT)); g.screenshot(path=f'{O}/rows_{name}_start.png')
        for q in ('rivals','map','settings','pieces'): g.evaluate(f'rows.{q}()'); g.wait_for_timeout(120); ok(f'{name}: {q} fits',not g.evaluate(FIT),g.evaluate(FIT))
        g.evaluate('rows.start(1)'); g.wait_for_function('rows.n===1&&!rows.busy&&!rows.page'); m=g.evaluate("rows.choose(rows.board,rows.CARE.sharp,()=>.5)"); x,y=g.evaluate(XY,m[0]); X,Y=g.evaluate(XY,m[1]); n=g.evaluate('rows.moves')
        g.mouse.move(x,y); g.mouse.down(); g.mouse.move((x+X)/2,(y+Y)/2,steps=3); g.mouse.move(X,Y,steps=3); g.mouse.up(); g.wait_for_function(f'rows.moves==={n}-1&&!rows.busy'); ok(name+': a pull makes a move',True)
        k=g.evaluate("()=>{const b=rows.board;for(let i=0;i<b.c.length-1;i++)if(b.beside(i,i+1)&&!b.can(i,i+1))return i}"); g.evaluate('k=>{rows.take(k);rows.take(k+1)}',k); g.wait_for_timeout(500); ok(name+': a wrong one costs nothing',g.evaluate('rows.moves')==n-1); g.screenshot(path=f'{O}/rows_{name}_level.png'); ok(name+': level fits',not g.evaluate(FIT),g.evaluate(FIT))
        g.evaluate("()=>{rows.P.speed=8;const b=rows.board;b.got=b.got.map(()=>99)}"); g.evaluate('rows.best()'); g.wait_for_function("rows.page==='end'"); ok(name+': won, with stars',g.locator('.stars .on').count()>0); g.click('text=Next basket'); g.wait_for_function('rows.n===2&&!rows.busy')
        g.evaluate("()=>{rows.board.need.take=[[0,999]]}")
        for i in range(60):
            if g.evaluate('rows.page'): break
            g.evaluate('rows.best()'); g.wait_for_function('!rows.busy||rows.page')
        ok(name+': lost is said kindly','No moves left' in g.inner_text('#page'))
        g.evaluate("rows.fight('Burdock','fair',7)"); g.wait_for_function('rows.duel&&!rows.busy&&!rows.page'); g.wait_for_timeout(300); g.screenshot(path=f'{O}/rows_{name}_duel.png'); ok(name+': duel fits',not g.evaluate(FIT),g.evaluate(FIT))
        for i in range(60):
            if g.evaluate('rows.page'): break
            g.evaluate("()=>{if(rows.duel.ready())rows.usePower()}"); g.evaluate("()=>rows.P.aim||document.querySelector('.power')?.textContent.includes('Touch')?rows.take(24):rows.best()"); g.wait_for_function('!rows.busy||rows.page')
        ok(name+': the duel ends',g.evaluate('rows.duel.over') and 'to' in g.inner_text('#page')); ok(name+': the picture always agreed with the rules',g.evaluate('rows.P.wrong??0')==0); ok(name+': no errors',not E,E)
        g.evaluate('rows.nextCup({at:3,points:900,again:true})'); g.click('text=Begin'); g.wait_for_function('rows.duel?.cup&&!rows.busy&&!rows.page'); g.evaluate('()=>{rows.duel.P[0].score=9999;rows.duel.turn=0;rows.duel.round=5}')
        for i in range(40):
            if g.evaluate('rows.page'): break
            g.evaluate('rows.best()'); g.wait_for_function('!rows.busy||rows.page')
        ok(name+': the cup can be won','cup is yours' in g.inner_text('#page')); ok(name+': no errors in the cup',not E,E)
        if name=='phone':
            g.evaluate("navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready)"); g.wait_for_timeout(2500); c.set_offline(True); g.reload(); g.wait_for_function('window.rows',timeout=25000); g.evaluate('rows.start(3)'); g.wait_for_function('rows.n===3&&!rows.busy'); ok('phone: plays without a network',True)
        c.close()
    b.close()
sys.exit(1 if bad else 0)
