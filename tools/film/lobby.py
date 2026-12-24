"""Films one evening of The Loud Lobby as a short with a question: first the question, then the noise, then four answers. lobby.py SEED KIND(place|time|lamp) OUT.mp4 [MUSIC.wav] [look]
The voices are the voices of the game, worked out in the same page. Time stands still between two pictures."""
import sys,subprocess,threading,http.server,functools,os,base64,struct
from playwright.sync_api import sync_playwright
seed,kind,out=int(sys.argv[1]),sys.argv[2],sys.argv[3]; music=sys.argv[4] if len(sys.argv)>4 and sys.argv[4].endswith('.wav') else None; look='look' in sys.argv; R=os.environ.get('GAME_DIST') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../dist')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=R)); threading.Thread(target=srv.serve_forever,daemon=True).start()
ASK={'place':('Where do they meet?',0),'time':('When do they start?',1),'lamp':('Who carries the lamp?',2)}[kind]
# more noise than in the game: two or three others talk over every line that counts. None of it is about the question, so the truth stays the same
CHAT="""([seed,key])=>{const N=['Is that your smoke alarm?','No, yours.','Who is eating?','A quiet carrot.','Can you hear me?','I can hear me.','There is no cake.','I ate it.','Why a trumpet?','Found the trumpet.','My mother says hi.','Hi, mother.','I am not lagging.','I am thinking.','Wrong button.','Wrong button again.','The dog has my headset.','Woof.','Do we win something?','You are muted.','No, you are.','That was a parrot.','It was not.','Sorry, the door.'];let k=seed*7;lobby.before=L=>{const o=[];const re={place:/eet|Everybody to|Scrap|bridge|mill|well|tower|barn|harbor/,time:/tart|six|seven|eight|nine|ten|eleven/,lamp:/lamp/}[key];for(const l of L.log){const c=l.tag==='counts';if(l.tag==='noise')continue;const who=L.cast.filter(x=>x!==l.who&&x!==L.captain);const n=c?(re.test(l.text)?2:3):1;const add=()=>{const w=who[(k*3+(k>>2))%who.length];o.push({who:w,text:N[k++%N.length],tag:'noise',over:true})};if(c)add();o.push({...l,over:false});for(let i=1;i<n;i++)add()}L.log=o}}"""
BAND="""([h,s,a,t])=>{let c=document.getElementById('film');if(!c){c=document.createElement('div');c.id='film';document.body.append(c)}if(!h){c.style.display='none';return}c.style.cssText='position:fixed;z-index:9;left:0;right:0;display:grid;justify-items:center;text-align:center;gap:'+(a||t?9:2)+'px;padding:'+(a||t?'0 18px':'9px 10px 10px')+';'+(a||t?'inset:0;align-content:center;background:#1c1210e6':'top:20px;margin:0 16px;border-radius:24px;background:#1c1210f2');c.innerHTML='<div style="font:1000 '+(a||t?44:Math.min(29,29*19/h.length))+'px/1.05 Nunito;'+(a||t?'text-wrap:balance':'white-space:nowrap')+'">'+h+'</div>'+(s?'<div style="font:900 '+(a||t?23:20)+'px/1.25 Nunito;color:#ffd27a;text-wrap:balance">'+s+'</div>':'')+(a?'<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;width:318px;margin-top:6px">'+a.map((x,i)=>'<div style="background:#fff4dd;color:#1d2a26;border-radius:22px;padding:17px 6px;font:1000 25px Nunito"><span style="color:#d9482a">'+'ABCD'[i]+'</span> '+x+'</div>').join('')+'</div><div style="width:318px;height:16px;border-radius:8px;background:#0008;overflow:hidden"><i style="display:block;height:100%;background:#ffc53d;border-radius:8px;transform-origin:0 0;animation:left 4.6s linear both"></i></div>':'')+(t?'<div style="display:flex;align-items:flex-end;margin-top:10px">'+['Rowan','Lark','Skitter','Tumble','Burdock','Kit'].map((n,i)=>'<img src="../rows/faces/'+n+'.webp" style="height:'+(n==='Kit'?50:70)+'px;transform-origin:50% 100%;animation:hopp .42s '+(-i*.17)+'s ease-out infinite alternate">').join('')+'</div>':'')}"""
STEP="()=>{for(const a of document.getAnimations()){a.pause();a.currentTime=(a.currentTime??0)+1000/30}}"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--mute-audio']); g=b.new_context(viewport={'width':360,'height':640},device_scale_factor=1 if look else 3).new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:300])); T0=1767000000000; g.clock.install(time=T0); g.add_init_script("localStorage.setItem('loud-lobby-1',JSON.stringify({won:{},sound:false,pace:1,days:{},told:true}))"); g.goto(f'http://127.0.0.1:{srv.server_port}/lobby/'); g.wait_for_function('window.lobby'); g.add_style_tag(content="#stop,#page,#top{display:none!important}@keyframes left{to{transform:scaleX(0)}}@keyframes hopp{to{transform:translateY(-16%) scale(.97,1.05)}}#game{grid-template-rows:1fr!important;padding:112px 8px 70px!important}#seats{gap:0 6px!important;transition:none}.seat img{height:86px!important}.seat.small img{height:74px!important}.hat{bottom:97px!important;width:78px!important;margin-left:-39px!important}.seat.small .hat{bottom:85px!important;width:72px!important;margin-left:-36px!important}.say{margin-bottom:-6px!important;font-size:16.5px!important;line-height:1.15!important;padding:7px 11px!important;width:max-content;max-width:168px!important;z-index:6!important}.cap .say{background:#ffd27a!important;font-size:18px!important;margin-bottom:22px!important}.cap .say:after{border-top-color:#ffd27a!important}.seat>b{font-size:14.5px!important}.seat{order:3}.seat:nth-child(1){order:2}.seat:nth-child(2),.seat:nth-child(3){order:1}.seat:nth-child(4){order:2}.push #seats{transform:scale(1.045)}"); g.clock.pause_at(T0+3600000)
    f=None if look else subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=1080:1920:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','16','-threads','2',out+'.v.mp4'],stdin=subprocess.PIPE); n=0; shots=[]
    def pic(k=1):
        global n
        if look: # small steps are not needed for a test picture
            for _ in range(k):
                n+=1
                if n%15==0: g.clock.run_for(495)
                if n%(90 if n<1080 else 45)==0: shots.append(g.screenshot(animations='allow'))
            return
        for _ in range(k):
            g.evaluate(STEP); g.clock.run_for(33)
            for k_ in range(6): # a very busy computer sometimes refuses a picture
                if not f: break
                try: f.stdin.write(g.screenshot(type='jpeg',quality=94,animations='allow')); break
                except Exception:
                    if k_==5: raise
            n+=1
    g.evaluate(CHAT,[seed,kind]); g.evaluate("()=>{window.V_=[];lobby.heard=(w,t)=>V_.push([performance.now(),w,t]);lobby.start(1,%d)}"%seed); first=g.evaluate('performance.now()')
    g.evaluate(BAND,[ASK[0],'Only the hat counts',None,False]); T=None
    for _ in range(60*30):
        if g.evaluate('lobby.page')=='ask': break
        pic()
    q=ASK[1]; A=g.evaluate(f'()=>lobby.options(lobby.L.Q[{q}])'); right=g.evaluate(f'()=>lobby.L.Q[{q}].a'); up=lambda x:x[0].upper()+x[1:]
    if os.environ.get('RIGHT') and os.environ['RIGHT']!=right: sys.exit(f"the text says {os.environ['RIGHT']}, the game says {right}: no film")
    g.evaluate("()=>{document.getElementById('game').hidden=false}"); g.evaluate(BAND,[ASK[0],'Write A, B, C or D',[up(x) for x in A],False]); pic(138); g.evaluate(BAND,[{'place':'Somebody is at the wrong place now','time':'Somebody is much too early now','lamp':'Somebody is still looking for the lamp'}[kind],'Was it you?',None,True]); pic(66); g.evaluate(BAND,['The Loud Lobby','games.teleionlabs.com/lobby',None,True]); pic(45)
    V=g.evaluate('V_'); secs=n/30; print(f'{secs:.1f} s, right: {right}, answers {A}, {len(V)} lines',E[:2],flush=True)
    if f:
        f.stdin.close(); assert f.wait()==0
        # clock of the page runs 33 ms a picture, the film 33.33
        w=g.evaluate("""async([V,first,secs])=>{const c=new OfflineAudioContext(1,Math.ceil(secs*48000),48000);for(const [t,w,x] of V)lobby.sing(c,c.destination,w,x,(t-first)/33*(1/30));const d=(await c.startRendering()).getChannelData(0),b=new Uint8Array(new Int16Array(d.map(v=>Math.max(-1,Math.min(1,v*3))*32000)).buffer);let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)}""",[V,first,secs]); d=base64.b64decode(w); open(out+'.wav','wb').write(b'RIFF'+struct.pack('<I',36+len(d))+b'WAVEfmt '+struct.pack('<IHHIIHH',16,1,1,48000,96000,2,16)+b'data'+struct.pack('<I',len(d))+d)
        a=['-i',out+'.v.mp4','-i',out+'.wav']; mix='[1:a]volume=1[v]'
        if music: a+=['-i',music]; mix+=f';[2:a]volume=.32,atrim=0:{secs},afade=t=out:st={secs-1.5}:d=1.5[m];[v][m]amix=inputs=2:duration=first:normalize=0[x]'
        else: mix+=';[v]anull[x]'
        subprocess.run(['ffmpeg','-v','error','-y',*a,'-filter_complex',mix+';[x]loudnorm=I=-15.5:TP=-1.5:LRA=9[o]','-map','0:v','-map','[o]','-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-t',str(secs),out],check=True); os.remove(out+'.v.mp4'); os.remove(out+'.wav')
    else:
        from PIL import Image; import io
        P=[Image.open(io.BytesIO(x)).convert('RGB') for x in shots]; W=Image.new('RGB',(180*len(P),320)); [W.paste(x.resize((180,320)),(i*180,0)) for i,x in enumerate(P)]; W.save(out,quality=88)
    b.close(); sys.exit(1 if E else 0)
