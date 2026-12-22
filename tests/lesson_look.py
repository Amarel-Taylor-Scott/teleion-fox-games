"""The whole first lesson in a real browser. Where a person opens a page or presses a key, so does this test. lesson_look.py URL"""
import sys,time
from playwright.sync_api import sync_playwright
url=sys.argv[1].rstrip('/')
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()); g=b.new_page(viewport={'width':900,'height':560}); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:200])); g.set_default_timeout(20000); t0=time.time()
    g.goto(url+'/#open=kingdom',wait_until='commit')
    def until(js,secs=60,what=''):
        t=time.time()
        while time.time()-t<secs:
            try:
                if g.evaluate(js): return
            except Exception: pass
            time.sleep(.2)
        print('BAD waited for',what or js,'| step',g.evaluate("()=>{const t=foundry.world.tasks[0];return[foundry.world.place,t?.steps?.[t.s.i]?.[0],t?.n]}"),E); g.screenshot(path='/tmp/lesson_bad.png'); sys.exit(1)
    STEP="(()=>{const t=foundry.world.tasks[0];return t.steps?.[t.s.i]?.[0]})()"
    until("()=>foundry.world.place==='KitMeadow'&&!!document.querySelector('#enough')",90,'the meadow'); time.sleep(1); g.evaluate("()=>{foundry.watch(true);const own=foundry.world,step=own.step.bind(own);own.step=i=>{const t=own.tasks[0];if(!window.MINE&&t.steps?.[t.s.i]?.[0]==='eat'){window.MINE=1;foundry.watch(false);i={}}return step(i)}}")
    until("()=>window.MINE===1",200,'the berries'); print('ok  berries picked',round(time.time()-t0),'s'); g.evaluate("()=>foundry.watch(false)")
    g.keyboard.press('i'); g.locator("#sheet button:has-text('Berries')").first.click(); g.locator("#sheet button:has-text('Eat')").first.click(); print('ok  eaten from the pack page'); g.keyboard.press('Escape')
    until(f"()=>{STEP}!=='eat'",15,'the next step after eating'); g.evaluate("()=>{foundry.play(true);foundry.watch(true)}")
    until("()=>!!foundry.world.arena",200,'the small game behind the ring'); print('ok  through the ring',round(time.time()-t0),'s'); time.sleep(1.5); g.locator("#card button:text-is('Back')").click(); until("()=>foundry.world.place==='KitMeadow'",30,'back in the meadow'); time.sleep(1); g.evaluate("()=>{foundry.play(true);foundry.watch(true)}")
    until("()=>foundry.world.place==='Kingdom'",200,'the kingdom behind the gate'); print('ok  the gate leads to the kingdom',round(time.time()-t0),'s',E); b.close(); sys.exit(1 if E else 0)
