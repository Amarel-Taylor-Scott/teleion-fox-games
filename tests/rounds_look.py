"""The rounds of small games in a real browser: they follow each other without a click, the text can be read, nothing covers the fox. rounds_look.py URL OUT_FOLDER [game ...]   VIEW=wide, phone or lost does one part"""
import sys,os,time
from playwright.sync_api import sync_playwright
url,out=sys.argv[1].rstrip('/'),sys.argv[2]; games=sys.argv[3:] or ['TrailRun','CrystalMirrors','OwlWatch']; os.makedirs(out,exist_ok=True); bad=0
COVER="""()=>{const w=foundry.world,p=w.player,v=foundry.view.cam.position.clone().set(p.x,p.y+.5,p.z).project(foundry.view.cam),x=(v.x+1)/2*innerWidth,y=(1-v.y)/2*innerHeight,R=['#big b','#big span','#clock','#toasts div','#prompt','#quest','#line span','#pad button'].flatMap(q=>[...document.querySelectorAll(q)].filter(e=>e.textContent&&e.offsetParent!==null&&getComputedStyle(e).opacity>.3&&getComputedStyle(e).visibility==='visible'&&(!e.closest('#line')||e.closest('#line').classList.contains('on'))).map(e=>{const g=document.createRange();g.selectNodeContents(e);return[q,g.getBoundingClientRect()]}));
 return{over:R.filter(([,r])=>r.width&&x>r.left-24&&x<r.right+24&&y>r.top-24&&y<r.bottom+24).map(r=>r[0]),out:R.filter(([,r])=>r.width&&(r.left<0||r.right>innerWidth+1)).map(r=>r[0]),fox:[Math.round(x),Math.round(y)]}}"""
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split())
    for name,w,h,touch in [v for v in (('wide',1280,720,False),('phone',390,844,True)) if os.environ.get('VIEW','') in ('',v[0])]:
        for G in games:
            c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:200])); g.set_default_timeout(120000)
            def until(js,secs,what):
                t=time.time()
                while time.time()-t<secs:
                    if g.evaluate(js): return True
                    time.sleep(.15)
                g.screenshot(path=f'{out}/{name}-{G}-bad.png'); print('BAD',name,G,'waited for',what,E); return False
            g.goto(f'{url}/#game={G}',wait_until='commit'); g.wait_for_selector("#card.on button:text-is('Start')"); time.sleep(1.2); g.screenshot(path=f'{out}/{name}-{G}-0.png'); g.click("#card.on button:text-is('Start')")
            seen=[]
            for k in range(5):
                if not until(f"()=>foundry.world.round==={k}&&!document.querySelector('#veil:not(.off)')&&!document.querySelector('#card.on')",60,f'round {k+1}'): bad+=1; break
                if k: time.sleep(.7)
                r=g.evaluate(COVER); sign=g.evaluate("()=>document.getElementById('big').hidden?'':document.getElementById('big').innerText.replace(/\\n+/g,' / ')"); seen.append(sign); g.screenshot(path=f'{out}/{name}-{G}-{k+1}.png')
                if r['over'] or r['out'] or k and not sign: bad+=1; print('BAD',name,G,'round',k+1,r,sign)
                # the rule player does the round at once; the page only has to notice that it is won
                if g.evaluate("async()=>{const {guide}=await import('./engine/sim.mjs'),w=foundry.world;let n=0;for(;!w.done&&n<60*300;n++)w.step(guide(w));return w.events.some(e=>e.kind==='won')}") is not True: bad+=1; print('BAD',name,G,'round',k+1,'was not won')
            if until("()=>!!document.querySelector('#card.on .stars')",30,'the last card'): time.sleep(.8); g.screenshot(path=f'{out}/{name}-{G}-end.png')
            else: bad+=1
            print(name,G,seen[1:],g.evaluate("()=>[foundry.sv.won,foundry.sv.rounds]"),'errors',E); bad+=len(E); c.close()
    if os.environ.get('VIEW') in ('phone','wide'): b.close(); sys.exit(1 if bad else 0)
    # a lost round is tried again, and what was earned stays
    c=b.new_context(viewport={'width':1280,'height':720}); g=c.new_page(); g.set_default_timeout(150000); g.goto(f'{url}/#game=TailTag',wait_until='commit'); g.wait_for_selector("#card.on button:text-is('Start')"); g.click("#card.on button:text-is('Start')"); g.evaluate("async()=>{const {guide}=await import('./engine/sim.mjs'),w=foundry.world;while(!w.done)w.step(guide(w))}")
    g.wait_for_function("()=>foundry.world.round===1&&!document.querySelector('#card.on')"); time.sleep(1.5); g.evaluate("()=>{foundry.world.fail='time'}"); g.wait_for_selector("#card.on button:text-is('Try this round again')"); time.sleep(.6); g.screenshot(path=f'{out}/lost.png'); print('lost:',g.inner_text('#card').replace('\n',' | '))
    g.click("#card.on button:text-is('Try this round again')"); g.wait_for_function("()=>foundry.world.round===1&&!foundry.world.done&&!document.querySelector('#card.on')"); print('tried again: round',g.evaluate("foundry.world.round+1"))
    g.evaluate("()=>foundry.back()"); time.sleep(2.5); g.evaluate("()=>{foundry.goGame('TailTag')}"); g.wait_for_selector("#card.on button:text-is('Go on with round 2')"); print('comes back to: Go on with round 2'); c.close(); b.close()
sys.exit(1 if bad else 0)
