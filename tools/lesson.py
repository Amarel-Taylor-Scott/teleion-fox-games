"""The tutorial in a real browser: to the ring, into the small game, back, through the gate, and out into the valley. lesson.py URL"""
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()); E=[]; g=b.new_page(viewport={'width':720,'height':405}); g.on('pageerror',lambda e:E.append(str(e)[:300])); g.goto(sys.argv[1],timeout=60000); g.wait_for_selector('#front',timeout=60000)
    g.evaluate("()=>{foundry.sheet('everything')}"); g.click("text=The little meadow",timeout=20000); g.wait_for_function("()=>foundry.world.place==='KitMeadow'",timeout=20000); g.wait_for_timeout(1500)
    # skip ahead to the ring: the lessons before it are covered by the unit test
    g.evaluate("()=>{const w=foundry.world,t=w.tasks[0],i=t.steps.findIndex(s=>s[0]==='portal');t.s.i=i;t.n=i;w.did={};t.s.at=w.tick-600;const r=w.portals[0],q=w.player;q.x=r.x+Math.sin(r.rot)*4;q.z=r.z+Math.cos(r.rot)*4;q.y=w.land.height(q.x,q.z);foundry.watch(true)}")
    g.wait_for_function("()=>!!foundry.world.arena",timeout=40000); print('in the small game:',g.evaluate("foundry.world.place"),flush=True); g.wait_for_timeout(1500); g.click("#card button:text-is('Back')",timeout=20000)
    g.wait_for_function("()=>foundry.world.place==='KitMeadow'",timeout=30000); g.wait_for_timeout(2500); print('back, step:',g.evaluate("()=>{const t=foundry.world.tasks[0];return t.steps[t.s.i]?.[0]}"),flush=True); g.screenshot(path='qa/d/l_ring.png',timeout=60000)
    g.evaluate("()=>foundry.watch(true)"); g.wait_for_function("()=>foundry.world.place!=='KitMeadow'||foundry.world.tasks[0].state==='done'",timeout=60000); print('lesson over:',g.evaluate("foundry.world.tasks[0].state"),E); b.close()
