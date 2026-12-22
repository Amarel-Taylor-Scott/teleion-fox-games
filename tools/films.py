"""Plays films in a real browser: each sentence must change in time and the film must end. films.py URL FilmId:Place ..."""
import sys,time
from playwright.sync_api import sync_playwright
url=sys.argv[1]; bad=0
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split())
    for a in sys.argv[2:]:
        f,pl=a.split(":"); g=b.new_page(viewport={"width":640,"height":400},bypass_csp=True); E=[]; g.on("pageerror",lambda e:E.append(str(e)[:200]))
        g.goto(url); g.wait_for_selector("#front",timeout=60000)
        n,want=g.evaluate("f=>{const S=Object.values(foundry.onto.part(f,'Shots').list);return[S.filter(s=>s.say).length,S.reduce((n,s)=>n+s.secs,0)]}",f)
        g.evaluate("([f,p])=>{foundry.cinema(f,p)}",[f,pl]); g.wait_for_function("document.body.classList.contains('film')",timeout=60000)
        t0=t=time.time(); last=None; seen=[]; worst=0; low=0
        while time.time()-t0<want*2.5+20 and g.evaluate("document.body.classList.contains('film')"):
            s=g.evaluate("document.querySelector('#line span,#line :nth-child(2)')?.textContent")
            if s!=last:
                if last: worst=max(worst,time.time()-t)
                last=s; t=time.time(); seen.append(s)
            low=max(low,g.evaluate("()=>{const w=foundry.world;return Math.max(0,...foundry.view.foxes.filter(f=>f.root.visible&&f.e.on!==false).map(f=>w.water-f.root.position.y-.6*f.root.scale.x),...[foundry.view.cam].map(c=>Math.max(w.land.height(c.position.x,c.position.z),w.water)+.1-c.position.y))}"))
            g.wait_for_timeout(250)
        done=not g.evaluate("document.body.classList.contains('film')"); ok=done and len([s for s in seen if s])>=n and worst<16 and low<.02 and not E; bad+=not ok
        print("ok  " if ok else "FAIL",f,"sentences",len(seen),"of",n,"under water",round(low,2),"longest",round(worst,1),"s, film",round(time.time()-t0),"s, planned",want,"s",E,flush=True); g.close()
    b.close()
sys.exit(1 if bad else 0)
