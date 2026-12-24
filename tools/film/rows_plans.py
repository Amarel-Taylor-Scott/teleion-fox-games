"""Shot list of the Lantern Rows trailer. rows_plans.py OUT_DIR"""
import json,sys
s=lambda i,t,a,b,**k:dict(id=i,secs=t,top=152,say=a,small=b,**k)
json.dump({'size':[1080,1920],'words':'7.5%','shots':[s('01',3.2,'Lantern Rows','Three in a row, with foxes',level=66,seed=4,skip=5),s('02',3.4,'Play a neighbor','Burdock has to think first',vs='Burdock',who='Lark',seed=8,skip=11.5),
 s('03',3.2,'Or fill the baskets','150 boards for the winter',level=8,seed=2,skip=6),s('04',3.2,'Light the lamps','Somebody forgot them again',level=85,seed=5,skip=6),
 s('05',3.4,'Bring the kits home','They were only looking',level=100,seed=6,skip=7.4),s('06',3.4,'One phone for two','Pass it over. No peeking',vs='Skitter',who='Rowan',friend=True,seed=11,skip=9),
 s('07',2.8,'One good move','and half the board is gone',level=40,seed=9,skip=16),{**s('08',4,'','',vs='Tumble',seed=3,skip=6),'say':None,'end':['Lantern Rows','Free, in your browser','games.teleionlabs.com']}]},open(sys.argv[1]+'/rows.json','w'))
