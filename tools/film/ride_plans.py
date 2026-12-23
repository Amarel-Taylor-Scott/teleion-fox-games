"""Shot lists for The Long Way Round. ride_plans.py OUT_DIR   writes trailer (tall and wide), seventeen styles, five vehicles"""
import json,sys
O=sys.argv[1]; S=lambda i,w,f,t,c,**k:dict(id=i,world=w,**{'from':f},secs=t,cam=c,**k)
T=[S('01','fox',4.4,3.2,'pass',title='The Long Way Round'),S('02','thimble',5,2.6,'low',say='One motorcycle',small='and a bag of letters'),
 S('03','quill',14.2,2.6,'side',say='No end',small='The world builds itself as you ride'),S('04','ember42',52,2.6,'behind'),S('05','fox',118,2.8,'low',say='Sixteen lands',small='and a road through all of them'),
 S('06','plum',66,2.6,'front',who='Lark'),S('07','lark',57,2.8,'high'),S('08','quill',70,2.6,'side',ride='sidecar',say='Bring a friend',small='The sidecar is free'),
 S('09','amber',40,2.4,'behind',ride='van'),S('10','plum',74,2.4,'low',ride='sled'),S('11','Zed',56,2.6,'pass',ride='leaf',say='Or a leaf',small='It floats. Do not ask.'),
 S('12','kite',36,2.6,'behind',look='comic'),S('13','quill',106,2.4,'low',look='oil'),S('14','fox',90,2.4,'pass',look='neon',say='Seventeen styles',small='Switch while you ride'),
 S('15','thimble',19,4.6,'rise',end=['The Long Way Round','Free, in your browser','games.teleionlabs.com'])]
for n,z in (('ride-tall',[1080,1920]),('ride-wide',[1920,1080])): json.dump({'size':z,'shots':T},open(f'{O}/{n}.json','w'))
N=[('fluffy','Fluffy'),('comic','Comic'),('water','Watercolor'),('plan','Blueprint'),('clay','Clay'),('glass','Stained glass'),('ink','Storybook ink'),('neon','Neon night'),('wood','Woodcut'),('pixel','Pixels'),('oil','Oil paint'),('chalk','Chalkboard'),('paper','Folded paper'),('riso','Risograph'),('stitch','Stitched'),('type','Typed'),('classic','Classic')]
d=1.7; J=[{'id':'01','world':'amber','from':5.5,'secs':round(d*len(N),2),'cam':'behind','looks':[a for a,_ in N],'says':[[i*d+.05,i*d+d-.05,b,'One road, seventeen styles' if i==0 else f'{i+1} of {len(N)}'] for i,(_,b) in enumerate(N)]},S('02','amber',36,3.6,'rise',end=['Which one is yours?','Switch while you ride','games.teleionlabs.com'])]
json.dump({'size':[1080,1920],'shots':J},open(f'{O}/seventeen.json','w'))
V=[('bike','The motorcycle','Fast, and leans'),('sidecar','The sidecar','Somebody else holds the map'),('van','The van','Slow, warm, full of parcels'),('sled','The sled','Best on snow'),('leaf','The leaf','It floats over water')]
json.dump({'size':[1080,1920],'shots':[S(f'0{i+1}',w,f,3.6,c,ride=r,say=a,small=b) for i,((r,a,b),(w,f,c)) in enumerate(zip(V,[('fox',4.6,'pass'),('quill',70,'side'),('amber',40,'pass'),('plum',74,'pass'),('Zed',56,'side')]))]+[S('06','thimble',18,3.8,'rise',end=['What would you take?','The Long Way Round','games.teleionlabs.com'])]},open(f'{O}/five.json','w'))
