# One browser and three computer foxes in a real room (wrangler dev), with a reload in the middle. python3 tools/party_online.py OUT
import sys,time,subprocess,os,glob,socket,signal,urllib.request
from playwright.sync_api import sync_playwright
out=sys.argv[1]; os.makedirs(out,exist_ok=True); k=socket.socket(); k.bind(('127.0.0.1',0)); P=k.getsockname()[1]; k.close()
W=max(glob.glob(os.path.expanduser('~/.npm/_npx/*/node_modules/.bin/wrangler')),key=os.path.getmtime)
S=subprocess.Popen([W,'dev','--ip','127.0.0.1','--port',str(P),'--inspector-port','0','--persist-to','/tmp/party-online','--show-interactive-dev-session=false'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,env={**os.environ,'NODE_OPTIONS':'--dns-result-order=ipv4first','WRANGLER_LOG_PATH':'/tmp/wrangler-logs','CI':'1'},start_new_session=True)
try:
  for _ in range(90):
    try: urllib.request.urlopen(f'http://127.0.0.1:{P}/',timeout=2); break
    except Exception: time.sleep(1)
  PRESS="""()=>{const p=foundry.party;if(!p)return'gone';const d=p.debug,r=d.room;foundry.watch(d.world==='game');const vis=b=>b&&!b.disabled&&b.offsetParent!==null&&getComputedStyle(b).visibility!=='hidden';let L=[...document.querySelectorAll('.p-page .main')].filter(vis);if(!L.length)L=[...document.querySelectorAll('.p-dock.on button')].filter(vis);const b=L[0];if(b){const t=b.textContent.slice(0,20);b.click();return r.phase+' '+r.round+' > '+t}return r.phase+' '+r.round}"""
  with sync_playwright() as p:
    b=p.chromium.launch(args="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()); g=b.new_page(viewport={'width':1280,'height':720}); g.set_default_timeout(60000); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:400]))
    g.goto(f'http://127.0.0.1:{P}/fox/'); g.wait_for_selector('#front'); g.evaluate("()=>{foundry.sv.hero='Rowan';foundry.startParty('new')}"); g.wait_for_selector('.p-page.lob'); g.wait_for_timeout(1500); g.screenshot(path=out+'/online_lobby.png'); g.evaluate("foundry.party.net.do('bots',{n:3,level:2})"); g.wait_for_timeout(1500); code=g.evaluate('foundry.party.net.code'); print('room',code)
    def run(sec,stop):
        t=time.time(); last=''
        while time.time()-t<sec:
            s=g.evaluate(PRESS)
            if s!=last: print(round(time.time()-t),s,flush=True); last=s
            if stop(s): return
            g.wait_for_timeout(500)
    run(200,lambda s:s.startswith('play 1')); g.wait_for_timeout(9000); g.screenshot(path=out+'/online_play.png'); run(200,lambda s:s.startswith(('roll 2','way 2')))
    seat,name=g.evaluate("[foundry.party.net.me,foundry.party.net.room.players.find(p=>p.i===foundry.party.net.me).name]"); g.reload(); g.wait_for_selector('#pty',timeout=60000); g.wait_for_function("foundry.party?.net.state==='on'&&foundry.party.debug.pending===0",timeout=60000); g.wait_for_timeout(2500)
    print('after the reload: same seat',g.evaluate("[foundry.party.net.me,foundry.party.net.room.players.find(p=>p.i===foundry.party.net.me).name]")==[seat,name],'round',g.evaluate('foundry.party.net.room.round')); g.screenshot(path=out+'/online_back.png'); run(60,lambda s:s.startswith('ready 2')); print('errors',E); b.close()
finally: os.killpg(S.pid,signal.SIGTERM)
