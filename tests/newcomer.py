"""A brand new visitor through every door: all must begin in the little meadow and end up where they wanted. newcomer.py URL [picture prefix] [door]"""
import sys,time
from playwright.sync_api import sync_playwright
url=sys.argv[1].rstrip('/'); pic=sys.argv[2] if len(sys.argv)>2 else None; only=sys.argv[3] if len(sys.argv)>3 else None; bad=0
DOORS={'kingdom':('#open=kingdom',None,'Kingdom'),'today':('#open=today',None,None),'grove':('#open=grove',None,'CommonGrove'),'story':('',['Play','Rowan'],'FoxValley'),'world':('',['Something else','Just wandering','The open world','Rowan the fox'],'FoxValley')}
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split())
    for d,(h,clicks,to) in DOORS.items():
        if only and d not in only.split(','): continue
        phone=d in('today','story'); c=b.new_context(viewport={'width':390,'height':780} if phone else {'width':1280,'height':720},has_touch=phone,is_mobile=phone); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:200])); g.set_default_timeout(30000)
        def until(js,secs=40):
            t=time.time()
            while time.time()-t<secs:
                try:
                    if g.evaluate(js): return True
                except Exception: pass
                time.sleep(.3)
            return False
        def say(n,ok):
            global bad; print('ok ' if ok else 'BAD',d,n,E if not ok else ''); bad+=not ok
        g.goto(url+'/'+h,wait_until='commit'); until("()=>window.foundry?.world&&document.querySelector('#front, #enough')")
        for t in clicks or []: g.wait_for_timeout(700); g.locator(f"button:visible:has(b:text-is('{t}')), button:visible:text-is('{t}')").first.click()
        say('begins in the meadow',until("()=>foundry.world.place==='KitMeadow'&&!!document.querySelector('#enough')")); g.wait_for_timeout(2600)
        if pic: g.screenshot(path=f'{pic}-{d}.png')
        if d=='kingdom': # to the end of the lesson and through the gate, on its own paws
            g.evaluate("()=>{const w=foundry.world,t=w.tasks[0];t.state='done';w.open=true;const G=w.gate,q=w.player;q.x=G.x;q.z=G.z+9;q.y=w.land.height(q.x,q.z);foundry.watch(true)}")
        else: g.click('#enough')
        say('leads to '+(to or 'the land of the day'),until(f"()=>foundry.world.place!=='KitMeadow'&&({'foundry.world.place==='+repr(to) if to else 'foundry.mode===`today`'})")); say('the button is gone',g.evaluate("()=>!document.querySelector('#enough')"))
        g.goto('about:blank'); g.goto(url+'/#open=kingdom',wait_until='commit'); say('next time straight to the kingdom',until("()=>foundry.world?.place==='Kingdom'")); say('no errors',not E); c.close()
    b.close()
sys.exit(1 if bad else 0)
