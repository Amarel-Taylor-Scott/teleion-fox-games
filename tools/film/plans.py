"""Shot lists of the spoken films, the art style short and the daily previews. plans.py OUT_FOLDER VOICE/index.json [first day] [days]
With - in place of the voice file only the daily previews are of use."""
import json,sys,os,subprocess,datetime,collections
D,VO=sys.argv[1],(collections.defaultdict(lambda:collections.defaultdict(lambda:{'secs':3,'file':'','text':''})) if sys.argv[2]=='-' else json.load(open(sys.argv[2]))); R=os.path.dirname(os.path.abspath(__file__)); V='FoxValley';H='HomeValley'; L_=R+'/../../site.local.json'; NEWS='News: '+json.load(open(L_))['news'].split('//')[1].strip('/') if os.path.exists(L_) else 'Free, in your browser. No account.'
def orb(on='fox',r=5.5,h=1.5,turn=.3,a=1,**k): return dict(kind='orbit',on=on,r=r,h=h,turn=turn,a=a,**k)
def auto(r=6,h=1.9,a=.5,turn=.3,**k): return orb(r=r,h=h,a=a,turn=turn,behind=True,**k)
def path(f,t,at,at2=None,**k): return dict(kind='path',**{'from':f,'to':t,'at':at,'at2':at2 or at},**k)
NIGHT=dict(top='#0a1230',edge='#26304f',sun='#8aa4e8',power=1.3,fill=.9,stars=1); DARK=dict(top='#04060f',edge='#0c1220',sun='#5a6a9a',power=.7,fill=.55,stars=.3); GOLD=dict(top='#5b7fc4',edge='#ffc07a',sun='#ffd090',power=3,fill=1.05,stars=0); DUSK=dict(top='#4a4f96',edge='#ff9a78',sun='#ffab78',power=2.4,fill=1,stars=.15)
POWER="if(t>.35&&!w._p){w._p=1;w.power={...w.info('%s').Boost,t:30,type:'%s'}}"
KING="const f=foundry,N=w.net;f.view.dim=.44;w.sky.far=620;f.view.scene.fog.near=170;const RR=f.view.raysOf.L;RR[0].material.uniforms.r.value=.34;RR[1].material.uniforms.r.value=1.7;"
KLIT=KING+"for(const n of ['TowerHollow','TowerWarren'])N.solve(n);N.flow();"
KEACH="foundry.view.scene.fog.near=170;const L=['TowerLodge','TowerCanopy','TowerMarket','TowerRidge','TowerMeadow','TowerCliffs','TowerPeaks'];const i=Math.floor((t-1)/1.05);w._i??=-1;if(t>=1&&i<L.length&&i>w._i){w._i=i;w.net.solve(L[i]);w.net.flow()}"
LOOKS="const L=['fluffy','ink','water','clay','neon','pixel','paper','stitch','classic'];const i=Math.min(8,Math.floor(u*9));if(w._l!==i){w._l=i;foundry.view.styles.set(L[i])}"
def game(id,g,secs,cam,warm=150,**k): return dict(id=id,game=g,secs=secs,cam=cam,auto=True,warm=warm,calm=False,**k)
def shot(id,place,secs,cam,**k): return dict(id=id,place=place,secs=secs,cam=cam,**{'noRings':True,'alone':True,**k})
run=lambda a,b='Cottage',d=30:dict(start=[b,d,a],life=[['run',b,3],['look',9]])
def vo(film,*L): return [[l,o] for l,o in L]
T=[shot('01',V,4.2,orb(r=4.2,h=.8,a=2.7,rel=True,turn=.25),sky=GOLD,vo=[['hook1',.7]],**run(.5)),
 shot('02',V,4.4,orb(r=5.5,h=1.4,a=.4,rel=True,turn=.3),sky=GOLD,vo=[['hook2',.6]],life=[['run','Cottage',3]],start=['Cottage',44,2]),
 shot('03','SunbeamCanopy',10,orb('HighLamp',26,9,.5,a=1,r2=17,h2=5,up=6,fov=46),sky=DUSK,vo=[['lamp',1.4]]),
 shot('04','SunbeamCanopy',5,orb(r=4,h=1,a=2.6,rel=True,turn=.35),hero='Lark',sky=DUSK,start=['HighLamp',9,1],life=[['go','HighLamp',5],['look',9]],vo=[['lark',.8]]),
 shot('05','Frostspine',4.4,orb('FrostLantern',24,7,.2,a=2,r2=28,h2=10,up=3,fov=48),sky=DARK,hide=['FrostLantern','Campfire'],vo=[['dark',1]]),
 shot('06','Frostspine',6.4,orb(r=6,h=1.6,a=.4,rel=True,turn=.2,r2=11,h2=3.4),hero='Lark',sky=NIGHT,vo=[['gone',1]],**run(1,'FrostLantern',22)),
 shot('07',V,4.6,orb(r=3.4,h=.7,a=2.7,rel=True,turn=.2,r2=2.8),sky=NIGHT,start=['Cottage',9,1],life=[['look',30]],vo=[['up',1.5]]),
 shot('08',V,7,orb('Cottage',20,5,.35,a=1,r2=34,h2=15,fov=50),sky=GOLD,vo=[['nine',4.2]],title='The Lamp on the Mountain'),
 shot('09','StillRiver',4.2,orb('Dam',17,5,.3,a=.6,up=1,fov=46),mode='story',warm=20,start=['Dam',12,1],life=[['look',30]],vo=[['river',.7]]),
 shot('10','Emberwood',4.2,auto(r=7,h=2.2),auto=True,mode='story',warm=420,calm=False,vo=[['fire',.7]]),
 shot('11','FireflyMarsh',4.2,auto(),auto=True,mode='story',warm=300,vo=[['marsh',.7]]),
 shot('12','CrystalCaverns',4.2,auto(),auto=True,mode='story',warm=300,vo=[['cave',.7]]),
 shot('13','Wildlands',4.4,auto(r=6.5),auto=True,mode='story',warm=300,rain=.8,sky=dict(top='#4a566a',edge='#a4b0bc',sun='#dce6f0',power=2.9,fill=1.7),vo=[['storm',.7]]),
 shot('14a',H,3,orb('HomeKitHoney',3.6,.8,.4),alone=False,vo=[['help',.3]]),
 shot('14b','StillRiver',2.6,orb('Beaver',4.4,1,.4)),
 shot('14c','StillRiver',3,orb('SleepingBear',7,1.8,.35)),
 shot('15a','StillRiver',2.6,orb(r=5,h=1.3,a=1.4,rel=True),start=['Dam',16,1],life=[['run',[0,0],2],['run','Dam',2]],vo=[['moves',.3]]),
 shot('15b','SunbeamCanopy',2.6,orb(r=8,h=2.2,a=.8,rel=True),life=[['climb','~SkyTree']],start=['~SkyTree',4.5,1],warm=75),
 shot('15c',V,2.8,orb(r=5,h=1.6,a=1.2,rel=True),life=[['dig','Cottage',9]],start=['Cottage',20,1]),
 shot('16',V,6,orb(r=8,h=2,a=1.3,rel=True,turn=.4),setup="w.turn('moon')",warm=60,life=[['hop','Cottage',20,2.6,.5]],start=['Cottage',34,2.4],vo=[['laws',.9]]),
 shot('17',V,4,orb(r=2.2,h=.5,a=2.4,rel=True,turn=.4),setup="w.turn('tiny')",warm=60,start=['Cottage',24,3],life=[['run','Cottage',3]],vo=[['tiny',.8]]),
 shot('18a',V,2.6,orb(r=9,h=2.6,a=2.4,rel=True,turn=.25,up=1.4),each=POWER%('GrowGourd','GrowGourd'),start=['Cottage',16,1],life=[['look',30]],vo=[['fruit',.3]]),
 shot('18b',V,2.4,orb(r=4.5,h=1,a=2.4,rel=True,turn=.3),each=POWER%('DashPepper','DashPepper'),start=['Cottage',30,2],life=[['run','Cottage',3]]),
 shot('18c',V,3.4,orb(r=6.5,h=1.2,a=1.2,rel=True,turn=.4,up=1.4),setup="w.power={...w.info('WingPear').Boost,t:30,type:'WingPear'}",life=[['hop','Cottage',20,.43,.13]],start=['Cottage',34,1]),
 game('19','PieNight',6.4,auto(r=5,h=1.7),vo=[['pie',.8]]),
 dict(id='20',hash='',pre="foundry.sv.hero='Rowan';foundry.startParty(null)",ready="()=>!!foundry.party",wait=6,secs=5.4,cam=path([20,26,42],[44,32,14],[0,0,0],world=True,fov=50),vo=[['party',1]]),
 game('21a','FoxSoccer',2.4,auto(r=8,h=3.4),warm=240), game('21b','SalmonLeap',2.4,orb(r=8,h=2.4,a=1),warm=400), game('21c','StormRings',2.4,auto(r=7,h=1.6),warm=240), game('21d','IceSlide',2.4,auto(r=7,h=2.2),warm=200),
 shot('22',V,9,orb(r=5.6,h=1.4,a=1.1,rel=True,turn=.5),each=LOOKS,sky=GOLD,start=['Cottage',60,2],life=[['run','Cottage',3]],vo=[['paint',2]]),
 dict(id='23',hash='',pre="foundry.sv.hero='Rowan';foundry.goStar('83172')",ready="()=>!!foundry.world.star",wait=2,auto=True,warm=90,secs=5.6,cam=auto(r=7.5,h=2.2),vo=[['star',.8]]),
 dict(id='24',hash='#open=kingdom',secs=8,sky=dict(top='#0a1230',edge='#26304f',sun='#8aa4e8',power=1.6,fill=1.1,stars=1),setup=KING,each="foundry.view.scene.fog.near=170;for(const l of foundry.view.raysOf.L)l.visible=t>6.2",cam=path([4,5,18],[30,34,50],[0,7,-14],[-4,2,-36],world=True,fov=56),vo=[['king',1.2]]),
 dict(id='25',hash='#open=kingdom',secs=10.5,setup=KLIT+"foundry.view.cam.far=1200;",each=KEACH,cam=path([67,74,87],[112,90,24],[0,-6,-22],world=True,fov=50)),
 shot('26','Frostspine',6,orb(r=16,h=5,a=.3,rel=True,turn=.15,r2=20,h2=6),start=['FrostLantern',34,2.2],life=[['go','FrostLantern',4]],vo=[['ice',1.8]]),
 shot('27','Frostspine',5,orb(r=4.6,h=1,a=2.2,rel=True,turn=.2,r2=3.6),start=['FrostLantern',11,2.6],life=[['go','FrostLantern',5],['look',30]],vo=[['call',2.2]]),
 shot('28','Frostspine',4.6,orb(r=3,h=.7,a=2.7,rel=True,turn=.15,r2=2.6),hero='Lark',start=['FrostLantern',8,1],life=[['look',30]],vo=[['late',1.8]]),
 shot('29',H,11,orb(r=5.5,h=1.4,a=.3,rel=True,turn=.35,r2=12,h2=4),alone=False,sky=DUSK,start=['Den',30,1],life=[['go','Den',4]],vo=[['end',1.4]],end=['Free beta. Plays in your browser.','games.teleionlabs.com',NEWS])]
def talkfilm(film,shots):
    out=[]
    for i,(ln,L) in enumerate(shots):
        d=VO[film][ln]['secs']+(.75 if i<len(shots)-1 else 3.6); each=d/len(L)
        for j,s in enumerate(L): s={**s,'id':f'{ln}{"abc"[j]}','secs':round(each*30)/30}; s.update(vo=[[ln,.25]]) if j==0 else 0; out.append(s)
    return out
A=lambda place,**k:shot('',place,1,auto(**{'r':6,'h':1.9}),auto=True,mode='story',**{'warm':240,**k})
Rv=talkfilm('review',[('r1',[shot('',V,1,orb(r=4,h=.9,a=2.7,rel=True),start=['Cottage',10,1],life=[['look',60]],sky=GOLD)]),
 ('r2',[shot('',V,1,orb(r=5.5,h=1.5,a=.6,rel=True,turn=.25),warm=20,start=['Cottage',66,0],life=[['run','Cottage',3],['look',9]])]),('r3',[dict(shot('',"StillRiver",1,auto(r=7,h=2.4),auto=True,warm=200),noRings=False),dict(shot('',V,1,orb(r=2.4,h=.5,a=2.4,rel=True)),setup="w.turn('tiny')",warm=60,start=['Cottage',24,3],life=[['run','Cottage',3]])]),
 ('r4',[A('Emberwood',warm=420,calm=False)]),('r5',[shot('',V,1,orb('Stag',7,1.7,.4)),shot('',V,1,orb('Rabbit',4,.9,.4))]),('r6',[A('FireflyMarsh')]),
 ('r7',[shot('',"Frostspine",1,orb(r=9,h=3,a=.3,rel=True),start=['FrostLantern',30,1],life=[['run','FrostLantern',3]]),A('SunbeamCanopy')]),
 ('r8',[game('','CanopyRings',1,auto(r=7,h=1.6),warm=260),A('Wildlands')]),
 ('r9',[dict(shot('',V,1,orb(r=8,h=2,a=1.3,rel=True)),setup="w.turn('moon')",warm=60,life=[['hop','Cottage',20,2.6,.5]],start=['Cottage',34,2.4]),dict(shot('','StillRiver',1,orb(r=8,h=2.6,a=.6,rel=True)),setup="w.turn('frost')",warm=60,life=[['run','Dam',4]],start=['WaterWheel',16,2])]),
 ('r10',[game('','SalmonLeap',1,orb(r=8,h=2.4,a=1),warm=400)]),
 ('r11',[dict(hash='',pre="foundry.sv.hero='Rowan';foundry.startParty(null)",ready="()=>!!foundry.party",wait=6,cam=path([20,26,42],[44,32,14],[0,0,0],world=True,fov=50)),shot('',V,1,orb(r=5.6,h=1.4,a=1.1,rel=True,turn=.5),each=LOOKS,start=['Cottage',40,2],life=[['run','Cottage',3]])]),
 ('r12',[shot('',V,1,orb(r=5,h=1.3,a=1.2,rel=True),each=POWER%('DashPepper','DashPepper'),start=['Cottage',40,2],life=[['run','Cottage',3]])]),
 ('r13',[game('','PieNight',1,auto(r=5,h=1.7))]),
 ('r14',[shot('',H,1,orb(r=5.5,h=1.4,a=2.6,rel=True,r2=7),alone=False,sky=DUSK,start=['Campfire',9,1],life=[['go','Campfire',2.6],['curl',60]],end=['What is the worst thing you found?','games.teleionlabs.com','Free. No account.'])])])
Tk=talkfilm('talk',[('t1',[shot('',V,1,orb(r=4,h=.9,a=2.7,rel=True),start=['Cottage',10,1],life=[['look',60]],sky=DUSK)]),('t2',[game('','FoxSoccer',1,auto(r=8,h=3.4),warm=240),game('','HareRace',1,auto(r=7,h=2),warm=240)]),
 ('t3',[shot('','Wildlands',1,orb(r=9,h=3,a=.4,rel=True),start=['OwlPost',26,1],life=[['go','OwlPost',3]]),shot('','Frostspine',1,orb(r=6,h=1.6,a=1.2,rel=True),start=['FrostLantern',14,1],life=[['go','FrostLantern',3],['look',30]])]),
 ('t4',[shot('','Frostspine',1,orb(r=3.6,h=.8,a=2.6,rel=True),start=['FrostLantern',5,1],life=[['look',60]],sky=NIGHT)]),('t5',[A('Wildlands',warm=400)]),
 ('t6',[dict(hash='#open=grove',grove=1,cam=orb(r=9,h=3,a=.4,rel=True))]),('t7',[shot('','SunbeamCanopy',1,orb('Campfire',14,4,.4,r2=20,h2=7)),shot('','StillRiver',1,orb('Otter',5,1.2,.4),rain=.6)]),('t8',[shot('',H,1,orb('Den',16,5,.4,r2=22,h2=8))]),
 ('t9',[dict(hash='#open=grove',grove=1,cam=orb(r=14,h=5,a=2,rel=True,r2=20,h2=8))]),('t10',[shot('',H,1,orb(r=7,h=1.8,a=2.9,rel=True,r2=9),alone=False,sky=DUSK,start=['Campfire',7,1],life=[['look',60]],end=['Would you water a tree for a stranger?','games.teleionlabs.com','The shared grove is open.'])])])
ST=[shot('01',V,23.4,orb(r=7.4,h=1.6,a=2.5,rel=True,turn=.35,linear=True,up=.8,lag=6),each=LOOKS,sky=GOLD,pace=1,warm=40,start=['Cottage',62,1],life=[['go','Cottage',4],['go','BlueCottage',4]],says=[[i*2.6+.05,i*2.6+2.55,a,b] for i,(a,b) in enumerate([('Fluffy','Nine art styles, one fox'),('Storybook ink','Pencil on paper'),('Watercolor','Wet paint'),('Clay','With thumb prints'),('Neon night','Lights out'),('Pixel','Big square dots'),('Paper cut','Card and scissors'),('Stitched','Sewn with thread'),('Classic','Clean and folded')])]),shot('02',V,3.6,orb(r=4,h=.9,a=2.6,rel=True),sky=GOLD,start=['Cottage',9,1],life=[['look',30]],end=['Which one would you play?','games.teleionlabs.com','Free, in your browser. No account.'])]
S={'trailer':dict(size=[1920,1080],shots=T),'review':dict(size=[1920,1080],shots=Rv),'talk':dict(size=[1080,1920],shots=Tk),'styles':dict(size=[1080,1920],shots=ST)}
day0=datetime.date.fromisoformat(sys.argv[3]) if len(sys.argv)>3 else datetime.date.today()+datetime.timedelta(1)
js="import('file://%s/../../src/today.mjs').then(({today})=>console.log(JSON.stringify(Array.from({length:%d},(_,i)=>today(new Date(Date.parse('%s')+i*864e5))))))"%(R,int(sys.argv[4]) if len(sys.argv)>4 else 7,day0.isoformat())
NM={'FoxValley':'Fox Valley','StillRiver':'Still River','Emberwood':'Emberwood','FireflyMarsh':'Firefly Marsh','CrystalCaverns':'Crystal Caverns','Wildlands':'The Wildlands','Frostspine':'Frostspine','SunbeamCanopy':'Sunbeam Canopy'}
WARM={'2026-12-26':(260,420),'2026-12-29':(170,560)} # looked at: at the usual moment the camera ran through a mushroom, or flames ran through the camera
FIRST={'2027-01-03':330} # looked at: the opening stood in a campfire
for d in json.loads(subprocess.check_output(['node','-e',js])):
    w2,w3=WARM.get(d['day'],(260,560)); X=dict(hash='#open=today',date=d['day'],ready=f"()=>foundry.world.place==='{d['land']}'&&foundry.world.tick>30",auto=True); n=datetime.date.fromisoformat(d['day']); up=lambda s:s[0].upper()+s[1:]
    S['day-'+d['day']]=dict(size=[1080,1920],shots=[dict(X,id='1',secs=4,warm=FIRST.get(d['day'],40),cam=orb(r=12,h=4.5,a=.4,rel=True,r2=7,h2=2.2,turn=.4),say=NM[d['land']],small=n.strftime('%A, %B ')+str(n.day)),
      dict(X,id='2',secs=4.6,warm=w2,cam=auto(r=6.5,h=2.1),say=d['twists'][0]['title'],small=up(d['twists'][0]['text'])),dict(X,id='3',secs=4.6,warm=w3,cam=auto(r=6.5,h=1.8,a=-.6,turn=-.3),say=d['twists'][1]['title'],small=up(d['twists'][1]['text'])),
      dict(X,id='4',secs=4.2,warm=900,cam=orb(r=6,h=1.6,a=2.5,rel=True,turn=.4),end=['One day only. The same land for everybody.','games.teleionlabs.com','Tap: Land of the day'])])
for k,v in S.items(): json.dump(v,open(f'{D}/{k}.json','w'),indent=1); print(k,len(v['shots']),'shots',round(sum(s['secs'] for s in v['shots']),1),'s')
