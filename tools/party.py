import sys,time
from playwright.sync_api import sync_playwright
url,out=sys.argv[1:3]; limit=float(sys.argv[3]); A="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()
with sync_playwright() as p:
    b=p.chromium.launch(args=A); errs=[]; log=[]; g=b.new_page(viewport={'width':1280,'height':720}); g.set_default_timeout(30000); g.on('pageerror',lambda e:errs.append(str(e)[:400])); g.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' else None)
    g.goto(url); g.wait_for_timeout(2600); g.screenshot(path=out+'/home.png'); g.evaluate("()=>{location.hash='#open=party'}"); g.screenshot(path=out+'/party0.png'); g.click('text=At home'); t0=time.time(); shots={}
    while time.time()-t0<limit and not [e for e in errs if '404' not in e]:
        s=g.evaluate("""()=>{const F=foundry,c=document.querySelector('#card'),n=F.party?.net,r=n?.room;if(!r)return'none';F.watch(true);const b=[...c.querySelectorAll('button')].find(x=>/Quick|Roll/.test(x.textContent));if(c.classList.contains('on')&&b&&b.offsetParent){b.click();return'click '+b.textContent}return r.phase+(r.phase=='play'?' '+r.game.id:'')+' r'+r.round}""")
        if not log or log[-1]!=s: log.append(s)
        k=s.split()[0]
        if shots.get(k,0)<2 and k in('click','roll','play','results','over'): g.wait_for_timeout(1800 if k!='play' else 6000); g.screenshot(path=f'{out}/party_{k}{shots.get(k,0)}.png'); shots[k]=shots.get(k,0)+1
        if k=='over': break
        g.wait_for_timeout(200)
    print(' > '.join(log)[-900:]); print('players',g.evaluate("foundry.party?.net.room.players.map(p=>[p.name,p.look,p.stars,p.coins].join(' '))")); print('errors',errs[:3]); b.close()
