"""Opens the fox game and the shared grove from a running server, as a player would. image_look.py URL"""
import sys,time
from playwright.sync_api import sync_playwright
bad=0
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split())
    for path,js in(('/fox/#open=grove&lesson=no',"()=>window.foundry?.world?.place==='CommonGrove'&&foundry.world.tick>5"),('/racing/',"()=>document.readyState==='complete'")):
        g=b.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:200])); g.on('response',lambda r:E.append(f'{r.status} {r.url}') if r.status>=400 else 0); g.goto(sys.argv[1]+path,wait_until='commit'); t=time.time(); ok=False
        while time.time()-t<45 and not ok:
            try: ok=g.evaluate(js)
            except Exception: pass
            time.sleep(.4)
        print('ok ' if ok and not E else 'BAD',path,round(time.time()-t,1),'s',E); bad+=not ok or bool(E); g.close()
    b.close()
sys.exit(1 if bad else 0)
