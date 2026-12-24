"""Films Lantern Rows, picture by picture. rows.py PLAN.json OUT_DIR [film|look] [i/n]
PLAN: {size, shots:[{id, secs, skip (seconds of play before it), level: N  or  vs: 'Tumble', who, seed, top (free room above, in points)}]}
Time stands still between two pictures, so the film is smooth on any computer. A player made of rules makes the moves."""
import sys,json,subprocess,threading,http.server,functools,os,io
from playwright.sync_api import sync_playwright
R=os.environ.get('GAME_DIST') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../dist'); plan=json.load(open(sys.argv[1])); out=sys.argv[2]; what=sys.argv[3] if len(sys.argv)>3 else 'film'; k,n_=map(int,(sys.argv[4] if len(sys.argv)>4 else '0/1').split('/')); W,H=plan['size']; os.makedirs(out,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=R)); threading.Thread(target=srv.serve_forever,daemon=True).start()
SEED="(()=>{let s=%d;Math.random=()=>{s=s*1664525+1013904223>>>0;return s/4294967296}})()"
# moves are made when nobody is busy, after a short look at the board, as a person would
STEP="""()=>{for(const a of document.getAnimations()){a.pause();a.currentTime=(a.currentTime??0)+1000/30}const r=rows;if(r.busy||r.page||(r.duel&&(r.duel.skill&&r.duel.turn!==0||r.duel.over))){window.W_=0;return}window.W_=(window.W_??0)+1;if(W_===9){const m=r.choose(r.board,r.CARE.sharp,()=>.5);window.M_=m;r.P.pick=m[0]}if(W_>16){W_=0;r.P.pick=-1;if(r.duel?.ready()){r.usePower();if(document.querySelector('.power')?.textContent==='Touch a place'){const b=r.board;r.take(Math.floor(b.h/2)*b.w+Math.floor(b.w/2))}}else r.go(...M_)}}"""
with sync_playwright() as p:
    d=3 if H>W else 1.5; b=p.chromium.launch(args=['--mute-audio']); L=[]; E=[]
    for i,q in enumerate(plan['shots']):
        if i%n_!=k: continue
        c=b.new_context(viewport={'width':round(W/d),'height':round(H/d)},device_scale_factor=d if what=='film' else 1); g=c.new_page(); g.on('pageerror',lambda e:E.append(str(e)[:300])); g.clock.install(time=1767000000000+q.get('seed',1)*86400000); g.add_init_script(SEED%(q.get('seed',1)*7919)); g.add_init_script("localStorage.setItem('lantern-rows-1',JSON.stringify({who:'%s',told:{swap:1,four:1,frost:1,lamp:1,kit:1,five:1,duel:1},at:150}))"%q.get('who','Rowan'))
        g.goto(f'http://127.0.0.1:{srv.server_port}/rows/'); g.wait_for_function('window.rows'); g.add_style_tag(content=f"#game{{top:{q.get('top',0)}px!important}}#foot{{{'visibility:hidden' if q.get('nofoot') else ''}}}")
        g.evaluate("q=>{q.vs?rows.fight(q.vs,q.friend?null:'sly',q.seed??1):rows.start(q.level??1)}",q); g.clock.pause_at(1767000000000+q.get('seed',1)*86400000+3600000); g.evaluate("dispatchEvent(new Event('resize'))")
        def step(): g.evaluate(STEP); g.clock.run_for(1000/30 if False else 33)
        for _ in range(round(q.get('skip',0)*30)): step()
        N=round(q['secs']*30)
        if what=='film':
            f=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf',f'scale={W}:{H}:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','15','-threads','2',f"{out}/{q['id']}.part.mp4"],stdin=subprocess.PIPE)
            for _ in range(N): step(); f.stdin.write(g.screenshot(type='jpeg',quality=95,animations='allow'))
            f.stdin.close(); assert f.wait()==0; os.replace(f"{out}/{q['id']}.part.mp4",f"{out}/{q['id']}.mp4")
        else:
            for j in range(N):
                step()
                if j in(3,N//2,N-2): L.append(g.screenshot())
        print(q['id'],N,'pictures',g.evaluate("rows.duel?rows.duel.P.map(p=>p.score).join(' to '):rows.moves+' moves left '+rows.page"),E[:2],flush=True); c.close()
    if L:
        from PIL import Image
        P=[Image.open(io.BytesIO(x)).convert('RGB') for x in L]; w=230 if H>W else 420; h=round(w*H/W); im=Image.new('RGB',(w*6,h*((len(P)+5)//6)))
        for i,x in enumerate(P): im.paste(x.resize((w,h)),(i%6*w,i//6*h))
        im.save(f'{out}/look{k}.jpg',quality=88)
    b.close(); sys.exit(1 if E else 0)
