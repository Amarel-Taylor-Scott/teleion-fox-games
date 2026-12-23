"""Fox Trails in a real browser. trails_look.py URL OUT_DIR [audit|pages]
audit: runs through one trail of every land. Is the fox drawn where the rules say it is? Is it ever hidden, under the ground or out of the picture? Are obstacles where the rules have them?
pages: every page at two sizes: nothing cut off, every button does something, a run starts, ends and leads on."""
import sys,json
from playwright.sync_api import sync_playwright
U,O,W=sys.argv[1],sys.argv[2],sys.argv[3]; bad=0
def ok(t,c,x=''):
    global bad; bad+=not c; print('ok  ' if c else 'BAD ',t,'' if c else x,flush=True)
AUDIT=r"""async n=>{const T=trails,S=T.scene,{player,CARE}=await import('./rules.mjs');S.draw??=S.r.render.bind(S.r);S.r.render=()=>{};await T.prepare(n,'Rowan');const r=T.run,go=player(r,CARE.steady,3),F={},add=(k,v)=>{const q=F[k]??={n:0,worst:0,s:0};q.n++;if(v>q.worst){q.worst=+v.toFixed(2);q.s=Math.round(r.p.s)}};let k=0,gone=0;const v=S.hero.root.position.clone(),q=S.hero.root.position;
 for(;!r.done&&k<60*230;k++){r.step(go());T.news();if(k%6)continue;S.frame(.1,false);const p=r.p;S.at(p.s,p.x,p.y,v);const d=Math.hypot(q.x-v.x,q.y-v.y,q.z-v.z);if(d>.3)add('drawn elsewhere',d);if(p.y>=0&&q.y<S.at(p.s,p.x,S.inGap(p.s)?-.05:S.side(p.s,p.x)-.2,v).y)add('under the ground',v.y-q.y);
  gone=S.hero.root.visible?0:gone+1;if(gone>3)add('hidden for long',gone/10);S.cam.updateMatrixWorld();S.at(p.s,p.x,p.y+.5,v).project(S.cam);if(Math.abs(v.x)>.96||Math.abs(v.y)>.98||v.z>1)add('out of the picture',Math.max(Math.abs(v.x),Math.abs(v.y)));
  const c=S.cam.position,L=S.at(S.cs-5,0,0,v);if(!isFinite(c.x+c.y+c.z))add('camera lost',1)}
 const M=new (S.sun.matrix.constructor)(),e=S.hero.root.position.clone();for(const s of S.sets)s.L.forEach((t,i)=>{if(/roller|crosser|fire|berry|lantern|plume/.test(s.k))return;s.im.getMatrixAt(i,M);e.setFromMatrixPosition(M);const mid=t.to!==undefined&&s.k==='plank'?(t.s+t.to)/2:t.s;S.at(mid,t.x,0,v);if(Math.hypot(e.x-v.x,e.z-v.z)>.6)add('obstacle elsewhere: '+s.k,Math.hypot(e.x-v.x,e.z-v.z))});
 S.r.render=S.draw;return{won:r.won,secs:Math.round(r.tick/60),F}}"""
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split())
    def pg(w,h,t=False,hash=''): c=b.new_context(viewport={'width':w,'height':h},has_touch=t,is_mobile=t,bypass_csp=True); g=c.new_page(); g.E=[]; g.on('pageerror',lambda e:g.E.append(str(e)[:300])); g.set_default_timeout(110000); g.goto(U+hash,wait_until='commit'); g.wait_for_function('window.trails'); return g
    if W=='audit':
        L=[int(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else [i*25+8+i for i in range(16)]; g=pg(960,540)
        for n in L: r=g.evaluate(AUDIT,n); ok(f"level {n}, {r['secs']} s: the picture agrees with the rules",r['won'] and not r['F'],json.dumps(r))
        ok('no errors',not g.E,g.E)
    else:
        for name,w,h,t in (('wide',1280,720,False),('phone',390,844,True)):
            if len(sys.argv)>4 and sys.argv[4]!=name: continue
            g=pg(w,h,t); inside="()=>[...document.querySelectorAll('#page button,#page a,#page h1,#page h2')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<-1||r.right>innerWidth+1)}).map(e=>e.textContent)"
            g.wait_for_selector('.title'); g.wait_for_timeout(900); g.screenshot(path=f'{O}/tr_{name}_title.png'); ok(name+': title fits',not g.evaluate(inside))
            g.click('text=Choose a trail'); ok(name+': sixteen lands',g.locator('.lands button').count()==16); g.screenshot(path=f'{O}/tr_{name}_lands.png'); ok(name+': lands fit',not g.evaluate(inside))
            g.locator('.lands button').nth(3).click(); ok(name+': 25 trails, the first is open',g.locator('.trails button').count()==25 and g.locator('.trails button').first.is_enabled() and not g.locator('.trails button').nth(5).is_enabled()); g.screenshot(path=f'{O}/tr_{name}_trails.png')
            g.click('text=Back'); g.click('text=Back'); g.click('text=Settings'); g.screenshot(path=f'{O}/tr_{name}_settings.png'); ok(name+': settings fit',not g.evaluate(inside)); g.click('text=Back'); g.click('text=Runner'); g.click('text=Skitter'); ok(name+': runner remembered',g.evaluate('trails.save.who')=='Skitter')
            g.click('#page .main'); g.wait_for_function("trails.page===''&&trails.run.p.s>12"); g.wait_for_timeout(500); g.screenshot(path=f'{O}/tr_{name}_run.png'); ok(name+': the letter is shown',len(g.inner_text('#letter'))>40)
            if t:
                g.evaluate("()=>{trails.run.p.y=0;trails.run.events.length=0;window.J=0;const o=trails.run.say.bind(trails.run);trails.run.say=(k,d)=>{if(k==='jump')window.J++;o(k,d)}}"); g.touchscreen.tap(w/2,h*.6); g.wait_for_timeout(500); ok(name+': a tap jumps',g.evaluate('window.J')>0)
            else:
                x=g.evaluate('trails.run.p.x'); g.keyboard.down('ArrowRight'); g.wait_for_timeout(600); g.keyboard.up('ArrowRight'); ok(name+': the right key steers right',g.evaluate('trails.run.p.x')>x+.4); g.keyboard.press('KeyP'); ok(name+': pause',g.evaluate('trails.page')=='card'); g.keyboard.press('KeyP'); ok(name+': on again',g.evaluate('trails.page')=='')
            g.evaluate("()=>{trails.watch(true);trails.finishNow()}"); g.wait_for_selector('.stars svg'); g.wait_for_timeout(700); g.screenshot(path=f'{O}/tr_{name}_end.png'); ok(name+': the end card fits',not g.evaluate(inside)); a=g.evaluate('trails.level.n'); g.click('text=Next trail'); g.wait_for_function(f"trails.level.n==={a}+1&&trails.page===''"); ok(name+': next trail starts',True); ok(name+': no errors',not g.E,g.E); g.close()
    b.close()
sys.exit(1 if bad else 0)
