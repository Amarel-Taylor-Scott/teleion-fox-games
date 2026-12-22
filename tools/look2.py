import sys
from playwright.sync_api import sync_playwright
url,out,which=sys.argv[1:4]
A="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()
FAST="n=>{const w=foundry.world;for(let i=0;i<n&&!w.done;i++)w.step(G(w));}"
with sync_playwright() as p:
    b=p.chromium.launch(args=A); errs=[]
    def pg(**k):
        g=b.new_context(**k).new_page(); g.set_default_timeout(12000); g.on('pageerror',lambda e:errs.append(str(e)[:300])); g.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' else None); return g
    if which=='story':
        g=pg(viewport={'width':1280,'height':720}); g.goto(url+'#as=Lark&seed=moon&ch=WhatTheIceKept'); g.wait_for_timeout(1500); g.evaluate("import('./engine/sim.mjs').then(m=>window.G=m.guide)"); g.evaluate('foundry.play()'); g.wait_for_timeout(300)
        g.evaluate("()=>{const w=foundry.world;let i=0;while(!w.open&&i++<20000)w.step(G(w));foundry.watch(true)}"); g.wait_for_timeout(2600); g.screenshot(path=out+'/s1.png')
        g.goto('about:blank'); g.goto(url+'#as=Rowan&seed=fox&ch=AHomeForThree'); g.wait_for_timeout(1500); g.evaluate("import('./engine/sim.mjs').then(m=>window.G=m.guide)"); g.evaluate('foundry.play()'); g.wait_for_timeout(300)
        g.evaluate("()=>{const w=foundry.world;let i=0;while(!w.done&&i++<20000)w.step(G(w))}"); g.wait_for_timeout(5000); g.screenshot(path=out+'/s2.png'); print('end card:',g.inner_text('#card h1'),'|',g.inner_text('#card p')[:60])
        for n,h in (('s3','#as=Rowan&seed=fox&with=night'),('s4','#as=Lark&seed=fox&with=snowfall,giants')):
            g.goto('about:blank'); g.goto(url+h); g.wait_for_timeout(1500); g.evaluate('foundry.play();foundry.watch(true)'); g.wait_for_timeout(4500); g.screenshot(path=f'{out}/{n}.png')
    else:
        g=pg(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2); g.goto(url); g.wait_for_timeout(4500); g.screenshot(path=out+'/m1.png'); g.tap('text=Play as Lark'); g.wait_for_timeout(3500); g.tap('text=Begin'); g.wait_for_timeout(1500); g.screenshot(path=out+'/m2.png'); g.tap('#inside'); g.wait_for_timeout(500); g.evaluate("foundry.open('This','Lark')"); g.wait_for_timeout(500); g.screenshot(path=out+'/m3.png'); print('overflow',g.evaluate('document.documentElement.scrollWidth-innerWidth'))
        g=pg(viewport={'width':1280,'height':720}); g.goto(url); g.wait_for_timeout(5000); g.click('text=Play as Rowan'); g.wait_for_timeout(3500); g.click('text=Begin'); x0=g.evaluate('[foundry.world.player.x,foundry.world.player.z]'); g.keyboard.down('w'); g.wait_for_timeout(1500); g.keyboard.press('Space'); g.keyboard.up('w'); x1=g.evaluate('[foundry.world.player.x,foundry.world.player.z]'); print('keyboard moved',round(((x0[0]-x1[0])**2+(x0[1]-x1[1])**2)**.5,1))
        g.wait_for_timeout(500); g.mouse.click(640,400); g.wait_for_timeout(700); print('tapped:',g.inner_text('#page h2') if g.locator('#panel').is_visible() else None)
        g.evaluate("foundry.open('This','Tree')"); g.wait_for_timeout(300); g.locator('input[aria-label=Size]').fill('3'); g.wait_for_timeout(1500); print('trees now',g.evaluate("[foundry.onto.part('Pine','Look').size,foundry.onto.part('SkyTree','Look').size]"),g.evaluate('location.hash')); g.screenshot(path=out+'/s5.png')
        g.goto('about:blank'); g.goto(url+'#as=__proto__&seed=%3Cimg%3E&ch=constructor&with=x,night&change=Tree.Look.size=abc;Object.x.y=1;__proto__.a.b=2'); g.wait_for_timeout(2500); print('bad link title:',g.inner_text('#card h1'))
    print(which,'errors',errs[:4]); b.close()
