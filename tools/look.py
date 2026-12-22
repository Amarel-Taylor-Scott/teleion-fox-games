import sys
from playwright.sync_api import sync_playwright
url,out=sys.argv[1:3]
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()); errs=[]
    g=b.new_page(viewport={'width':1280,'height':720}); g.set_default_timeout(12000); g.on('pageerror',lambda e:errs.append(str(e)[:300])); g.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' else None)
    g.goto(url+'#as=Rowan&seed=fox'); g.wait_for_timeout(1800); g.screenshot(path=out+'/p0.png'); g.evaluate('foundry.play()'); g.wait_for_timeout(500)
    g.evaluate("foundry.open('This','SnowHare')"); g.wait_for_timeout(700); g.screenshot(path=out+'/p1.png')
    g.evaluate("foundry.open('Map','Lark')"); g.wait_for_timeout(700); g.screenshot(path=out+'/p2.png')
    g.evaluate("foundry.open('Packs')"); g.wait_for_timeout(400); g.click('#p-night'); g.wait_for_timeout(1500); g.screenshot(path=out+'/p3.png')
    g.evaluate("foundry.open('Ask')"); g.wait_for_timeout(500); g.screenshot(path=out+'/p4.png')
    g.evaluate("foundry.open('Check')"); g.wait_for_timeout(500); g.screenshot(path=out+'/p5.png')
    print('errors',errs[:4]); b.close()
