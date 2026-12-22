"""Three calm films of ten minutes, as shot lists. chill.py OUT_FOLDER"""
import json,sys,os
D=sys.argv[1]; os.makedirs(D,exist_ok=True)
def mixc(a,b,k): A=[int(a[i:i+2],16) for i in(1,3,5)];B=[int(b[i:i+2],16) for i in(1,3,5)];return '#'+''.join('%02x'%round(x+(y-x)*k) for x,y in zip(A,B))
KEYS=[(0,dict(top='#5f9be0',edge='#ffe3b8',sun='#fff0cf',power=3,fill=1.1,stars=0)),(.25,dict(top='#5b7fc4',edge='#ffc48a',sun='#ffd49a',power=2.7,fill=1,stars=0)),(.45,dict(top='#4a4f96',edge='#ff9a78',sun='#ffab78',power=2.2,fill=.95,stars=.15)),(.62,dict(top='#232c62',edge='#a0688c',sun='#d8a0c0',power=1.8,fill=1.05,stars=.6)),(.75,dict(top='#0f1a40',edge='#46507e',sun='#9db8ff',power=1.75,fill=1.2,stars=1,motes='fireflies')),(1,dict(top='#0d1738',edge='#38466f',sun='#9db8ff',power=1.7,fill=1.2,stars=1,motes='fireflies'))]
def sky(k):
    for (a,A),(b,B) in zip(KEYS,KEYS[1:]):
        if k<=b: q=(k-a)/(b-a); return {n:(mixc(A[n],B[n],q) if str(A[n])[0]=='#' else round(A[n]+(B[n]-A[n])*q,3)) for n in('top','edge','sun','power','fill','stars')}|({'motes':B['motes']} if 'motes' in B else {})
def orb(on='fox',r=5.5,h=1.5,turn=.3,a=1,**k): return dict(kind='orbit',on=on,r=r,h=h,turn=turn,a=a,**k)
def S(id,place,secs,cam,life=None,start=None,**k):
    if not life: # the camera watches somebody else: the two foxes walk by in the distance and lie down at the fire
        fire='Campfire' if place!='Frostspine' else 'FrostLantern'; start=start or [cam['on'],13 if cam['r']<10 else 17,3.4]; life=[['go',fire,3],['curl',90]]
    return dict(id=id,place=place,secs=secs,cam=cam,noRings=True,**({'life':life} if life else {}),**({'start':start} if start else {}),**k)
front=lambda **k:orb(a=2.75,rel=True,**{'r':5,'h':1.1,'turn':.35,**k}); side=lambda **k:orb(a=1.6,rel=True,**{'r':5,'h':1.2,'turn':.3,**k}); back=lambda **k:orb(a=.35,rel=True,**{'r':5.5,'h':1.9,'turn':.3,**k})
V='FoxValley';H='HomeValley'
# 1. One evening. The sun goes down over ten minutes and the family walks home
E=[S('01',V,24,orb('Cottage',26,9,.5,a=1,r2=19,h2=6,fov=44)),
 S('02',V,26,back(r2=7),[['go','BlueCottage',6],['curl',60]],['BlueCottage',40,1.4]),
 S('03',V,22,orb('RabbitMother',5,1.2,.4)),
 S('04',V,26,front(),[['go','StoneHut',6],['curl',60]],['StoneHut',22,1]),
 S('05',V,24,orb('BuilderFox',5.5,1.4,.45,a=2)),
 S('06',V,26,side(r=6.5),[['go','HollowLog',3.4],['curl',60]],['HollowLog',14,2]),
 S('07',V,22,orb('OldCrane',5.5,1.3,.4)),
 S('08',V,26,side(r=5,r2=4),[['go',[14,14],2],['go','BlueCottage',5],['curl',60]],['BlueCottage',22,2.6]),
 S('09',V,24,orb('Stag',8,1.8,.4,fov=40)),
 S('10',V,28,orb(r=6,h=1.5,turn=.5,r2=4.6),[['go','Campfire',2.6],['curl',60]],['Campfire',12,.6]),
 S('11',V,24,orb('MossFox',5,1.2,.4)),
 S('12',V,26,orb('BlueCottage',17,5,.5,r2=12,h2=3)),
 S('13',V,26,back(),[['go','Cottage',6],['curl',60]],['Cottage',22,.5]),
 S('14',H,24,orb('Den',22,7,.5,r2=15,h2=4)),
 S('15',H,24,orb('HomeKitHoney',4,.9,.5)),
 S('16',H,26,front(),[['go','Den',5],['curl',60]],['Den',22,1]),
 S('17',H,22,orb('HomeKitPip',4,.9,.5,a=2)),
 S('18',H,24,orb('BlueCottage',16,4,.4,r2=11,h2=2.6)),
 S('19',H,26,orb(r=5,h=1.2,turn=.4),[['go','Campfire',2.7],['curl',90]],['Campfire',10,1.7]),
 S('20',H,22,orb('HomeKitStar',4,.9,.4)),
 S('21',H,24,orb('Dew',5,1.2,.4)),
 S('22',H,28,orb(r=4.4,h=1,turn=.35,r2=3.4),[['go','Cottage',6],['curl',90]],['Cottage',13,1]),
 S('23',H,34,orb('Den',9,2.4,.4,r2=24,h2=11,fov=44))]
T=sum(s['secs'] for s in E); t=0
for s in E: s['sky']=sky(t/T); t+=s['secs']
# 2. Nine lands, nine ways to paint them
N=[('FoxValley','ink','Storybook ink',['Cottage','Campfire'],'RabbitMother'),('StillRiver','water','Watercolor',['WaterWheel','Campfire'],'Otter'),('Emberwood','clay','Clay',['Well','HollowLog'],'EmberStag'),('FireflyMarsh','neon','Neon night',['LanternTree','Campfire'],'MarshFrog'),('CrystalCaverns','pixel','Pixel',['Prism','Campfire'],'CavePanda'),('Wildlands','paper','Paper cut',['OwlPost','HollowLog'],'StormDeer'),('Frostspine','stitch','Stitched',['FrostLantern','HollowLog'],'SnowHareElder'),('SunbeamCanopy','classic','Classic',['HighLamp','Campfire'],'TopPanda'),('HomeValley','fluffy','Fluffy',['Den','Cottage'],'HomeKitHoney')]
P=[]
for i,(pl,lk,name,go,who) in enumerate(N):
    q=dict(look=lk); 
    P+=[S(f'{i+1}a',pl,23,back(r=6,h=2.2) if i%2 else side(r=6.5,h=1.8),[['go',go[0],4.5],['curl',60]],[go[0],21,.5+i],**q),S(f'{i+1}b',pl,20,orb(who,6.5,2,.45,a=i),**q),S(f'{i+1}c',pl,24,front(r=5.5) if i%2 else orb(r=6,h=1.6,turn=.5,r2=4.5),[['go',go[1],3.4],['curl',60]],[go[1],14,2+i],**q)]
# 3. Snow and lamplight
def n(s): s['with']='night,snowfall'; return s
F='Frostspine'
W=[S('01',V,28,orb('Cottage',26,9,.5,a=2,r2=17,h2=5,fov=44)),
 S('02',V,28,back(),[['go','Cottage',6],['curl',60]],['Cottage',24,1.4]),
 S('03',V,24,orb('RabbitMother',5,1.3,.4)),
 S('04',V,30,orb(r=6,h=1.4,turn=.5,r2=4.6),[['go','Campfire',2.6],['curl',60]],['Campfire',12,2.6]),
 S('05',V,24,orb('BuilderFox',5.5,1.4,.4)),
 S('06',V,28,front(r=5.5),[['go','BlueCottage',6],['curl',60]],['BlueCottage',24,3]),
 S('07',V,24,orb('MossFox',5,1.3,.4,a=2)),
 S('08',F,28,back(r=6.5,h=2.2),[['go','FrostLantern',4],['curl',60]],['FrostLantern',26,2]),
 S('09',F,24,orb('SnowHareElder',6,1.6,.4)),
 S('10',F,28,front(r=5.5),[['go','FrostLantern',4],['curl',60]],['FrostLantern',22,.6]),
 S('11',F,24,orb('SnowHare',5.5,1.5,.4)),
 S('12',F,28,orb('FrostLantern',16,5,.5,r2=26,h2=10,fov=44)),
 S('13',V,28,side(),[['go','OldBridge',4],['curl',60]],['OldBridge',22,2]),
 S('14',V,26,orb('BlueCottage',18,5,.4,r2=11,h2=3)),
 S('15',H,26,orb('Cottage',24,8,.5,a=2,r2=15,h2=4,fov=44)),
 S('16',H,24,orb('HomeKitBramble',4.4,1,.5)),
 S('17',H,28,side(r=5.5),[['go','Cottage',6],['curl',60]],['Cottage',22,1]),
 S('18',H,24,orb('HomeKitRipple',4.4,1.1,.4)),
 S('19',H,28,front(),[['go','BlueCottage',6],['curl',60]],['BlueCottage',22,2]),
 S('20',H,24,orb('HomeKitStar',4.4,1.1,.4)),
 S('21',H,32,orb(r=4.6,h=1.1,turn=.35,r2=3.6),[['go','Campfire',2.8],['curl',90]],['Campfire',12,1]),
 S('22',H,34,orb('Cottage',12,3,.4,r2=28,h2=12,fov=44))]
W=[n(s) for s in W]
E[0].update(title='An evening in Fox Valley'); W[0].update(title='Snow on the valley'); P[0].update(title='Nine lands, nine paintings')
LN=['Fox Valley','Still River','Emberwood','Firefly Marsh','Crystal Caverns','The Wildlands','Frostspine','Sunbeam Canopy','Home']
for i,q in enumerate(P[0::3]): q.update(says=[[5.5 if i==0 else 1.6,11 if i==0 else 7,LN[i],N[i][2]]])
for L in(E,W,P): # ten minutes after the soft cuts of 1.2 seconds
    k=(603+1.2*(len(L)-1))/sum(s['secs'] for s in L)
    for s in L: s['secs']=round(s['secs']*k*30)/30
    z=L[-1]; z['says']=[[z['secs']-13,z['secs']-3,'Good night' if L is not P else 'Which one is yours?','Walk there yourself: games.teleionlabs.com']]
for name,L in(('evening',E),('nine-looks',P),('snow-night',W)):
    json.dump(dict(size=[1920,1080],shots=L),open(f'{D}/{name}.json','w'),indent=1); print(name,len(L),'shots',sum(s['secs'] for s in L),'s')
