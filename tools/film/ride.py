"""Films The Long Way Round, picture by picture. ride.py PLAN.json OUT_DIR [film|look|scout] [i/n]
PLAN: {size, shots:[{id, world, ride, from (seconds into the ride), secs, cam, who, look, looks:[..]}]}. One file for each shot, so cut.py can join them.
scout WORLD RIDE needs no picture: it says when the rider meets which land, a jump, a village."""
import sys,json,subprocess,threading,http.server,functools,os,io,base64
R=os.environ.get('GAME_DIST') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../dist')
if sys.argv[1]=='scout':
    sys.exit(subprocess.call(['node','--input-type=module','-e',"""import {Land,Ride,rider,LANDS} from '%s/ride/rules.mjs';const [w,v]=process.argv.slice(1);const R=new Ride(new Land(w),v),go=rider(R,0,3),o=[];let l=-1;for(let i=0;i<60*150;i++){R.step(go());const k=R.L.land(R.p.x,R.p.z);if(k!==l){l=k;o.push((i/60).toFixed(0)+' '+LANDS[k].title)}for(const e of R.events.splice(0))if(e.k==='ramp'||e.k==='brought')o.push((i/60).toFixed(1)+' '+e.k)}console.log(w,v,o.join(', '))"""%os.path.abspath(R),*sys.argv[2:4]]))
from playwright.sync_api import sync_playwright
plan=json.load(open(sys.argv[1])); out=sys.argv[2]; what=sys.argv[3] if len(sys.argv)>3 else 'film'; k,n_=map(int,(sys.argv[4] if len(sys.argv)>4 else '0/1').split('/')); W,H=plan['size']; os.makedirs(out,exist_ok=True); PIPE=[None]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_POST(self): PIPE[0].write(self.rfile.read(int(self.headers['content-length']))); self.send_response(204); self.end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=R)); threading.Thread(target=srv.serve_forever,daemon=True).start()
JS=r"""async()=>{const G=ride,S=G.scene,{rider}=await import('./rules.mjs');G.hand=true;window.requestAnimationFrame=()=>0;const mix=(a,b,t)=>a+(b-a)*t,smooth=u=>u*u*(3-2*u);
// a: angle around the vehicle (0 behind, 1.57 beside, 3.14 in front), r: how far, h: how high, look: how far ahead one looks
const CAM={behind:{a:.3,a2:-.25,r:7,r2:6,h:2.2,h2:1.7,look:4},low:{a:.45,a2:.2,r:4.6,r2:4,h:.6,h2:.7,look:2},side:{a:1.75,a2:1.2,r:6.4,r2:5.8,h:1.1,h2:1.5,look:0},front:{a:2.7,a2:3.4,r:7,r2:5.4,h:1.1,h2:1.4,look:0},high:{a:.5,a2:-.4,r:20,r2:26,h:12,h2:19,look:8},rise:{a:.1,a2:.5,r:6,r2:30,h:2,h2:20,look:5},pass:{a:2.4,a2:.7,r:6.5,r2:6,h:1,h2:1.7,look:0}};
window.SHOT=async q=>{if(S.real_)S.styles.render=S.real_;G.save.world=q.world;G.save.ride=q.ride??'bike';G.save.who=q.who??'Rowan';G.build(false);S.look(q.look??'fluffy');const r=G.run,go=rider(r,0,3);for(let i=0;i<q.from*60;i++)r.step(go());r.events.length=0;S.load(99);S.frame(0,true);for(let i=0;i<40;i++){S.load(4);S.sky(.3)}S.styles.sync();
 const c=CAM[q.cam]??CAM.behind,N=Math.round(q.secs*30);let k=0,rot=r.p.rot,cy=r.p.y,L=S.real_??=S.styles.render.bind(S.styles),now='';
 const cam={clean:true,cam(s){const p=r.p,u=smooth(Math.min(1,k/N));rot+=Math.atan2(Math.sin(p.rot-rot),Math.cos(p.rot-rot))*.09;cy+=(p.y-cy)*.2;const a=rot+mix(c.a,c.a2,u),z=(innerHeight>innerWidth?1.2:1)*(r.V.heavy?1.3:1),R=mix(c.r,c.r2,u)*z,x=p.x+Math.sin(a)*R,w=p.z+Math.cos(a)*R,l=s.L;let y=cy+mix(c.h,c.h2,u)*z;for(const e of [1,.75,.5])y=Math.max(y,l.height(mix(p.x,x,e),mix(p.z,w,e))+.45);y=Math.max(y,.6);s.cam.up.set(0,1,0);s.cam.position.set(x,y,w);s.cam.fov=innerHeight>innerWidth?60:48;s.cam.updateProjectionMatrix();s.cam.lookAt(p.x-Math.sin(rot)*c.look,cy+1,p.z-Math.cos(rot)*c.look)}};
 window.NEXT=(see=true)=>{const l=q.looks?.[Math.min(q.looks.length-1,Math.floor(k/N*q.looks.length))];if(l&&l!==now){now=l;S.look(l);S.styles.sync();S.fresh=true}S.styles.render=see?L:()=>{};r.step(go());r.step(go());r.events.length=0;k++;S.frame(1/30,false,cam);return see&&new Promise(ok=>document.getElementById('view').toBlob(ok,'image/jpeg',.95))};return N};
window.ROLL=async n=>{for(let i=0;i<n;i++)await fetch('/pic',{method:'POST',body:await NEXT()})}}"""
with sync_playwright() as p:
    s=1 if what=='film' else 3; b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()); g=b.new_page(viewport={'width':W//s,'height':H//s}); g.set_default_timeout(150000); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:300])); g.goto(f'http://127.0.0.1:{srv.server_port}/ride/',wait_until='commit'); g.wait_for_function('window.ride'); g.evaluate(JS); g.add_style_tag(content='body>*:not(#view){display:none!important}'); L=[]
    for i,q in enumerate(plan['shots']):
        if i%n_!=k: continue
        n=g.evaluate('q=>SHOT(q)',q)
        if what=='film':
            f=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','16','-threads','2',f"{out}/{q['id']}.part.mp4"],stdin=subprocess.PIPE); PIPE[0]=f.stdin
            for j in range(0,n,30): g.evaluate('n=>ROLL(n)',min(30,n-j))
            f.stdin.close(); assert f.wait()==0; os.replace(f"{out}/{q['id']}.part.mp4",f"{out}/{q['id']}.mp4")
        else: L.append([q['id']]+g.evaluate("async n=>{const o=[];for(let i=0;i<n;i++){const want=i===3||i===n>>1||i===n-2,b=await NEXT(want);if(want){const u=new Uint8Array(await b.arrayBuffer());let s='';for(const c of u)s+=String.fromCharCode(c);o.push(btoa(s))}}return o}",n))
        print(q['id'],n,'pictures',E[:2],flush=True)
    if L:
        from PIL import Image,ImageDraw
        w=300 if W>H else 170; h=round(w*H/W); im=Image.new('RGB',(3*w,h*len(L)))
        for i,(name,*P) in enumerate(L):
            for j,x in enumerate(P): im.paste(Image.open(io.BytesIO(base64.b64decode(x))).convert('RGB').resize((w,h)),(j*w,i*h))
            ImageDraw.Draw(im).text((4,i*h+3),name,fill='white')
        im.save(f'{out}/look{k}.jpg',quality=88)
    b.close(); sys.exit(1 if E else 0)
