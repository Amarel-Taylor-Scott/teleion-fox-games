#!/usr/bin/env python3
"""Party boards. One source for both sides: core/boards.json (the rules: a graph of spaces) and src/packs/party.json (what it looks like).
A board is a few paths. Each path is a line through points and a string with one letter per space, so a space is added by adding a letter.
  h home  . quiet  c coins  t thorns  g gift  l luck  d duel  s shop  w warp  m mud  ? secret (looks quiet)  * a place for the star"""
import json,math,os
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=lambda p:os.path.join(HERE,'..',p)
KIND={'h':'home','.':'plain','c':'coin','t':'thorn','g':'gift','l':'luck','d':'duel','s':'shop','w':'warp','m':'mud','?':'secret','*':'spot'}
b=lambda g,at,size,mat,**k:dict(geo=g,at=at,size=size,mat=mat,**k)
S=lambda p,i="Shape":{"is":i,"set":{"Parts":{"list":p}}}
I=lambda t,n,a=None,z=None,**k:dict(type=t,count=n,**({"from":a} if a is not None else {}),**({"to":z} if z is not None else {}),**k)
F=lambda t,n,a,z,gap=4,**k:I(t,n,a,z,fixed=True,even=True,gap=gap,**k)
at=lambda t,x,z,r=0,l=0,**k:dict(type=t,at=[round(x,2),round(z,2),round(r,2),round(l,2)],**k)
hyp=lambda a,c:math.hypot(a[0]-c[0],a[1]-c[1])

def curve(P,closed=False,fine=40):
    """A smooth line through the points (Catmull-Rom), as many small steps."""
    n=len(P); out=[]; G=lambda i:P[i%n] if closed else P[max(0,min(n-1,i))]
    for i in range(n if closed else n-1):
        a,c,d,e=G(i-1),G(i),G(i+1),G(i+2)
        for k in range(fine):
            t=k/fine; out.append(tuple(.5*(2*c[j]+(d[j]-a[j])*t+(2*a[j]-5*c[j]+4*d[j]-e[j])*t*t+(3*c[j]-a[j]-3*d[j]+e[j])*t**3) for j in (0,1)))
    out.append(tuple(P[0] if closed else P[-1])); return out
def spread(L,n,closed):
    """n places at equal distance along the line. An open line leaves its two ends free: there the junctions stand."""
    D=[0]
    for p,q in zip(L,L[1:]): D.append(D[-1]+hyp(p,q))
    want=[D[-1]*k/n for k in range(n)] if closed else [D[-1]*(k+1)/(n+1) for k in range(n)]; out=[]; i=0
    for w in want:
        while D[i+1]<w: i+=1
        t=(w-D[i])/((D[i+1]-D[i]) or 1); out.append((L[i][0]+(L[i+1][0]-L[i][0])*t,L[i][1]+(L[i+1][1]-L[i][1])*t))
    return out,D[-1]/(n if closed else n+1)
def ellipse(rx,rz,cx=0,cz=0,n=24,back=False): return [(cx+rx*math.sin(a),cz+rz*math.cos(a)) for a in [(-1 if back else 1)*k/n*2*math.pi for k in range(n)]]

class Board:
    def __init__(s,id,title,about,rule,**k): s.id,s.title,s.about,s.rule=id,title,about,rule; s.sp=[]; s.gates={}; s.k=k; s.items={}; s.relief=[]; s.lines=[]
    def path(s,letters,points,closed=False,frm=None,to=None,lift=0,group=None,ground=1.2,gate=None,width=2.3,edge=2.6):
        if frm is not None: points=[s.at(frm),*points]
        if to is not None: points=[*points,s.at(to)]
        L=curve(points,closed); P,gap=spread(L,len(letters),closed); print(s.id,letters,len(letters),round(gap,2),"" if 2.95<=gap<=4.3 else "<<<<< spacing")
        first=len(s.sp); ids=list(range(first,first+len(P)))
        for (x,z),c in zip(P,letters): s.sp.append(dict(x=round(x,2),z=round(z,2),k=KIND[c],next=[],**({"y":lift} if lift else {}),**({"g":group} if group else {})))
        for p,q in zip(ids,ids[1:]): s.sp[p]["next"].append(q)
        if closed: s.sp[ids[-1]]["next"].append(ids[0])
        if frm is not None: s.edge(frm,ids[0],gate)
        if to is not None: s.sp[ids[-1]]["next"].append(to)
        if ground is not None: s.flat(L[::6]+[L[-1]],width,edge,ground)
        return ids
    def at(s,i): return s.sp[i]["x"],s.sp[i]["z"]
    def edge(s,p,q,gate=None):
        s.sp[p]["next"].append(q)
        if gate: s.gates[f"{p}>{q}"]=gate
    def flat(s,L,r,e,h): s.relief.append(dict(p=[[round(x,1),round(z,1)] for x,z in L],r=r,e=e,h=h))
    def near(s,ids,x,z): return min(ids,key=lambda i:hyp(s.at(i),(x,z)))
    def check(s):
        n=len(s.sp); assert 45<=n<=80,(s.id,n)
        for i in range(n):
            for j in range(i): 
                
                    if s.sp[i].get("y",0)==s.sp[j].get("y",0) and hyp(s.at(i),s.at(j))<2.85: print(s.id,"<<<<< close",i,j,s.at(i),s.at(j),round(hyp(s.at(i),s.at(j)),2))
        assert max(math.hypot(q["x"],q["z"]) for q in s.sp)<42,s.id
        w=[i for i in range(n) if s.sp[i]["k"]=="warp"]; assert len(w)%2==0,s.id
        for a,c in zip(w[:len(w)//2],w[len(w)//2:]): s.sp[a]["warp"]=c; s.sp[c]["warp"]=a
        assert sum(q["k"]=="spot" for q in s.sp)>=5 and sum(q["k"]=="home" for q in s.sp)==1,s.id
    def data(s): return dict(title=s.title,about=s.about,rule=s.rule,home=next(i for i,q in enumerate(s.sp) if q["k"]=="home"),special=s.k["special"],gates=s.gates,spaces=s.sp)
    def place(s):
        it=dict(s.items)
        for i,q in enumerate(s.sp):
            k={"secret":"plain"}.get(q["k"],q["k"]); it[f"s{i:02}"]=at("Space"+k.title(),q["x"],q["z"],0,q.get("y",0),gap=2.4)
            for n in q["next"]:
                r=s.sp[n]; d=hyp((q["x"],q["z"]),(r["x"],r["z"]))
                if d<4.6 and q.get("y",0)==r.get("y",0): it[f"a{i:02}_{n}"]=at("PathArrow",(q["x"]+r["x"])/2,(q["z"]+r["z"])/2,math.atan2(-(r["x"]-q["x"]),-(r["z"]-q["z"])),q.get("y",0),gap=.6)
        return {"is":[*s.k["is_"],"Board"],"about":s.about,"set":{"Terrain":{"shape":"arena","size":46,"bumps":2.5,"home":1.2,"hills":0,"water":-3,**s.k["terrain"]},"Weather":{"cold":0},"Sky":{"far":150,**s.k["sky"]},"Relief":{"list":{f"r{i}":r for i,r in enumerate(s.relief)}},"Scatter":{"items":it}}}

# ---- 1. A holiday lake. The way across the ice is short, but every crossing cracks it
L=Board("HolidayLake","Holiday Lake","A village, a frozen lake and one very big tree.",["The way across the ice is short. Every fox that takes it makes it crack.","After three crossings the ice breaks. It needs two rounds to freeze again."],is_=["Winter"],
 special={"kind":"ice","gate":"ice","strength":3,"rounds":2},terrain={"water":.2,"grass":0,"sea":"#3f86a8","path":"#dbe7ee"},sky={"top":"#1b2c5e","edge":"#7f8fc4","sun":"#ffd9b0","power":2.9,"fill":2.3,"stars":1,"motes":"snow"})
L.flat([(-14,0),(14,0)],9,5,-1.6)
loop=L.path("hcc.tg*cclc.csmcc*t.cwc?tcg*ccdtccsclc*t.cw.",ellipse(29,21.5),True)
a,z=L.near(loop,8,20),L.near(loop,-8,-20); ice=L.path("c?*cgc.cct",[(3,7),(-3,-7)],frm=a,to=z,group="ice",gate="ice",ground=None)
v1,v2=L.near(loop,28,6),L.near(loop,22,-14); L.path("cglsc*cgc",[(36.5,3),(38,-6),(32,-15)],frm=v1,to=v2)
for i in ice: L.sp[i]["y"]=2.0; L.items[f"floe{i}"]=at("IceFloe",*L.at(i),i*1.3,1.86,gap=0)
L.sp[ice[0]]["shore"]=1
L.k["special"]["shore"]=a
L.items.update(tree=at("HolidayTree",-13.5,1.5,0,2.75,gap=4),isle=at("SnowIsle",-13.5,1.5,0,1.5,gap=4),isle2=at("SnowIsle",15,-1,0,1.5,gap=4),hut=at("Cottage",15,-1,-.6,2.75,gap=4),h1=at("Cottage",40,-14,-1.9,gap=5),h2=at("BlueCottage",42.5,-5,-1.6,gap=5),h3=at("Cottage",42,4,-1.2,gap=5),stall=at("MarketStall",32.5,-4,1.5,gap=2),fire=at("Campfire",32,-9,gap=1.5),
 huts=F("BlueCottage",4,41,45,gap=6),p=I("FrostPine",70,38,62,gap=2.4),g=F("GiftBox",9,37,39,gap=1.4),lamps=F("SpiritPost",14,34.5,35.5,gap=1.2),stones=I("FrostBoulder",14,36,60))

# ---- 2. An autumn valley. Two walks, one river, one small ferry
V=Board("FerryValley","Ferry Valley","Two golden shores and one small ferry.",["The ferry waits on one shore. Whoever steps in takes it to the other.","At the start of every round it crosses by itself. The bridges are always open."],is_=["Autumn"],
 special={"kind":"ferry","west":"west","east":"east"},terrain={"water":.25,"grass":.5,"sea":"#3f93a8","path":"#a08a3a"},sky={"top":"#6a9ccb","edge":"#ffd08a","sun":"#ffc67a","power":3.4,"fill":1.4,"motes":"leaves"})
V.flat([(1,-60),(-2,-30),(1.5,-12),(-1,4),(2,20),(-1,36),(2,62)],3,3.2,-1.6)
w=V.path("hcc*tcgc.lcct?csccm*cdc.tcwcg",ellipse(13.5,20,-20.5,0),True); e=V.path("cctc*c.gclcscc?tcc*dcmc.cwct*",ellipse(13.5,20.5,20.5,0,back=True),True)
n1,n2=V.near(w,-13,-17.5),V.near(e,13,-17.5); V.path("c*tgcc.",[(-6,-22),(6,-22)],frm=n1,to=n2,ground=1.5); s1,s2=V.near(e,13,17.5),V.near(w,-13,17.5); V.path("cg*tcl.",[(6,22.5),(-6,22.5)],frm=s1,to=s2,ground=1.5)
fw,fe=V.near(w,-7.1,0),V.near(e,7.1,0); V.edge(fw,fe,"west"); V.edge(fe,fw,"east"); V.k["special"].update(dock=[fw,fe])
for i,q in enumerate(V.sp): # the river runs on under both bridges
    if abs(q["x"])<5: V.flat([(q["x"]*.78-.1,q["z"]),(q["x"]*.78+.1,q["z"])],2.1,.4,-1.6); q["y"]=3.2; V.items[f"deck{i}"]=at("BridgeDeck",q["x"],q["z"],0,3.05,gap=0)
V.items.update(ferry=at("FerryBoat",-3.2,V.at(fw)[1],1.57,0,gap=0),oak=at("Oak",-20.5,0,gap=5),fire=at("Campfire",-17,6,gap=2),h1=at("Cottage",-24,-6,.6,gap=4),h2=at("BlueCottage",21,-5,-.5,gap=4),stall=at("MarketStall",20,6,2.6,gap=2),well=at("Well",26,1,gap=2),
 m1=I("Maple",50,38,64,gap=2.6),m2=I("Birch",34,38,62,gap=2.4),m3=F("Maple",3,6,7,gap=3),rocks=I("Boulder",22,36,60),ferns=I("Fern",50,5,46,gap=.7),d=I("Daisy",120,4,46,gap=.3),sh=I("Mushroom",30,4,44,gap=.5),deer=I("Deer",4,40,52),hay=F("LeafPile",6,37,40,gap=2))

# ---- 3. A night marsh. Three paths, and light for only two of them
M=Board("LanternMarsh","Lantern Marsh","Dark water, three paths, and not enough light.",["Fireflies light two of the three paths. A dark path is closed.","At the start of every round the fireflies move to other paths."],is_=["NightTime"],
 special={"kind":"lights","gates":["north","middle","south"]},terrain={"water":.55,"home":-1.2,"bumps":1.2,"grass":.12,"sea":"#25506a","low":"#3f6a4a","high":"#6f8f5a","path":"#7d7a58"},sky={"top":"#16245a","edge":"#5a78b0","sun":"#c0d2ff","power":2.1,"fill":2.1,"stars":1,"motes":"fireflies"})
back=M.path("hcgtc*csclcc.wcmcdc*c?cg.",[(24,-3),(28,5),(26,16),(16,23),(4,20.5),(-6,20.5),(-17,23),(-26,16),(-28,5),(-24,-3)])
R0,L0=back[0],back[-1]
for g,pts,s in (("north",[(-20,-13),(-8,-22),(8,-22),(20,-13)],"cg*cdc?cltcw*ccgc"),("middle",[(-13,-5),(-4,-10),(5,-7),(14,-4)],"ct*tctcg*tcct"),("south",[(-15,4.5),(-6,8.5),(6,9.5),(15,6)],"scc*cmclc?gcc")): M.path(s,pts,frm=L0,to=R0,group=g,gate=g)
i1,i2=M.near(back,17,22.5),M.near(back,-15,22.5); M.path("*gctclsdcc*",[(15,30),(5,34),(-6,34),(-15,30)],frm=i1,to=i2)
M.items.update(lt=at("LanternTree",0,-15.6,gap=3),frog=at("MarshFrog",22.5,-9.5,-.6,gap=2),stall=at("MarketStall",0,27.3,0,gap=2),
 lil=I("LeafPad",26,6,44,wet=True,gap=2.4),lot=I("LilyPad",0,6,44),t1=I("SkyTree",0,40,60),o=I("Birch",34,40,60,gap=2.6),f=I("Fern",60,4,44,gap=.7),sh=I("Mushroom",40,4,44,gap=.5),mono=F("Monolith",3,41,46,gap=5),ff=I("Firefly",12,6,36))
M.flat([(0,-15.6)],2.6,2.5,1.2); M.flat([(0,27.3)],2.4,2,1.2); M.flat([(22.5,-9.5)],1.6,1.6,1.2)

# ---- 4. A high canopy. Bean stalks go up and down in turn, and the wind has opinions
C=Board("WindyCanopy","Windy Canopy","A forest floor, a walk in the tree tops, and bean stalks between them.",["In one round the bean stalks carry you up. In the next they carry you down.","At the start of every round wind pushes foxes on the feather bridges two spaces on."],is_=["SpringTime"],
 special={"kind":"wind","up":"up","down":"down","push":2},terrain={"water":-3,"grass":.7,"path":"#86bf4a"},sky={"top":"#4f9ad8","edge":"#cfeaff","sun":"#fff0cc","power":3.2,"fill":1.6,"clouds":1,"motes":"pollen"})
g=C.path("hc.cctg*cclcsc.mcc*cdtc.wcgc?ctc*slcc.tc*cgcw",ellipse(32,23.5),True); H=8.5
hi=C.path("ccg*cdcc?*wtccs*clcg*tcw",ellipse(16.5,11.5),True,lift=H,ground=None)
up1,up2=C.near(g,-32,0),C.near(g,6,23); hu1,hu2=C.near(hi,-16.5,0),C.near(hi,4,11); C.edge(up1,hu1,"up"); C.edge(up2,hu2,"up")
d1,d2=C.near(hi,16.5,0),C.near(hi,-3,-11.3); gd1,gd2=C.near(g,32,0),C.near(g,-5,-23.3); C.edge(d1,gd1,"down"); C.edge(d2,gd2)
C.k["special"].update(lifts=[[up1,hu1],[up2,hu2]],drops=[[d1,gd1]],slide=[d2,gd2]); half=[i for i in hi if C.at(i)[1]<-2 and abs(C.at(i)[0])>3]
for i in half: C.sp[i]["windy"]=1
for i in hi: C.items[f"post{i}"]=at("CanopyPost",*C.at(i),i*.7,0,gap=1)
for k,(p,q) in enumerate(C.k["special"]["lifts"]+C.k["special"]["drops"]):
    (x0,z0),(x1,z1)=C.at(p),C.at(q); f=.62 if k<2 else .38; C.items[f"stalk{k}"]=at("BeanUp" if k<2 else "BeanDown",x0+(x1-x0)*f,z0+(z1-z0)*f,k,0,gap=1.6)
(x0,z0),(x1,z1)=C.at(d2),C.at(gd2); C.items["slide"]=at("LeafSlide",(x0+x1)/2,(z0+z1)/2,math.atan2(-(x1-x0),-(z1-z0)),0,gap=2)
C.items.update(big=at("GreatTrunk",0,0,0,0,gap=6),stall=at("MarketStall",24,8,-1,gap=2),h=at("Cottage",-23,9.5,.9,gap=3.5),t1=I("CherryTree",20,40,60,gap=2.8),t2=I("Oak",40,40,64,gap=2.8),t3=I("SkyTree",6,60,74,gap=6),f=I("Fern",60,5,46,gap=.7),d=I("Daisy",140,5,46,gap=.3),bl=I("Bluebell",90,5,46,gap=.3),r=I("Rabbit",5,20,46),sw=I("Swallow",10))

BOARDS=[L,V,M,C]
for q in BOARDS: q.check()
json.dump({q.id:q.data() for q in BOARDS},open(OUT('core/boards.json'),'w'),separators=(',',':')); 

# ---- how things look
T={"Board":{"is":"Place","abstract":True,"about":"A party board: a graph of spaces.","needs":["Relief"]}}
def kind(n,parts,about,is_="Structure",look=None,base="Shape",**k): T[n+"Shape"]=S(parts,base); T[n]={"is":is_,"about":about,"links":{"looks_like":[n+"Shape"]},**({"set":{"Look":look}} if look else {}),**k}
M_=lambda c,m,g=0:{"is":"Material","set":{"Paint":dict(color=c,mix=m,**({"glow":g} if g else {}))}}
T.update(SpotPaint=M_("#ffe7a3","#fff6d8",.25),LuckPaint=M_("#3fae5a","#8fe07a",.1),DuelPaint=M_("#e0563a","#ff9a6a",.1),ShopPaint=M_("#2f8fd0","#8fd0ff",.1),WarpPaint=M_("#8a4fd8","#d0a0ff",.35),MudPaint=M_("#6b4a2e","#8a6540"),ThornPaint=M_("#b0304a","#e0607a"),GiftPaint=M_("#f08ab8","#ffd0e4",.1),CoinPaint=M_("#f2b52e","#ffe08a",.15),QuietPaint=M_("#e9efe9","#ffffff"),HomePaint=M_("#ff9d3c","#ffd08a",.3),StonePaint=M_("#6f7f86","#9fb0b4"),ArrowPaint=M_("#fff4dd","#ffffff",.2),IcePaint=M_("#a8e0f4","#e6fbff",.18),BeanPaint=M_("#4fa03a","#9fd860"),StripePaint=M_("#d8452e","#ff7a5a"),HoneyPaint=M_("#f0a020","#ffd25a",.35),SignPaint=M_("#fff4dd","#ffe0a0"))
for k,m,x in (("home","HomePaint",{"r":b("cone",[0,.75,0],[.55,.45,.55],"StripePaint",seg=4),"w":b("box",[0,.4,0],[.62,.4,.62],"Cream")}),("plain","QuietPaint",{}),("spot","SpotPaint",{"s":b("cone",[.62,.34,0],[.2,.42,.05],"StarStuff",turn=[0,0,-1.571],seg=4,ring={"n":5,"r":0})}),
 ("coin","CoinPaint",{"c":b("tube",[0,.36,0],[.55,.12,.55],"Gold",seg=16),"i":b("tube",[0,.43,0],[.38,.04,.38],"CoinPaint",seg=16)}),("thorn","ThornPaint",{"c":b("cone",[0,.5,0],[.13,.55,.13],"Char",ring={"n":6,"r":.5}),"d":b("cone",[0,.55,0],[.16,.7,.16],"Char")}),
 ("gift","GiftPaint",{"c":b("box",[0,.6,0],[.7,.56,.7],"BlueCloth"),"d":b("box",[0,.6,0],[.74,.6,.16],"Gold"),"e":b("box",[0,.6,0],[.16,.6,.74],"Gold")}),("luck","LuckPaint",{"c":b("ball",[.36,.36,0],[.34,.09,.34],"SeedGlass",ring={"n":4,"r":0}),"m":b("ball",[0,.4,0],[.16,.1,.16],"Cream")}),
 ("duel","DuelPaint",{"x":b("box",[0,.42,0],[1.3,.14,.2],"Cream",turn=[0,.785,0]),"y":b("box",[0,.45,0],[1.3,.14,.2],"Cream",turn=[0,-.785,0])}),("shop","ShopPaint",{"b":b("ball",[0,.55,0],[.42,.38,.42],"Straw"),"n":b("tube",[0,.95,0],[.16,.16,.16],"Straw",top=1.5),"k":b("ring",[0,.86,0],[.18,.18,.18],"StripePaint",turn=[1.571,0,0])}),
 ("warp","WarpPaint",{"r":b("ring",[0,.42,0],[.85,.85,.85],"TorusGlow",turn=[1.571,0,0]),"q":b("ring",[0,.5,0],[.45,.45,.45],"Moonlight",turn=[1.571,0,0])}),("mud","MudPaint",{"p":b("ball",[.3,.32,.1],[.5,.08,.42],"MudPaint"),"q":b("ball",[-.35,.34,-.2],[.42,.1,.36],"Bark"),"r":b("ball",[0,.36,.5],[.2,.12,.2],"MudPaint")})):
    kind("Space"+k.title(),{"disc":b("tube",[0,.12,0],[1.5,.24,1.5],"StonePaint",seg=20),"top":b("tube",[0,.27,0],[1.32,.07,1.32],m,seg=20),**x},"A space on a party board.")
kind("PathArrow",{"a":b("box",[-.17,.16,.05],[.16,.1,.62],"ArrowPaint",turn=[0,-.62,0]),"b":b("box",[.17,.16,.05],[.16,.1,.62],"ArrowPaint",turn=[0,.62,0])},"It shows the way.",look={"size":.85})
star={"a":b("cone",[0,.62,0],[.36,.95,.24],"StarStuff",seg=4),"m":b("ball",[0,0,0],[.5,.5,.26],"StarStuff")}
for k in range(1,5):
    a=k/5*2*math.pi; star["p"+str(k)]=b("cone",[round(-math.sin(a)*.62,3),round(math.cos(a)*.62,3),0],[.36,.95,.24],"StarStuff",turn=[0,0,round(a,3)],seg=4)
kind("GreatStar",star,"Everybody wants it.",["Structure","Glowing"],{"size":1.25,"glow":2.2,"halo":"#ffe08a"})
kind("HoneyPatch",{"a":b("ball",[0,.34,0],[1.15,.1,1],"HoneyPaint"),"b":b("ball",[.7,.33,.5],[.45,.09,.4],"HoneyPaint"),"c":b("ball",[-.6,.4,-.3],[.3,.16,.3],"HoneyPaint")},"Somebody left this here on purpose.")
kind("IceFloe",{"a":b("ball",[0,0,0],[3.1,.2,2.8],"IcePaint",jag=.1),"b":b("ball",[1.2,.02,.9],[1.6,.18,1.7],"IcePaint",jag=.1),"c":b("box",[.4,.17,-1.7],[1.5,.03,.05],"Snow",turn=[0,.7,0]),"d":b("box",[-1.7,.16,.3],[1.1,.03,.05],"Snow",turn=[0,-.9,0])},"Thin, clear and creaking.")
kind("SnowIsle",{"a":b("ball",[0,0,0],[5,1.3,4.4],"Snow",jag=.06)},"An island in the ice.",look={"size":1})
kind("MarketStall",{"t":b("box",[0,.55,0],[2.2,.9,1],"Wood"),"p":b("tube",[1,1.2,.5],[.07,2.2,.07],"Bark"),"q":b("tube",[-1,1.2,.5],[.07,2.2,.07],"Bark"),"r1":b("box",[-.88,2.3,.2],[.44,.1,1.8],"StripePaint",turn=[.25,0,0]),"r2":b("box",[-.44,2.3,.2],[.44,.1,1.8],"Cream",turn=[.25,0,0]),"r3":b("box",[0,2.3,.2],[.44,.1,1.8],"StripePaint",turn=[.25,0,0]),"r4":b("box",[.44,2.3,.2],[.44,.1,1.8],"Cream",turn=[.25,0,0]),"r5":b("box",[.88,2.3,.2],[.44,.1,1.8],"StripePaint",turn=[.25,0,0]),"g":b("ball",[-.6,1.15,0],[.22,.22,.22],"SeedGlass"),"h":b("ball",[0,1.12,.1],[.2,.2,.2],"RedPetal"),"i":b("box",[.6,1.15,0],[.34,.34,.34],"BlueCloth")},"Berries, bags and good advice.",look={"size":1.2})
kind("FerryBoat",{"h":b("box",[0,.3,0],[1.7,.5,3],"Wood"),"f":b("cone",[0,.3,-1.95],[.85,1,.35],"Wood",turn=[-1.571,0,0],seg=4),"r":b("box",[.8,.65,0],[.12,.3,3],"RedBark"),"l":b("box",[-.8,.65,0],[.12,.3,3],"RedBark"),"m":b("tube",[0,1.5,.9],[.07,2.4,.07],"Bark"),"s":b("ball",[0,2.7,.9],[.24,.3,.24],"LampGlass"),"d":b("box",[0,.5,0],[1.5,.1,2.8],"Straw")},"It has never once been on time.",look={"size":1.15})
kind("BridgeDeck",{"d":b("box",[0,0,0],[3.75,.24,3.6],"Wood"),"a":b("box",[0,.55,1.75],[3.75,.14,.14],"RedBark"),"b":b("box",[0,.55,-1.75],[3.75,.14,.14],"RedBark"),"p":b("box",[1.7,-.6,1.75],[.24,2.6,.24],"Bark"),"q":b("box",[1.7,-.6,-1.75],[.24,2.6,.24],"Bark"),"r":b("box",[-1.7,-.6,1.75],[.24,2.6,.24],"Bark"),"s":b("box",[-1.7,-.6,-1.75],[.24,2.6,.24],"Bark")},"Good solid planks.")
kind("CanopyPost",{"t":b("tube",[0,4.2,0],[.34,8.4,.34],"Bark",top=.7),"l":b("ball",[0,8.15,0],[1.95,.42,1.95],"Leaf",jag=.12),"m":b("ball",[.9,7.75,.6],[1,.4,1],"BeanPaint",jag=.12),"r":b("cone",[.3,.3,0],[.3,.7,.3],"Bark",ring={"n":4,"r":.25})},"A tall tree with a flat hat.")
bean={"t":b("tube",[0,4.4,0],[.24,8.8,.24],"BeanPaint",top=.6),"b":b("ball",[0,.2,0],[1.3,.25,1.3],"BeanPaint",jag=.15),"c":b("ball",[0,8.8,0],[1.2,.22,1.2],"BeanPaint",jag=.15)}
for k in range(7): a=k*2.4; bean["l"+str(k)]=b("ball",[round(math.cos(a)*.75,2),1.2+k*1.1,round(math.sin(a)*.75,2)],[.62,.1,.36],"Leaf" if k%2 else "BeanPaint",turn=[0,round(-a,2),.3])
kind("BeanUp",bean,"It goes up."); kind("BeanDown",{"f":b("ball",[0,9.1,0],[.5,.5,.5],"RedPetal")},"It goes down.",base="BeanUpShape")
kind("LeafSlide",{"a":b("ball",[0,4.7,0],[1.1,.16,8],"BeanPaint",turn=[-.62,0,0]),"b":b("ball",[0,4.85,0],[.12,.14,7.8],"Leaf",turn=[-.62,0,0])},"One big leaf. Always open, always down.")
kind("GreatTrunk",{"t":b("tube",[0,5.5,0],[2.4,11,2.4],"Bark",top=.6,seg=10),"r":b("cone",[2,.8,0],[1.1,2,.9],"Bark",ring={"n":6,"r":.4}),"l":b("ball",[0,11.4,0],[4.4,1.7,4.4],"Leaf",jag=.14),"m":b("ball",[1.2,12.8,.6],[2.8,1.4,2.8],"BeanPaint",jag=.14),"d":b("box",[0,1.1,2.35],[1,1.7,.3],"RedBark")},"It was here first.")
T["SpiritPostLit"]={"is":["SpiritPost"],"about":"A lamp the fireflies visit."}
# lamps along the three marsh paths. The game switches them
for g in ("north","middle","south"):
    ids=[i for i,q in enumerate(M.sp) if q.get("g")==g]
    for k in ids[::2]:
        x,z=M.at(k); n=M.at(M.sp[k]["next"][0]); dx,dz=n[0]-x,n[1]-z; d=math.hypot(dx,dz); M.items[f"lamp_{g}_{k}"]=at("SpiritPostLit",x+dz/d*2.05,z-dx/d*2.05,0,0,gap=.5)
T.update({q.id:q.place() for q in BOARDS})
K={"Relief":{"about":"Flat ways, lakes and rivers cut into the ground","fields":{"list":{"type":"map","default":{}}}}}
json.dump({"id":"party","version":"1.0.0","title":"Party boards","about":"Four boards and all their spaces.","needs":["basin"],"components":K,"types":T},open(OUT('src/packs/party.json'),'w'),indent=1,ensure_ascii=False)
for q in BOARDS:
    c={}; [c.__setitem__(s["k"],c.get(s["k"],0)+1) for s in q.sp]; print(q.id,len(q.sp),'spaces',sum(len(s["next"])>1 for s in q.sp),'junctions',c)
