"""Gallery pictures of small games, played by the fox that plays itself. shots.py URL name:Game:seconds ..."""
import sys,io
from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()); g=b.new_page(viewport={'width':1200,'height':675}); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:300]))
    for a in sys.argv[2:]:
        n,k,t=a.split(':'); g.goto('about:blank'); g.goto(sys.argv[1]+'#game='+k); g.wait_for_function("window.foundry?.world?.arena",timeout=60000); g.add_style_tag(content='#hud,#card,.sheet,#line,#toasts{opacity:0!important}'); g.wait_for_timeout(1800)
        g.evaluate("()=>{foundry.cam(null);foundry.play(true);foundry.watch(true);foundry.view.dist=(foundry.view.dist??6)*.72}"); g.wait_for_timeout(int(float(t)*1000)); g.evaluate("()=>{if(foundry.view.pillar)foundry.view.pillar.material.visible=false}"); g.wait_for_timeout(150)
        Image.open(io.BytesIO(g.screenshot(timeout=60000))).convert('RGB').resize((720,405),Image.LANCZOS).save(f'gallery/art/{n}.jpg',quality=84); print(n,E[:1],flush=True)
    b.close()
