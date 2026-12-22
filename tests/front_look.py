"""Walks through every question of the start, with pictures, and starts what each path promises. front_look.py URL PICTURES look|paths"""
import sys,time,os
from playwright.sync_api import sync_playwright
url,out,what=sys.argv[1].rstrip('/'),sys.argv[2],sys.argv[3]; os.makedirs(out,exist_ok=True); bad=0
A="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()
WALK={'home':[],'whoStory':['Play'],'others':['Play with others'],'room':['Play with others','No, start a new room'],'code':['Play with others','Yes, I have a code'],'who':['Something else','Something short','The party board'],'mood':['Something else'],'short':['Something else','Something short'],'calm':['Something else','Just wandering']}
PATHS=[(['Play','Lark'],"foundry.world.place==='FoxValley'&&foundry.sv.hero==='Lark'"),(['Something else','A longer journey'],"foundry.world.place==='Kingdom'"),(['Something else','Something short','Today’s land'],"foundry.mode==='today'"),(['Something else','Something short','One small game'],"!!foundry.world.arena"),(['Something else','Something short','The party board','Burdock the bear'],"!!foundry.party"),(['Something else','Just wandering','The open world','Skitter the squirrel'],"foundry.mode==='roam'&&foundry.world.player.type==='Skitter'"),(['Something else','Just wandering','Watch the fox play'],"foundry.world.tick>60&&!document.querySelector('#card').classList.contains('on')")]
def ok(n,c):
    global bad; print('ok ' if c else 'BAD',n,flush=True); bad+=not c
with sync_playwright() as p:
    b=p.chromium.launch(args=A)
    def page(w,h):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=w<700); g=c.new_page(); g.E=[]; g.on('pageerror',lambda e:g.E.append(str(e)[:200])); g.set_default_timeout(20000); g.goto(url+'/#lesson=no',wait_until='commit'); g.wait_for_selector('#front',timeout=60000); return c,g
    pick=lambda g,t:g.locator(f"#front button:has(b:text-is('{t}'))").click()
    if what=='look':
        for w,h in((1280,720),(390,780),(1024,560)):
            c,g=page(w,h); g.wait_for_timeout(1200)
            for s,path in WALK.items():
                g.evaluate("()=>{document.querySelector('#front .back')&&0}"); 
                while g.locator('#front .back').count(): g.locator('#front .back').click()
                for t in path: pick(g,t)
                at=g.get_attribute('#front','data-at'); r=g.evaluate("()=>{const c=document.querySelector('#card'),L=[...document.querySelectorAll('#front button,#front input,#front a')].map(e=>e.getBoundingClientRect());return{n:document.querySelectorAll('#front .answers button').length,out:L.filter(r=>r.left<0||r.right>innerWidth+1).length,low:L.filter(r=>r.height<43).length,scroll:c.scrollHeight-c.clientHeight}}")
                g.screenshot(path=f'{out}/{w}-{s}.png'); ok(f'{w} {s} {r}',at==s and r['out']==0 and r['low']==0 and (r['n']<=4 or s=='who') and r['scroll']<=(0 if w>900 or s!='who' else 60))
            while g.locator('#front .back').count(): g.locator('#front .back').click()
            pick(g,'Something else'); pick(g,'Show me everything'); g.wait_for_timeout(300); g.screenshot(path=f'{out}/{w}-everything.png'); g.locator("#sheet button:has(b:text-is('Versions'))").click(); g.wait_for_timeout(200); g.click("#sheet header button"); ok(f'{w} closing a page goes back to the list',g.is_visible('text=Older foxes')); g.keyboard.press('Escape'); ok(f'{w} and then to the question',g.get_attribute('#front','data-at')=='mood'); g.keyboard.press('Escape'); ok(f'{w} Escape goes one step back',g.get_attribute('#front','data-at')=='home'); ok(f'{w} no errors {g.E}',not g.E); c.close()
    else:
        only=sys.argv[4].split(',') if len(sys.argv)>4 else None
        for i,(path,js) in enumerate(PATHS):
            if only and str(i) not in only: continue
            c,g=page(900,560)
            for t in path: pick(g,t)
            t=time.time(); done=False
            while time.time()-t<40 and not done:
                try: done=g.evaluate('()=>'+js)
                except Exception: pass
                time.sleep(.3)
            ok(' > '.join(path)+f' {round(time.time()-t,1)} s {g.E}',done and not g.E); c.close()
    b.close()
sys.exit(1 if bad else 0)
