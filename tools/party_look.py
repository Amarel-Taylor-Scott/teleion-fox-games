# Pictures of every board and page. python3 tools/party_look.py OUT wide|tall [names]
import sys,time,subprocess,os
from playwright.sync_api import sync_playwright
out,shape=sys.argv[1:3]; want=sys.argv[3:]; os.makedirs(out,exist_ok=True); size={'wide':(1280,720),'tall':(390,844)}[shape]; PORT=(lambda s:(s.bind(('127.0.0.1',0)),s.getsockname()[1],s.close())[1])(__import__('socket').socket())
S=subprocess.Popen(['python3','-m','http.server',str(PORT),'--bind','127.0.0.1','--directory','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.8)
A="--use-gl=angle --use-angle=vulkan --enable-gpu --ignore-gpu-blocklist --mute-audio".split()
FORCE="""([ph,x])=>{const n=foundry.party.net,s=structuredClone(n.s);n.freeze=true;x=x??{};Object.assign(s,{phase:ph,until:0},x.s??{});const i=0;s.step={i,used:null,left:x.left??0,...x.step};Object.assign(s.seats[0],x.me??{});for(const [k,v] of Object.entries(x.at??{}))s.seats[k].at=v;n.s=s;n.take({ok:true,state:s,events:x.events??[]})}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=A); errs=[]; g=b.new_page(viewport={'width':size[0],'height':size[1]},has_touch=shape=='tall',is_mobile=shape=='tall'); g.set_default_timeout(60000)
    g.on('pageerror',lambda e:errs.append(str(e)[:400])); g.on('console',lambda m:errs.append(m.text[:400]) if m.type=='error' else None)
    snap=lambda n:(g.screenshot(path=f'{out}/{shape}_{n}.png',timeout=90000),print(n,flush=True))
    idle=lambda ms=400:(g.wait_for_function('foundry.party.debug.pending===0',timeout=60000),g.wait_for_timeout(ms))
    w=lambda n:not want or n in want
    g.goto(f'http://127.0.0.1:{PORT}/'); g.wait_for_selector('#front'); g.evaluate("()=>{foundry.sv.hero='Rowan';foundry.startParty(null)}"); g.wait_for_selector('.p-page.lob',timeout=60000); idle(1500)
    if w('lobby'): snap('lobby')
    if w('rules'): g.evaluate('foundry.party.debug.rules()'); g.wait_for_timeout(600); snap('rules'); g.evaluate("document.querySelector('.p-page').scrollTop=620"); g.wait_for_timeout(300); snap('rules2'); g.evaluate("[...document.querySelectorAll('.p-page button')].find(b=>b.textContent=='Close').click()"); idle()
    for k in ['HolidayLake','FerryValley','LanternMarsh','WindyCanopy']:
        if not w(k): continue
        g.evaluate(f"foundry.party.net.do('set',{{board:'{k}',rounds:10}})"); idle(500); g.evaluate("foundry.party.net.do('start')"); g.wait_for_selector('.p-page.int',timeout=60000); idle(1200); snap(k+'_intro')
        g.evaluate("document.querySelector('.p-page').style.display='none'"); g.wait_for_timeout(500); snap(k+'_all'); g.evaluate("document.querySelector('.p-page').style.display=''")
        g.evaluate(FORCE,['roll',{'s':{'round':1},'me':{'at':8,'coins':14,'pack':['careful','map','leaf']},'at':{'1':12,'2':20,'3':9}}]); idle(2500); snap(k+'_roll')
        if k=='HolidayLake':
            g.evaluate(FORCE,['way',{'left':5,'me':{'at':2}}]); idle(2500); snap('way'); g.evaluate(FORCE,['shop',{'left':2,'step':{'shop':['twin','map','leaf']},'me':{'at':12,'coins':9}}]); idle(2200); snap('shop')
            g.evaluate(FORCE,['duel',{'step':{'duel':[0,2],'signs':{}}}]); idle(1500); snap('duel'); g.evaluate(FORCE,['twist',{'s':{'picker':0}}]); idle(1000); snap('twist')
            g.evaluate(FORCE,['roll',{'events':[{'kind':'dice','i':0,'dice':[5,3],'plus':0}]}]); g.wait_for_timeout(1000); snap('dice'); idle()
        if k=='WindyCanopy': g.evaluate(FORCE,['roll',{'me':{'at':60}}]); idle(2500); snap('high')
        g.evaluate("()=>{const n=foundry.party.net;n.freeze=false;n.begin(3)}"); idle(900)
    if w('game'):
        g.evaluate("foundry.party.net.do('start')"); g.wait_for_selector('.p-page.int'); idle()
        g.evaluate(FORCE,['ready',{'s':{'round':1,'marks':[],'game':{'id':'MouseRush','seed':5,'mode':'pairs','teams':[[0,2],[1,3]],'in':[0,1,2,3],'scores':{}}}}]); g.wait_for_selector('.p-page.rdy',timeout=60000); idle(3000); snap('ready')
        g.click('text=Practice'); g.wait_for_timeout(2500); snap('practice'); g.click('text=Stop'); idle(1500); g.evaluate("()=>{foundry.party.net.freeze=false}"); g.click('text=I am ready'); g.wait_for_timeout(2600); snap('count'); g.wait_for_timeout(4000); snap('play'); g.evaluate("foundry.watch(true)"); g.wait_for_selector('.p-page.res',timeout=120000); g.wait_for_timeout(1500); snap('results'); g.evaluate("foundry.watch(false)")
    if w('end'):
        g.evaluate("()=>{const n=foundry.party.net;n.begin(3);n.do('start')}"); idle(600); g.evaluate(FORCE,['over',{'s':{'round':10},'me':{'stars':3,'coins':21},'events':[{'kind':'over','bonus':[{'id':'runner','most':64,'winners':[1]},{'id':'brave','most':4,'winners':[0]}],'standings':[0,1,2,3]}]}]); g.wait_for_timeout(1300); snap('bonus'); g.wait_for_selector('.p-page.end',timeout=60000); g.wait_for_timeout(1200); snap('end')
    if w('lesson'):
        g.evaluate("()=>{const n=foundry.party.net;n.freeze=false;n.begin(3)}"); idle(700); g.click('text=Learn to play'); g.wait_for_selector('.p-plop:not([hidden])',timeout=60000); idle(1500); snap('lesson')
    if 'art' in want:
        from PIL import Image
        for k in ['HolidayLake','FerryValley','LanternMarsh','WindyCanopy']:
            g.evaluate(f"foundry.party.net.do('set',{{board:'{k}',rounds:5}})"); idle(700); g.evaluate("document.querySelector('#pty').style.visibility='hidden'"); g.wait_for_timeout(500); g.screenshot(path='/tmp/art.png',timeout=90000); g.evaluate("document.querySelector('#pty').style.visibility=''"); i=Image.open('/tmp/art.png').convert('RGB'); i.crop((200,40,1080,700)).resize((640,480)).save(f'src/art/board-{k}.jpg',quality=80); print('art',k)
    print('errors',errs[:6]); b.close()
finally: S.kill()
