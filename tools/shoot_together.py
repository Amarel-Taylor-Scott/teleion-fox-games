# Two browsers build in one room, against wrangler dev on the built game. python3 tools/shoot_together.py URL OUT
import sys
from playwright.sync_api import sync_playwright
url,out=sys.argv[1:3]
A="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()
with sync_playwright() as p:
    b=p.chromium.launch(args=A); errs=[]
    def page():
        g=b.new_context(viewport={'width':960,'height':600}).new_page(); g.set_default_timeout(30000); g.on('pageerror',lambda e:errs.append(str(e)[:400])); g.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' else None)
        g.goto(url); g.wait_for_timeout(3000); g.evaluate("()=>{const F=foundry;F.sv.hero='Rowan';F.sv.seen.push('FoxValley');F.goRealm('FoxValley').then(()=>window.there=1)}"); g.wait_for_function('()=>window.there===1'); g.wait_for_timeout(1000); return g
    n=lambda g:g.evaluate('foundry.world.blocks.count')
    a=page(); a.evaluate("()=>{const B=foundry.world.blocks;B.edit(B.plan('den',-4,-14).list)}"); print('host alone',n(a))
    a.evaluate("foundry.sheet('together')"); a.click('text=Explore with friends'); a.wait_for_function("()=>foundry.build.shared?.ready&&foundry.build.shared.out.size===0&&foundry.world.blocks.count>0"); a.wait_for_timeout(1500)
    code=a.evaluate('foundry.build.shared.n.code'); print('room',code,'host sees',n(a))
    c=page(); c.evaluate("foundry.sheet('together')"); c.fill('#code',code); c.click('text=Join >> nth=-1'); c.wait_for_function("()=>foundry.build.shared?.ready&&foundry.world.blocks===foundry.build.shared.B"); c.wait_for_timeout(1500); print('friend sees',n(c))
    c.evaluate("()=>{const B=foundry.world.blocks;B.edit(B.plan('cabin',6,-14).list)}"); c.wait_for_timeout(2500); print('after cabin',n(a),n(c))
    c.evaluate("()=>foundry.world.blocks.undo()"); c.wait_for_timeout(2500); print('after undo',n(a),n(c)); c.evaluate("()=>foundry.world.blocks.redo()"); c.wait_for_timeout(2500); print('after redo',n(a),n(c),'same',a.evaluate('foundry.world.blocks.save()')==c.evaluate('foundry.world.blocks.save()'))
    for g,i in((a,-1),(c,1)): g.evaluate("i=>{const w=foundry.world,p=w.player;p.x=1+i*1.3;p.z=-5;p.y=w.floor(p.x,p.z,5);p.rot=0;foundry.view.yaw=0;foundry.view.tilt=.25}",i)
    a.wait_for_timeout(2500); a.screenshot(path=out+'/together.png')
    a.evaluate("foundry.sheet('together')"); a.click('text=Go home'); a.wait_for_timeout(1500); print('host at home again',n(a),'shared',a.evaluate('!!foundry.build.shared')); print('errors',errs[:4]); b.close()
