import sys
from playwright.sync_api import sync_playwright
from PIL import Image
import io
url=sys.argv[1]; only=sys.argv[2:]; A="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()
HIDE="*{transition:none!important}#hud,#card,#line,#veil,#big,#crowd,#bars,#sheet{opacity:0!important}"
with sync_playwright() as p:
    b=p.chromium.launch(args=A); g=b.new_page(viewport={'width':960,'height':600}); g.set_default_timeout(20000); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)[:300]))
    def shot(n,place,js,wait=900):
        if only and n not in only: return
        g.goto('about:blank'); g.goto(url); g.wait_for_timeout(1800); g.add_style_tag(content=HIDE)
        if place: g.evaluate("r=>{const F=foundry;F.sv.hero='Rowan';F.sv.seen.push(r);F.sv.saved=[];F.goRealm(r)}",place); g.wait_for_timeout(2600)
        g.evaluate(js); g.wait_for_timeout(wait); im=Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((640,400)); im.save(f'src/art/mode-{n}.jpg',quality=80); print(n,errs[:1])
    CAM="(x,y,z,lx,ly,lz,f=44)=>{const F=foundry;F.cam((v)=>{const p=F.world.player;v.cam.position.set(p.x+x,p.y+y,p.z+z);v.cam.fov=f;v.cam.lookAt(p.x+lx,p.y+ly,p.z+lz)})}"
    shot('story','FoxValley',f"()=>{{const F=foundry,w=F.world,p=w.player;const e={{id:-9,type:'Lark',x:p.x+1.15,z:p.z-.1,y:w.land.height(p.x+1.15,p.z-.1),rot:Math.PI+.35,size:.86,on:true,speed:0,dist:0,air:0,lean:0,seed:.2}};F.view.addFox(e);p.rot=Math.PI-.25;({CAM})(1.4,1.25,4.3,.5,.95,0,40)}}",1500)
    shot('world','SunbeamCanopy',f"()=>{{const F=foundry,w=F.world;w.player.rot=.2;({CAM})(-7,6,15,3,5,-14,58)}}")
    shot('friends','FireflyMarsh',f"()=>{{const F=foundry,w=F.world,p=w.player;['Lark','Honey','Star'].forEach((t,i)=>{{const x=p.x-1.6+i*1.6,z=p.z-1.2+(i%2);F.view.addFox({{id:-9-i,type:t,x,z,y:w.land.height(x,z),rot:Math.PI+.3-i*.3,size:.8,on:true,speed:0,dist:0,air:i==1?.6:0,lean:0,seed:.2}})}});p.rot=Math.PI;({CAM})(.4,1.7,5.4,0,.9,0,44)}}")
    shot('party',None,"()=>{foundry.sv.hero='Rowan';foundry.startParty(null)}",5200)
    if not only or 'games' in only:
        g.goto('about:blank'); g.goto(url); g.wait_for_timeout(1800); g.add_style_tag(content=HIDE); g.evaluate("()=>{foundry.sv.hero='Rowan';foundry.goGame('SkyRings')}"); g.wait_for_timeout(2600); g.evaluate("()=>{foundry.play(true);foundry.watch(true)}"); g.wait_for_timeout(2600); Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((640,400)).save('src/art/mode-games.jpg',quality=80); print('games',errs[:1])
    for n in ('first','garden','blizzard'):
        if only and n not in only: continue
        g.goto(url+n+'/'); g.wait_for_timeout(5000); g.add_style_tag(content='#card,header,#hud,a[href="../"]{opacity:0!important}'); g.wait_for_timeout(200); Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((640,400)).save(f'src/art/mode-{n}.jpg',quality=80); print(n,errs[:2])
    for f,pl,at in (('OpeningFilm','FoxValley',2.5),('DamFilm','StillRiver',2),('FireFilm','Emberwood',2),('FireflyFilm','FireflyMarsh',2),('CaveFilm','CrystalCaverns',2),('RescueFilm','Frostspine',8),('LampFilm','SunbeamCanopy',4),('HomeFilm','HomeValley',8)):
        if only and 'films' not in only and f not in only: continue
        g.goto('about:blank'); g.goto(url); g.wait_for_selector('#front'); g.add_style_tag(content=HIDE+'#skip{opacity:0!important}'); g.evaluate("([f,p])=>{foundry.cinema(f,p)}",[f,pl]); g.wait_for_function("document.body.classList.contains('film')",timeout=40000); g.wait_for_timeout(int(at*1000)+600); Image.open(io.BytesIO(g.screenshot(timeout=60000))).convert('RGB').resize((640,400)).save(f'src/art/film-{f}.jpg',quality=80); print(f,errs[:1])
    if not only or 'winters' in only:
        g.goto(url+'two-winters/'); g.wait_for_timeout(5000); Image.open(io.BytesIO(g.screenshot(timeout=60000))).convert('RGB').resize((640,400)).save('src/art/mode-winters.jpg',quality=82); print('winters',errs[:1])
    b.close()
