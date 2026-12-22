"""Films Fox Trails, picture by picture. trails.py PLAN.json OUT.mp4 [film|look]   PLAN: {title, shots:[{level,from,secs,cam,who}], size, end}
The game page is asked for one picture after the other, so the film is smooth on any computer. Sound: --sound FILE.wav is laid under it."""
import sys,json,subprocess,threading,http.server,functools,os,io,base64
from playwright.sync_api import sync_playwright
plan=json.load(open(sys.argv[1])); out=sys.argv[2]; what=sys.argv[3] if len(sys.argv)>3 else 'film'; W,H=plan.get('size',[1080,1920]); FPS=30; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../dist')
PIPE=[None]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_POST(self): PIPE[0].write(self.rfile.read(int(self.headers['content-length']))); self.send_response(204); self.end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=R)); threading.Thread(target=srv.serve_forever,daemon=True).start()
JS=r"""async()=>{const T=trails,S=T.scene,{PATTERNS,CARE,player,Run,layout}=await import('./rules.mjs');
const smooth=u=>u*u*(3-2*u),mix=(a,b,t)=>a+(b-a)*t;
const CAM={behind:{a:.25,a2:-.2,r:6,r2:5,h:2.3},low:{a:.5,a2:.15,r:4.6,r2:3.7,h:.55},side:{a:1.5,a2:1.15,r:5.4,r2:5.4,h:1.2},front:{a:2.75,a2:3.3,r:6.2,r2:5,h:1.2},high:{a:.1,a2:.5,r:11,r2:9,h:7.5},chase:{a:-.6,a2:.6,r:5,r2:4.4,h:1.5}};
window.requestAnimationFrame=()=>0; // from here on the clock is ours
window.SHOT=async(q)=>{const n=q.level;T.save.who=q.who??'Rowan';await T.prepare(n,q.who??'Rowan');const r=T.run,next=player(r,CARE.sharp,2);r.p.v=r.L.speed;r.p.s=Math.max(0,q.from-18);let g=0;while(r.p.s<q.from&&g++<400)r.step(next());r.events.length=0;S.trailX=[];const c={...CAM[q.cam]??CAM.behind},tall=innerHeight>innerWidth;let cx=r.p.x,cy=r.p.y,k=0;const N=Math.round(q.secs*30);
 for(let i=0;i<9;i++)S.frame(1/30,i===0,()=>{});
 S.draw??=S.r.render.bind(S.r);window.NEXT=(see=true)=>{S.r.render=see?S.draw:()=>{};r.step(next());r.step(next());const p=r.p,u=smooth(k/Math.max(1,N-1));k++;T.news();cx+=(p.x-cx)*.16;cy+=(p.y-cy)*.14;
  S.frame(1/30,false,s=>{const a=mix(c.a,c.a2,u),z=tall?1.22:1,R=mix(c.r,c.r2,u)*z,pos=s.at(p.s-Math.cos(a)*R,Math.max(-8,Math.min(8,cx+Math.sin(a)*R)),c.h*z+cy*.7),lim=s.at(p.s-Math.cos(a)*R,Math.max(-8,Math.min(8,cx+Math.sin(a)*R)),s.side(p.s-Math.cos(a)*R,Math.max(-8,Math.min(8,cx+Math.sin(a)*R)))+.4);pos.y=Math.max(pos.y,lim.y);s.cam.position.copy(pos);s.cam.fov=tall?58:46;s.cam.updateProjectionMatrix();s.cam.lookAt(s.at(p.s+Math.cos(a)*(Math.cos(a)>0?2.4:.4)+(Math.abs(Math.cos(a))<.5?.5:0),cx,.75+cy*.85))});return see&&new Promise(ok=>S.r.domElement.toBlob(ok,'image/jpeg',.95))};
 return N};
window.ROLL=async(n)=>{for(let i=0;i<n;i++){const b=await NEXT();await fetch('/pic',{method:'POST',body:b})}}}"""
with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()); g=b.new_page(viewport={'width':W,'height':H} if what=='film' else {'width':W//3,'height':H//3}); g.set_default_timeout(120000); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:300]))
    g.goto(f'http://127.0.0.1:{srv.server_port}/trails/#film',wait_until='commit'); g.wait_for_function('window.trails'); g.evaluate(JS); g.add_style_tag(content='body>*:not(#view){display:none!important}')
    if what=='film':
        f=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate',str(FPS),'-c:v','mjpeg','-i','-','-vf','scale=out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','17','-threads','3',out],stdin=subprocess.PIPE); PIPE[0]=f.stdin
        for i,s in enumerate(plan['shots']):
            n=g.evaluate('q=>SHOT(q)',s)
            for k in range(0,n,30): g.evaluate('n=>ROLL(n)',min(30,n-k))
            print(i+1,'of',len(plan['shots']),n,'pictures',E[:2],flush=True)
        f.stdin.close(); assert f.wait()==0
    else:
        from PIL import Image
        L=[]
        for s in plan['shots']:
            n=g.evaluate('q=>SHOT(q)',s); L.append([Image.open(io.BytesIO(base64.b64decode(x))).convert('RGB') for x in g.evaluate("async n=>{const o=[];for(let i=0;i<n;i++){const want=i===3||i===n>>1||i===n-2,b=await NEXT(want);if(want){const u=new Uint8Array(await b.arrayBuffer());let s='';for(const c of u)s+=String.fromCharCode(c);o.push(btoa(s))}}return o}",n)])
        w,h=L[0][0].size; z=200/w; im=Image.new('RGB',(600+12,int(h*z)*len(L)) if W>H else (612*((len(L)+1)//2),int(h*z)*2))
        for i,P in enumerate(L):
            for j,q in enumerate(P): im.paste(q.resize((200,int(h*z))),((j*200,i*int(h*z)) if W>H else (i//2*612+j*200,i%2*int(h*z))))
        im.save(out,quality=88); print(len(L),'shots',E[:3])
    b.close()
