"""Two players meet in one online party on a real address, start, and roll. live.py URL"""
import sys,time
from playwright.sync_api import sync_playwright
U=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()); E=[]
    def pg(): g=b.new_context(viewport={'width':800,'height':480}).new_page(); g.set_default_timeout(45000); g.on('pageerror',lambda e:E.append(str(e)[:250])); g.goto(U); g.wait_for_selector('#front'); return g
    a=pg(); a.evaluate("()=>{foundry.sv.hero='Rowan';foundry.startParty('new')}"); a.wait_for_function("()=>foundry.party?.net.code"); code=a.evaluate("foundry.party.net.code"); print('room',code,flush=True)
    c=pg(); c.evaluate("k=>{foundry.sv.hero='Rowan';foundry.startParty(k)}",code); c.wait_for_function("()=>foundry.party?.net.room?.players.length===2"); a.wait_for_function("()=>foundry.party.net.room.players.length===2"); print('both see',[x['name'] for x in a.evaluate("foundry.party.net.room.players")],flush=True)
    a.screenshot(path='qa/p/live_party.png',timeout=60000); print('buttons',a.evaluate("()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim()).slice(0,14)"),flush=True)
    a.evaluate("()=>foundry.party.net.do('start',{rounds:5})"); t=time.time()
    while time.time()-t<25 and a.evaluate("foundry.party.net.room.phase")=='lobby': a.wait_for_timeout(500)
    a.wait_for_timeout(2500); print('phases',a.evaluate("foundry.party.net.room.phase"),c.evaluate("foundry.party.net.room.phase"),'errors',E); b.close()
