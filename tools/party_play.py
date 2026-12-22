# Plays whole parties, or the lesson, by pressing the buttons a person would press. python3 tools/party_play.py party|lesson BOARD wide|tall SECONDS OUT
import sys,time,subprocess,os
from playwright.sync_api import sync_playwright
what,board,shape,limit,out=sys.argv[1:6]; os.makedirs(out,exist_ok=True); size={'wide':(1280,720),'tall':(390,844)}[shape]; PORT=(lambda s:(s.bind(('127.0.0.1',0)),s.getsockname()[1],s.close())[1])(__import__('socket').socket())
S=subprocess.Popen(['python3','-m','http.server',str(PORT),'--bind','127.0.0.1','--directory','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.8)
A="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()
PRESS="""(lesson)=>{const p=foundry.party;if(!p)return'gone';const d=p.debug,r=d.room;foundry.watch(d.world==='game');const vis=b=>b&&!b.disabled&&b.offsetParent!==null&&getComputedStyle(b).visibility!=='hidden';
 const pick=s=>[...document.querySelectorAll(s)].filter(vis);let L=pick('.p-plop .main');if(!L.length)L=pick('.p-page .main');if(!L.length){L=pick('.p-dock.on button').filter(b=>!/Back|Leave|Stay/.test(b.textContent));if(!lesson&&L.length>1&&Math.random()<.6)L=[L[Math.random()*L.length|0]]}
 const b=L[0];if(b){const t=b.textContent.slice(0,34);b.click();return r.phase+' > '+t}return r.phase+(d.pending?' ..':' idle')}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=A); errs=[]; g=b.new_page(viewport={'width':size[0],'height':size[1]}); g.set_default_timeout(60000)
    g.on('pageerror',lambda e:errs.append(str(e)[:500])); g.on('console',lambda m:errs.append(m.text[:500]) if m.type=='error' and '404' not in m.text else None)
    g.goto(f'http://127.0.0.1:{PORT}/'); g.wait_for_selector('#front'); g.evaluate("()=>{foundry.sv.hero='Rowan';foundry.startParty(null)}"); g.wait_for_selector('.p-page.lob'); g.wait_for_timeout(1500); g.evaluate(f"foundry.party.net.do('set',{{board:'{board}',rounds:5}})"); g.wait_for_timeout(2500)
    if what=='lesson': g.click('text=Learn to play'); g.wait_for_timeout(1500)
    t0=time.time(); log=[]; same=time.time(); n=0; shots=set()
    while time.time()-t0<float(limit) and not errs:
        s=g.evaluate(PRESS,what=='lesson')
        if not log or log[-1][1]!=s: log.append((round(time.time()-t0),s)); same=time.time(); print(*log[-1],flush=True)
        elif time.time()-same>100: print('STUCK',g.evaluate('JSON.stringify(foundry.party.debug.room).slice(0,1500)')); g.screenshot(path=out+'/stuck.png'); break
        if '>' in s and what=='lesson' and n<14: g.screenshot(path=f'{out}/{shape}_l{n:02}.png'); n+=1
        if (s.startswith('over') and 'idle' not in s and '..' not in s) or s=='gone' or (what=='lesson' and s.startswith('lobby >') and time.time()-t0>40 and 'Plop' not in s): break
        g.wait_for_timeout(700)
    g.screenshot(path=f'{out}/{shape}_{what}_last.png'); print('seconds',round(time.time()-t0),'errors',errs[:4]); print(g.evaluate("foundry.party?.debug.room.players.map(p=>[p.name,p.stars,p.coins].join(' '))")); b.close()
finally: S.kill()
