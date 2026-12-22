#!/bin/sh
# Builds, opens the page in a real browser, and only then publishes. Afterwards it opens the public page the same way.
set -e; cd "$(dirname "$0")/.."; node tools/build.mjs | head -1
cat > /tmp/smoke.py <<'P'
import sys,time
from playwright.sync_api import sync_playwright
u=sys.argv[1]
for k in range(int(sys.argv[2])):
    with sync_playwright() as p:
        b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()); g=b.new_page(viewport={'width':800,'height':500}); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:200])); t=time.time()
        try: g.goto(u,wait_until='commit',timeout=30000); g.wait_for_selector('#front',timeout=60000); print('page opens in',round(time.time()-t,1),'s',E); g.evaluate("()=>{foundry.sv.hero='Rowan';foundry.sv.seen=['FoxValley'];foundry.goRealm('FoxValley')}"); g.wait_for_timeout(2500); n=g.evaluate('foundry.world.tick'); g.wait_for_function('n=>foundry.world.tick>n+90',arg=n,timeout=45000) if 'games.' not in u and '127' in u else None; print('it plays',E); b.close(); sys.exit(1 if E else 0)
        except Exception as e: print('try',k+1,E or str(e)[:120]); b.close(); time.sleep(4)
sys.exit(1)
P
python3 -m http.server 8999 --bind 127.0.0.1 --directory dist >/dev/null 2>&1 & S=$!; sleep 1; if python3 /tmp/smoke.py 'http://127.0.0.1:8999/#lesson=no' 2; then kill $S; else kill $S; echo NOT PUBLISHED; exit 1; fi
WR=$(ls -t "$HOME"/.npm/_npx/*/node_modules/.bin/wrangler | head -1); NODE_OPTIONS=--dns-result-order=ipv4first WRANGLER_LOG_PATH=/tmp/wrangler-logs WRANGLER_HIDE_BANNER=true "$WR" deploy 2>&1 | grep -E 'https://tel|Version|rror'
sleep 6; python3 /tmp/smoke.py https://teleion-world-foundry.ta-amps.workers.dev/ 3; python3 /tmp/smoke.py https://games.teleionlabs.com/fox/ 3
