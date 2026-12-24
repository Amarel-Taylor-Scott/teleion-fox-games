"""Films a plan from the game, picture by picture, straight from the canvas.
shoot.py PLAN.json OUT_DIR look [ids]   three small pictures of every shot on one sheet (OUT_DIR/look.jpg)
shoot.py PLAN.json OUT_DIR film [ids]   the shots as films. A finished shot is kept, so a stopped run goes on where it was
A shot: id, secs, and place | game | hash; look (art style), with (add-ons), date, sky, start, life, auto, cam, rain, setup, each. See rig.js."""
import sys,json,os,time,subprocess,base64,io,functools,threading,http.server,hashlib
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__)); plan=json.load(open(sys.argv[1])); out,what=sys.argv[2],sys.argv[3]; ids=set(sys.argv[4].split(',')) if len(sys.argv)>4 else None
os.makedirs(out,exist_ok=True); FPS=plan.get('fps',30); W,H=plan.get('size',[1920,1080]); DIST=plan.get('dist') or os.environ.get('GAME_DIST') or HERE+'/../../dist'; shots=[s for s in plan['shots'] if not ids or s['id'] in ids]
OUT=[None]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_POST(self):
        OUT[0].write(self.rfile.read(int(self.headers['content-length']))); self.send_response(204); self.end_headers() # one picture, straight on to the film
    def do_GET(self):
        if self.path!='/api/grove': return super().do_GET()
        x=json.load(open('/tmp/films/grove.json')); x['now']=int(time.time()*1000); x=json.dumps(x).encode(); self.send_response(200); self.send_header('content-type','application/json'); self.end_headers(); self.wfile.write(x) # the real grove, as it was read before filming
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=DIST)); threading.Thread(target=srv.serve_forever,daemon=True).start(); url=f'http://127.0.0.1:{srv.server_port}/'
SHIFT="(()=>{const D=Date,off=D.parse('%sT12:00:00Z')-D.now();window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+off)}static now(){return D.now()+off}}})()"
sheet=[]; bad=0
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split())
    for s in shots:
        sig=hashlib.sha1(json.dumps([{k:v for k,v in s.items() if k not in('vo','say','says','small','title','end','hold')},W,H,FPS],sort_keys=True).encode()).hexdigest()[:8]; f=f"{out}/{s['id']}.mp4"; mark=f+'.sig'
        if what=='film' and os.path.exists(f) and os.path.exists(mark) and open(mark).read()==sig: print(s['id'],'kept',flush=True); continue
        k=.4 if what in('look','move') else 1; c=b.new_context(viewport={'width':W,'height':H},device_scale_factor=k,bypass_csp=True); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:200])); g.set_default_timeout(90000)
        if s.get('date'): g.add_init_script(SHIFT%s['date'])
        h=[]
        if s.get('with'): h.append('with='+s['with'])
        if s.get('seed'): h.append('seed='+s['seed'])
        if s.get('game'): h.append('game='+s['game'])
        try:
            t0=time.time(); g.goto(url+(s['hash']+'&lesson=no' if s.get('hash') else '#'+'&'.join(h+['lesson=no'])))
            def until(js,secs=60):
                t=time.time()
                while time.time()-t<secs:
                    try:
                        if g.evaluate(js): return
                    except Exception as e:
                        if 'context' not in str(e): raise
                    time.sleep(.12)
                raise TimeoutError(js[:90])
            until("()=>!!(window.foundry?.world&&document.querySelector('#front,#enough,#card'))"); time.sleep(.4)
            if s.get('look'): g.evaluate("l=>{foundry.sv.look=l;foundry.view.styles.set(l)}",s['look'])
            if s.get('place'):
                g.evaluate("([r,h,m,a,t])=>{if(m)foundry.enter(m);foundry.sv.hero=h;foundry.sv.seen=[r];foundry.sv.withLove=!a;if(!t)foundry.sv.saved=[];else foundry.sv.saved=foundry.onto.below('Realm').filter(x=>!foundry.onto.types[x].abstract).slice(0,t);foundry.goRealm(r)}",[s['place'],s.get('hero','Rowan'),s.get('mode','roam'),s.get('alone',False),s.get('tails',0)]); until(f"()=>foundry.world.place==='{s['place']}'&&foundry.world.tick>4")
            elif s.get('pre'): g.evaluate("x=>{(new (Object.getPrototypeOf(async()=>{}).constructor)(x))()}",s['pre'])
            if s.get('ready'): until(s['ready'])
            if s.get('grove'): until("()=>foundry.world.place==='CommonGrove'&&foundry.world.tick>4")
            time.sleep(1.1+s.get('wait',0)); g.add_script_tag(path=HERE+'/rig.js'); info=g.evaluate("s=>RIG.begin(s)",{**s,'fps':FPS}); n=round(s['secs']*FPS)
            if what=='move': r=g.evaluate("n=>{foundry.view.styles.render=()=>{};for(let k=0;k<n;k++)RIG.go(k,n);const s=RIG.s;return[+s.way.toFixed(1),+s.idle.toFixed(1),+(s.swim??0).toFixed(1)]}",n); print(s['id'],'walked',r[0],'m, stood still',r[1],'s, swam',r[2],'s of',s['secs'],'view',info['view'],flush=True); c.close(); continue
            if what=='still':
                for i,k in enumerate(s.get('marks',[n//2])):
                    x=g.evaluate("async([a,b,n,q])=>{const Y=foundry.view.styles;Y._r??=Y.render.bind(Y);for(let k=a;k<=b;k++){Y.render=k>b-3?Y._r:()=>{};RIG.go(k,n)}const u=new Uint8Array(await(await RIG.grab(q)).arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}",[s.get('marks',[n//2])[i-1]+1 if i else 0,k,n,.93]); open(f"{out}/{s['id']}{'-'+str(i) if i else ''}.jpg",'wb').write(base64.b64decode(x))
                print(s['id'],info,E[:2],flush=True); c.close(); continue
            if what=='look':
                P=[]
                marks=[0,n//2,n-1]
                g.evaluate("async([n])=>{window.PIC=[];const Y=foundry.view.styles,own=Y.render.bind(Y);for(let k=0;k<n;k++){const see=k<2||(n>>1)-k<2&&k<=(n>>1)||k>n-3;Y.render=see?own:()=>{};RIG.go(k,n);if(k===0||k===(n>>1)||k===n-1){const b=await RIG.grab(.85),u=new Uint8Array(await b.arrayBuffer());let s='';for(const c of u)s+=String.fromCharCode(c);PIC.push(btoa(s))}}}",[n])
                P=[Image.open(io.BytesIO(base64.b64decode(x))).convert('RGB') for x in g.evaluate("()=>PIC")]; sheet.append((s['id'],P,info)); print(s['id'],info,round(time.time()-t0,1),'s',E[:2],flush=True)
            else:
                ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate',str(FPS),'-c:v','mjpeg','-i','-','-vf','scale=out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','16','-threads','2',f+'.part.mp4'],stdin=subprocess.PIPE)
                OUT[0]=ff.stdin
                for i in range(0,n,60): g.evaluate("([a,b,n])=>RIG.roll(a,b,n)",[i,min(60,n-i),n])
                ff.stdin.close(); assert ff.wait()==0; os.replace(f+'.part.mp4',f); open(mark,'w').write(sig); m=g.evaluate('()=>[RIG.s.way??0,RIG.s.idle??0,RIG.s.swim??0].map(x=>+x.toFixed(1))'); print(s['id'],n,'pictures',round(time.time()-t0),'s | walked',m[0],'m, stood',m[1],'s, swam',m[2],'s',E[:2],flush=True)
        except Exception as e: bad+=1; print(s['id'],'FAILED',str(e)[:300],E[:2],flush=True)
        c.close()
    b.close()
if sheet:
    w=int(W*.4*(.62 if W>H else .5)); h=int(w*H/W); cols=2 if W>H else 4; im=Image.new('RGB',(cols*(3*w+10),-(-len(sheet)//cols)*(h+18)),'#111'); d=ImageDraw.Draw(im)
    for i,(a,P,info) in enumerate(sheet):
        x=(i%cols)*(3*w+10); y=i//cols*(h+18); d.text((x+4,y+3),f"{a}  view {info['view']}",fill='#fff')
        for j,q in enumerate(P): im.paste(q.resize((w,h)),(x+j*w,y+18))
    im.save(f"{out}/{plan.get('sheet','look')}.jpg",quality=86); print('sheet',im.size)
sys.exit(1 if bad else 0)
