"""Films one evening of The Loud Lobby as a short with a question: first the question, then the noise, then four answers. lobby.py SEED KIND(place|time|lamp) OUT.mp4 [MUSIC.wav] [look]
The voices are the voices of the game, worked out in the same page. Time stands still between two pictures."""
import sys,subprocess,threading,http.server,functools,os,base64,struct
from playwright.sync_api import sync_playwright
seed,kind,out=int(sys.argv[1]),sys.argv[2],sys.argv[3]; music=sys.argv[4] if len(sys.argv)>4 and sys.argv[4].endswith('.wav') else None; look='look' in sys.argv; R=os.environ.get('GAME_DIST') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../dist')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=R)); threading.Thread(target=srv.serve_forever,daemon=True).start()
ASK={'place':('Where do they meet?',0),'time':('When do they start?',1),'lamp':('Who carries the lamp?',2)}[kind]
CARD="""([h,s,a,foot])=>{let c=document.getElementById('film');if(!c){c=document.createElement('div');c.id='film';c.style.cssText='position:fixed;inset:0;z-index:9;display:grid;align-content:center;justify-items:center;gap:16px;text-align:center;padding:26px;transition:none';document.body.append(c)}if(!h){c.style.display='none';return}c.style.display='grid';c.style.background=foot===''?'#14100eb8':'radial-gradient(90% 60% at 50% 8%,#6a4a35,#2b2224 60%,#15110f)';c.innerHTML='<div style="font:1000 45px/1.05 Nunito;text-wrap:balance">'+h+'</div><div style="font:800 21px/1.3 Nunito;color:#ffd27a;text-wrap:balance">'+s+'</div>'+(a?'<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;width:310px;margin-top:8px">'+a.map((x,i)=>'<div style="background:#0c2723;border:2px solid #ffffff44;border-radius:22px;padding:16px 8px;font:900 23px Nunito"><span style="color:#ff9a5a">'+'ABCD'[i]+'</span> '+x+'</div>').join('')+'</div>':'')+(a?'<div style="width:310px;height:14px;border-radius:7px;background:#0007;overflow:hidden;margin-top:6px"><i style="display:block;height:100%;background:#ff9a5a;border-radius:7px;transform-origin:0 0;animation:left 4.5s linear both"></i></div>':'')+(foot?'<div style="font:800 17px Nunito;opacity:.9;margin-top:6px">'+foot+'</div>':'')+(foot?'<div style="display:flex;align-items:flex-end;margin-top:14px">'+['Rowan','Lark','Skitter','Tumble','Burdock','Kit'].map((n,i)=>'<img src="../rows/faces/'+n+'.webp" style="height:'+(n==='Kit'?44:62)+'px;transform-origin:50% 100%;animation:hopp .42s '+(-i*.17)+'s ease-out infinite alternate">').join('')+'</div>':'')}"""
STEP="()=>{for(const a of document.getAnimations()){a.pause();a.currentTime=(a.currentTime??0)+1000/30}}"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--mute-audio']); g=b.new_context(viewport={'width':360,'height':640},device_scale_factor=1 if look else 3).new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:300])); T0=1767000000000; g.clock.install(time=T0); g.add_init_script("localStorage.setItem('loud-lobby-1',JSON.stringify({won:{},sound:false,pace:1,days:{},told:true}))"); g.goto(f'http://127.0.0.1:{srv.server_port}/lobby/'); g.wait_for_function('window.lobby'); g.add_style_tag(content='#stop,#page{display:none!important}#game{padding-top:46px!important;padding-bottom:70px!important}@keyframes left{to{transform:scaleX(0)}}@keyframes hopp{to{transform:translateY(-16%) scale(.97,1.05)}}'); g.clock.pause_at(T0+3600000)
    f=None if look else subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=1080:1920:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','16','-threads','2',out+'.v.mp4'],stdin=subprocess.PIPE); n=0; shots=[]
    def pic(k=1):
        global n
        if look: # small steps are not needed for a test picture
            for _ in range(k):
                n+=1
                if n%15==0: g.clock.run_for(495)
                if n%45==0: shots.append(g.screenshot(animations='allow'))
            return
        for _ in range(k):
            g.evaluate(STEP); g.clock.run_for(33)
            if f: f.stdin.write(g.screenshot(type='jpeg',quality=94,animations='allow'))
            n+=1
    g.evaluate("()=>{lobby.start(1,%d);lobby.stopIt=1}"%seed); g.evaluate("()=>{window.V_=[];lobby.heard=(w,t)=>V_.push([performance.now(),w,t])}"); first=g.evaluate('performance.now()')
    g.evaluate(CARD,[ASK[0],'Listen well. Only the one with the hat counts.',None,'']); g.evaluate('lobby.speed=.0001'); pic(75); g.evaluate('lobby.speed=1'); g.evaluate(CARD,[None,None,None,None])
    for _ in range(60*30):
        if g.evaluate('lobby.page')=='ask': break
        pic()
    q=ASK[1]; A=g.evaluate(f'()=>lobby.options(lobby.L.Q[{q}])'); right=g.evaluate(f'()=>lobby.L.Q[{q}].a'); up=lambda x:x[0].upper()+x[1:]
    if os.environ.get('RIGHT') and os.environ['RIGHT']!=right: sys.exit(f"the text says {os.environ['RIGHT']}, the game says {right}: no film")
    g.evaluate(CARD,[ASK[0],'A, B, C or D?',[up(x) for x in A],'Write it down before you look below']); pic(135); g.evaluate(CARD,['The Loud Lobby','Six animals. All at once. Every evening a new one.',None,'games.teleionlabs.com/lobby']); pic(75)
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
