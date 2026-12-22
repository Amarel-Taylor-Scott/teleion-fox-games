import sys,json
from playwright.sync_api import sync_playwright
url,out,what=sys.argv[1:4]; args=sys.argv[4:]
A="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()
with sync_playwright() as p:
    b=p.chromium.launch(args=A); errs=[]; g=b.new_page(viewport={'width':1280,'height':720}); g.set_default_timeout(15000)
    g.on('pageerror',lambda e:errs.append(str(e)[:400])); g.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' else None); g.on('response',lambda r:errs.append(f'{r.status} {r.url}') if r.status>399 else None)
    g.goto(url); g.wait_for_timeout(2500)
    if what=='title': g.wait_for_timeout(1500); g.screenshot(path=out+'/t0.png')
    for a in args:
        n,secs=a.split(':'); secs=float(secs)
        if errs: break
        if n.startswith('sheet-'): g.evaluate(f"foundry.sheet('{n[6:]}')"); g.wait_for_timeout(500)
        elif n.startswith('film-'):
            r,f=n[5:].split('@'); g.evaluate("r=>{foundry.sv.hero='Rowan';if(!foundry.sv.seen.includes(r))foundry.sv.seen.push(r);foundry.goRealm(r)}",r); g.wait_for_timeout(2300); g.evaluate(f"()=>{{foundry.film('{f}')}}"); g.wait_for_timeout(secs*1000)
        elif what=='games': g.evaluate("r=>{foundry.sv.hero='Rowan';foundry.goGame(r)}",n); g.wait_for_timeout(1900); g.evaluate("foundry.play(true);foundry.watch(true)"); g.wait_for_timeout(secs*1000)
        else: g.evaluate("r=>{foundry.sv.hero='Rowan';if(!foundry.sv.seen.includes(r))foundry.sv.seen.push(r);if(r!='FoxValley')foundry.sv.tasks.FoxValley=[];foundry.goRealm(r)}",n); g.wait_for_timeout(2100); g.evaluate("foundry.watch(true)"); g.wait_for_timeout(secs*1000)
        g.screenshot(path=f"{out}/{n.replace('@','_')}.png"); print(n,'fps',g.evaluate('window.fps'),g.evaluate('foundry.world.list.length'))
    print('errors',errs[:4]); b.close()
