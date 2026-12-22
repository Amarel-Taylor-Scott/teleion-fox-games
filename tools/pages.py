import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()); g=b.new_page(viewport={'width':1280,'height':720}); g.set_default_timeout(60000); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:200]))
    g.goto(sys.argv[1]); g.wait_for_selector('#front'); g.wait_for_timeout(1200)
    for k in (sys.argv[2:] or ['look','world','party','games','more','pack','menu','together']): g.evaluate(f"foundry.sheet('{k}')"); g.wait_for_timeout(900); g.screenshot(path=f'qa/p/s_{k}.png',timeout=60000)
    print(E); b.close()
