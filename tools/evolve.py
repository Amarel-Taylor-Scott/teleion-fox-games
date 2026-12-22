"""The grove and the land of the day in a real browser. evolve.py URL [grove|day|front]"""
import sys
from playwright.sync_api import sync_playwright
U,W=sys.argv[1],sys.argv[2]
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()); E=[]
    def until(g,x,n=160):
        for _ in range(n):
            if g.evaluate('()=>!!('+x+')'): return
            g.wait_for_timeout(400)
        raise SystemExit('waited too long: '+x)
    def pg(h,w=1000,hh=562): g=b.new_context(viewport={'width':w,'height':hh}).new_page(); g.set_default_timeout(100000); g.on('pageerror',lambda e:E.append(str(e)[:300])); g.goto(U+h,wait_until='commit'); until(g,'window.foundry?.world'); return g
    if W=='grove':
        a=pg('#open=grove'); until(a,"window.foundry?.world?.place==='CommonGrove'"); a.wait_for_timeout(2500); n=a.evaluate("foundry.world.list.filter(e=>/Sprout/.test(e.type)).length"); 
        a.evaluate("()=>{const p=foundry.world.player;p.x=-14;p.z=9;p.y=foundry.world.land.height(p.x,p.z)}"); a.wait_for_timeout(900); print('prompt:',a.evaluate("document.getElementById('prompt').textContent")); a.keyboard.press('KeyE',delay=120); a.wait_for_timeout(3000); m=a.evaluate("foundry.world.list.filter(e=>/Sprout/.test(e.type)).length"); a.screenshot(path='qa/d/ev_grove.png'); print('sprouts',n,'then',m)
        c=pg('#open=grove'); until(c,"window.foundry?.world?.place==='CommonGrove'"); c.wait_for_timeout(1500); print('second player sees',c.evaluate("foundry.world.list.filter(e=>/Sprout/.test(e.type)).length"))
        c.evaluate("()=>{const w=foundry.world,e=w.list.find(e=>e.type==='Sprout'),p=w.player;p.x=e.x+1.5;p.z=e.z;p.y=w.land.height(p.x,p.z)}"); c.wait_for_timeout(900); print('at a tree:',c.evaluate("document.getElementById('prompt').textContent"))
    if W=='day':
        a=pg('#open=today'); until(a,"window.foundry?.mode==='today'&&foundry.world.tick>60"); a.wait_for_timeout(2500); a.screenshot(path='qa/d/ev_day.png'); print(a.evaluate("()=>[foundry.world.place,foundry.sv.seed,foundry.world.law.gravity,document.getElementById('line').textContent]"))
        a.evaluate("()=>foundry.home()"); a.wait_for_timeout(2000); print('home again: gravity',a.evaluate("foundry.world.law.gravity"),'mode',a.evaluate("foundry.mode"))
    if W=='front':
        for n,w,h in (('w',1280,720),('p',390,844)):
            a=pg('',w,h); a.wait_for_timeout(1500); a.screenshot(path=f'qa/d/ev_{n}.png'); print(n,a.evaluate("()=>{const c=document.querySelector('.front').getBoundingClientRect();return [Math.round(c.top),Math.round(c.bottom),innerHeight]}"))
    print('errors',E); b.close()
