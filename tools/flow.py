import sys,time
from playwright.sync_api import sync_playwright
url,out=sys.argv[1:3]; goal=int(sys.argv[3]) if len(sys.argv)>3 else 2; limit=float(sys.argv[4]) if len(sys.argv)>4 else 75
A="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio --autoplay-policy=no-user-gesture-required".split()
with sync_playwright() as p:
    b=p.chromium.launch(args=A); errs=[]; seen=[]; g=b.new_page(viewport={'width':1280,'height':720}); g.set_default_timeout(9000)
    g.on('pageerror',lambda e:errs.append(str(e)[:400])); g.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' else None); g.on('response',lambda r:errs.append(f'{r.status} {r.url}') if r.status>399 else None)
    g.goto(url); g.wait_for_timeout(2500); g.click('text=Play as Rowan'); g.wait_for_timeout(5200); g.screenshot(path=out+'/flow_film.png'); print('voice playing:',g.evaluate("document.body.classList.contains('film')"),g.inner_text('#line')[:80]); t0=time.time(); shots=0
    while time.time()-t0<limit and not errs:
        s=g.evaluate("""()=>{const F=foundry,c=document.querySelector('#card'),q=!document.querySelector('#sheet').hidden;
          if(document.body.classList.contains('film')){dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}));return'film'}
          if(q){const r=[...document.querySelectorAll('#map g.r[tabindex]')].map(x=>x.dataset.r).filter(r=>!F.sv.saved.includes(r));if(r.length){F.goRealm(r[0]);return'travel '+r[0]}return'map'}
          if(c.classList.contains('on')){const B=[...c.querySelectorAll('button')],h=c.querySelector('h1').textContent;(B.find(x=>/^(Begin|Start|Go on|Open the map|Try again)$/.test(x.textContent))||B[0]).click();return'card '+h}
          const w=F.world;for(let i=0;i<240&&F.world===w&&!w.events.some(e=>['enter','won','lost','through','film'].includes(e.kind));i++)w.step(F.guide(w));return'play '+w.place}""")
        if not seen or seen[-1]!=s: seen.append(s)
        if s.startswith('card') or s=='film': g.wait_for_timeout(1300)
        elif s.startswith('travel'): g.wait_for_timeout(2300)
        else: g.wait_for_timeout(120)
        n=g.evaluate('foundry.sv.saved.length')
        if n>=goal: break
    print('saved',g.evaluate('foundry.sv.saved'),'stars',g.evaluate('foundry.sv.won'),'wear',g.evaluate('foundry.sv.wear')); print(' > '.join(seen)[-1500:]); g.wait_for_timeout(1500); g.screenshot(path=out+'/flow_end.png')
    g.reload(); g.wait_for_timeout(2500); print('after reload:',g.inner_text('#card .go').replace('\n',' | ')); print('errors',errs[:4]); b.close()
