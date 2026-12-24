"""Do the paws really sound like the ground, in the real games? steps_look.py URL   counts what is played, in a browser with sound switched on"""
import sys
from playwright.sync_api import sync_playwright
U=sys.argv[1]; bad=0
def ok(t,c,x=''):
    global bad; bad+=not c; print('ok  ' if c else 'BAD ',t,x,flush=True)
SPY="async u=>{const m=await import(u);window.HEARD={};const f=m.Feet.prototype.play;m.Feet.prototype.play=function(g,o){HEARD[g]=(HEARD[g]??0)+1;return f.call(this,g,o)}}"
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio --autoplay-policy=no-user-gesture-required".split()); E=[]
    def page(h): g=b.new_page(viewport={'width':640,'height':360}); g.on('pageerror',lambda e:E.append(str(e)[:200])); g.set_default_timeout(120000); g.goto(U+h,wait_until='commit'); return g
    g=page('trails/'); g.wait_for_function('window.trails'); g.evaluate(SPY,'../sound/ground.mjs')
    g.evaluate("""async()=>{const {Sound}=await import('./sound.mjs'),{WORLDS}=await import('./worlds.mjs'),s=new Sound({sound:true,music:0,effects:1});s.wake();await s.c.resume();window.S_=s;for(const W of WORLDS){s.land(W);for(let i=0;i<30;i++)s.step(.05,{p:{v:12,s:5,ground:true},T:{length:100},zone:()=>null},true)}}"""); h=g.evaluate('HEARD'); ok('the runner: many kinds of ground',len(h)>=8,h)
    v=g.evaluate("""async()=>{const {step,GROUNDS}=await import('../sound/ground.mjs'),{Feet}=await import('../sound/ground.mjs'),o={};for(const k of ['snow','wood','leaves']){const c=new OfflineAudioContext(1,22050,44100),f=new Feet(c,c.destination);for(let q=0;q<60&&!f.real(k);q++)await new Promise(r=>setTimeout(r,100));if(!f.play(k,{loud:.42}))throw Error(k+' is not the real one');const d=(await c.startRendering()).getChannelData(0);let m=0;for(const x of d)m=Math.max(m,Math.abs(x));o[k]=+m.toFixed(3)}return o}"""); ok('it can be heard',min(v.values())>.01 and max(v.values())<.6,v); g.close()
    g=page('#lesson=no'); g.wait_for_function('window.foundry?.world'); g.evaluate(SPY,'./sound/ground.mjs')
    g.evaluate("()=>{foundry.enter('story');foundry.goRealm('FoxValley')}"); g.mouse.click(300,170)
    for i in range(40):
        if g.evaluate("!document.getElementById('hud').hidden&&document.getElementById('skip').hidden&&!document.querySelector('#card.on')"): break
        g.evaluate("()=>{const s=document.getElementById('skip');if(!s.hidden)s.click();else document.querySelector('#card.on button')?.click()}"); g.wait_for_timeout(400)
    g.keyboard.down('KeyW')
    for i in range(60): # until it has walked, however busy the computer is
        g.wait_for_timeout(1000)
        if sum(g.evaluate('HEARD').values())>5: break
    h=g.evaluate('HEARD'); print('    where',g.evaluate("[foundry.world.place,foundry.world.player.x.toFixed(1),foundry.world.player.z.toFixed(1),foundry.world.player.speed.toFixed(1),localStorage.getItem('fox-quiet-1')]")); ok('the big game: the fox has a sound under its paws',sum(h.values())>3,h); ok('no errors',not E,E); b.close()
sys.exit(1 if bad else 0)
