# Pictures of building. python3 tools/shoot_build.py URL OUT [phone]   Serve dist first: python3 -m http.server in dist
import sys,json
from playwright.sync_api import sync_playwright
url,out=sys.argv[1:3]; phone='phone' in sys.argv; only=[a for a in sys.argv[3:] if a!='phone']
A="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()
SPOT="""([k,place,far])=>{const F=foundry,w=F.world,B=w.blocks,S=[...w.solid.values()].flat();for(let i=0;i<900;i++){const a=i*2.4,d=8+Math.sqrt(i)*far,x=Math.round(Math.cos(a)*d),z=Math.round(Math.sin(a)*d),t=i%4,p=B.plan(k,x,z,t,S,w.terrain.water);if(!p.why&&w.land.height(x,z)>w.terrain.water+.6&&(k!=='bridge'||p.list.length>120)&&!p.list.some(([c])=>B.at(c))){B.edit(p.list);return[x,z,t]}}return null}"""
CAM="""([x,z,t,r,h,side,look])=>{const F=foundry,w=F.world,a=t*Math.PI/2+side,p=w.player;let y=w.land.height(x,z);window.shot=(v)=>{const cx=x+.5+Math.sin(a)*r,cz=z+.5+Math.cos(a)*r;v.cam.position.set(cx,Math.max(w.land.height(cx,cz)+1,y+h),cz);v.cam.fov=46;v.cam.lookAt(x+.5,y+look,z+.5)};F.build.shotCam=window.shot;p.x=x+.5+Math.sin(a-.35)*(r*.45);p.z=z+.5+Math.cos(a-.35)*(r*.45);p.y=w.floor(p.x,p.z,w.land.height(p.x,p.z)+.3);p.rot=a-.35;p.speed=0}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=A); errs=[]
    g=b.new_page(viewport={'width':1280,'height':720}) if not phone else b.new_context(viewport={'width':412,'height':860},has_touch=True,is_mobile=True,device_scale_factor=2).new_page(); g.set_default_timeout(20000)
    g.on('pageerror',lambda e:errs.append(str(e)[:500])); g.on('console',lambda m:errs.append(m.text[:500]) if m.type in('error','warning') and 'GPU stall' not in m.text else None)
    g.goto(url); g.wait_for_timeout(2500)
    def go(r):
        g.evaluate("r=>{const F=foundry;F.sv.hero='Rowan';if(!F.sv.seen.includes(r))F.sv.seen.push(r);if(r!='FoxValley')F.sv.tasks.FoxValley=[];F.goRealm(r)}",r); g.wait_for_timeout(2600)
    def shot(n): g.screenshot(path=f"{out}/{n}.png"); print(n,'fps',g.evaluate('window.fps'),json.dumps(g.evaluate('foundry.build.view.stats')),flush=True)
    def want(n): return not only or n in only
    if not phone:
        for r,k,cam,far in [('FoxValley','cabin',[12,5,.55,2],2.2),('FoxValley','den',[10,3.6,.3,1.4],2.2),('FoxValley','tower',[17,6,.5,5],2.2),('StillRiver','bridge',[19,8,1.1,0],3),('HomeValley','garden',[12,6,.4,.5],2.2),('Frostspine','cabin',[12,4,-.5,2],2.2),('FireflyMarsh','den',[9,3,.3,1.4],2.2),('Wildlands','stalk',[34,14,.4,15],2.5)]:
            if not want(k) and not want(r+'_'+k): continue
            go(r); s=g.evaluate(SPOT,[k,r,far]); print(r,k,s)
            if not s: continue
            g.evaluate(CAM,s+cam); g.evaluate("()=>{foundry.film0=1;foundry.shoot(shot)}"); g.wait_for_timeout(1500); shot(f'{r}_{k}'); g.evaluate("()=>foundry.shoot(null)")
        if want('inside'):
            go('FoxValley'); s=g.evaluate(SPOT,['cabin','',2.2]); g.evaluate("([x,z,t])=>{const w=foundry.world,p=w.player,a=t*Math.PI/2;p.x=x+.5+Math.sin(a)*1.2;p.z=z+.5+Math.cos(a)*1.2;p.y=w.floor(p.x,p.z,w.land.height(x,z)+1.5);p.rot=a;foundry.view.yaw=a;p.speed=0}",s); g.wait_for_timeout(1500); shot('inside')
        if want('speed'):
            go('FoxValley'); print('speed',g.evaluate("""()=>{const F=foundry,B=F.world.blocks,V=F.build.view,med=L=>+L.sort((a,b)=>a-b)[L.length>>1].toFixed(2);const out={};
              const run=(name)=>{const T=[];for(let i=0;i<40;i++)for(let k=0;k<256;k++)if(B.chunks[k]){V.build(k);T.push(V.stats.last)}out[name]={median:med(T),min:Math.min(...T).toFixed(2),max:Math.max(...T).toFixed(1),blocks:B.count}};
              B.load('b1');B.edit(B.plan('cabin',-24,-24).list);run('cabin');B.load('b1');const L=[];for(let x=0;x<16;x++)for(let z=0;z<16;z++)for(let y=0;y<5;y++)L.push([(x+128)|(z+128)<<8|(y+20)<<16,3+(x*7+z*3+y)%4]);B.edit(L);run('packed1280');B.load('b1');const Q=[];for(let i=0;i<20000;i++)Q.push([(i*7919)%(256*256*30)+(10<<16),1+i%6]);out.all20000=!!B.edit(Q);run('scattered20000');
              B.load('b1');F.world.player.x=0;const f=[];F.build.toggle(true);for(let i=0;i<60;i++){const t=performance.now();F.build.frame(.016);f.push(performance.now()-t)}out.frameBlock=med(f);F.build.plan('cabin');const h=[];for(let i=0;i<60;i++){F.view.yaw+=.02;F.view.frame(.016,null);const t=performance.now();F.build.frame(.016);h.push(performance.now()-t)}out.framePlan=med(h);out.framePlanMax=Math.max(...h);return out}"""))
        if want('ui'):
            go('FoxValley'); g.keyboard.press('b'); g.wait_for_timeout(700); print('locked',g.evaluate('!!document.pointerLockElement'),'on',g.evaluate('foundry.build.on'))
            g.evaluate("()=>{foundry.view.tilt=.5}"); g.wait_for_timeout(700); shot('ui_start')
            for i in range(4): g.keyboard.press(str(i+1)); g.wait_for_timeout(120); g.keyboard.press('e'); g.wait_for_timeout(250)
            shot('ui_built'); print('count',g.evaluate('foundry.world.blocks.count')); g.keyboard.press('t'); g.wait_for_timeout(900); shot('ui_blocks'); g.keyboard.press('Escape'); g.wait_for_timeout(200); g.keyboard.press('p'); g.wait_for_timeout(1200); shot('ui_plans')
            g.click('#bpage .big button:nth-child(2)'); g.wait_for_timeout(600); g.evaluate("()=>{foundry.view.tilt=.2}"); g.wait_for_timeout(900); shot('ui_ghost'); g.keyboard.press('e'); g.wait_for_timeout(900); print('count',g.evaluate('foundry.world.blocks.count')); shot('ui_plan'); g.keyboard.press('z'); g.wait_for_timeout(300); print('undone',g.evaluate('foundry.world.blocks.count'))
            g.keyboard.press('b'); g.wait_for_timeout(1200); n=g.evaluate('foundry.world.blocks.count'); g.reload(); g.wait_for_timeout(3000); print('after reload',n,g.evaluate('foundry.world.blocks.count'))
    else:
        go('FoxValley'); g.tap('#bar button:has-text("Build")'); g.wait_for_timeout(1000); shot('phone_start'); g.touchscreen.tap(250,420); g.wait_for_timeout(400); g.touchscreen.tap(270,520); g.wait_for_timeout(500); print('count',g.evaluate('foundry.world.blocks.count')); shot('phone_built'); g.tap('#bbar button:has-text("Plans")'); g.wait_for_timeout(1200); shot('phone_plans')
    print('errors',errs[:6]); b.close()
