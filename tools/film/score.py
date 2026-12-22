"""Writes the music of the long trailer from its shot list: quiet, dark, rising, full, still, warm. Our own notes and sounds only. score.py PLAN.json OUT.wav"""
import sys,json,os,numpy as np
sys.argv0=sys.argv[:]; sys.path.insert(0,os.path.expanduser('~/fox-fi/engine')); src=open(os.path.expanduser('~/fox-fi/engine/foxfi.py')).read().rsplit('\nmain()',1)[0]; exec(compile(src,'foxfi','exec')); from scipy.signal import fftconvolve
S=json.load(open(sys.argv[1]))['shots']; at={}; t=0
for s in S: at[s['id']]=t; t+=s['secs']
L=t; n=int((L+3)*SR); r=np.random.default_rng(77); X=np.zeros((n,2)); wet=np.zeros((n,2)); BPM=96; beat=60/BPM; bar=4*beat
# from which shot on: (keys, melody, bass, soft drums, full drums, pad)
PLAN=[('01',(1,.9,.8,.8,0,0)),('03',(.8,.5,0,0,0,.8)),('05',(.25,0,0,0,0,.9)),('07',(.6,0,0,0,0,.7)),('08',(1,.9,.8,.7,0,.8)),('09',(1,.4,1,1,.35,.5)),('14a',(1,.9,1,1,.6,.6)),('16',(.9,.6,.5,.3,0,1)),('18a',(1,.8,1,1,.8,.4)),('19',(.8,.5,1,.8,0,.2)),('20',(1,1,1,1,1,.7)),('22',(1,1,1,1,1,1)),('24',(.7,0,.2,0,0,1)),('25',(1,1,1,1,1,1)),('26',(.2,0,0,0,0,.6)),('28',(.35,0,0,0,0,.4)),('29',(1,1,.7,.5,0,1))]
marks=[(at[k],v) for k,v in PLAN]; lev=lambda t:[v for a,v in marks if a<=t+.05][-1]
dark=[('vi9',),('IVmaj9',),('ii9',),('iii7',)]; warm=[('Imaj9',),('V13',),('vi9',),('IVmaj9',)]; root=2
def put(x,t,g,pan=.5,w=.25):
    i=int(t*SR); 
    if i<0 or i>=n: return
    x=x[:n-i]*g; q=np.stack([x*(1-pan)*1.4,x*pan*1.4],1); X[i:i+len(q)]+=q; wet[i:i+len(q)]+=q*w
kick,snare,hat,rim=[[drum(k,r) for _ in range(4)] for k in('kick','snare','hat','rim')]; M=[0,2,4,7,9]; tune=[(0,4),(1,3),(1.5,2),(2.5,3),(4,4),(5.5,2),(6,1),(8,2),(9,3),(9.5,4),(10.5,5),(12,4),(13.5,3),(14,2)]
b=0
while b*bar<L:
    t0=b*bar; k,m,ba,sd,fd,pd=lev(t0); cold=at['05']<=t0<at['08'] or at['24']<=t0<at['25'] or at['26']<=t0<at['29']; deg,iv=chord((dark if cold else warm)[b%4][0]); base=48+(root+deg)%12; v=[base+i for i in iv]; v=[x-12 if x>70 else x for x in v]
    for p in ([0] if k<.5 else [0,1.5,2.5] if fd or sd>.6 else [0,2]):
        for j,q in enumerate(v[1:]): put(tone('felt',q,1.6,.4,r),t0+p*beat+j*.018,k*.42*(1 if p==0 else .7),.4)
    if pd: [put(tone('pad',q+(12 if not cold else 0),bar+.3,.3,r),t0,pd*.24,.35+.1*j,.6) for j,q in enumerate(v[:4])]
    if ba: lo=26+(root+deg-2)%12; put(tone('bass',lo,1.5*beat,.6,r),t0,ba*.62,.5,0); put(tone('bass',lo+(7 if b%2 else 0),1.1*beat,.5,r),t0+2.5*beat,ba*.5,.5,0)
    for h in range(8):
        lv=lev(t0+h*beat/2)
        if lv[3] and lv[3]>.4: put(hat[r.integers(4)],t0+h*beat/2+(.05*beat if h%2 else 0),lv[3]*(.13 if h%2 else .2),.6,.05)
    for p,x,g in ((0,kick,.75),(2.5,kick,.6),(1,snare,.42),(3,snare,.42)):
        lv=lev(t0+p*beat)
        if lv[3]: put(x[r.integers(4)] if x is kick or lv[4] else rim[r.integers(4)],t0+p*beat,lv[3]*g,.5,.1)
        if lv[4] and x is kick: put(x[0],t0+(p+.75)*beat if p==2.5 else t0+p*beat,lv[4]*.4,.5,.05)
    b+=1
for c in range(int(L/(4*bar))+1):
    for p,d in tune:
        t=c*4*bar+p*beat; g=lev(min(t,L-.1))[1]
        if g: q=root+72+M[d%5]+12*(d//5); put(tone('vibes' if (c%2) else 'rhodes',q,1.4,.4,r),t,g*.4,.6,.5); (lev(min(t,L-.1))[4]>.7) and put(tone('kalimba',q+12,.8,.4,r),t,.25,.35,.5)
# sound for the cuts: a breath of air before a change, a low hit on it, wind on the ice
def air(t,d=.9,g=.16): m=int(d*SR); x=filt(r.normal(0,1,m),[500,5200],'band')*np.linspace(0,1,m)**2.4; put(x,t-d,g,.5,.4)
def hit(t,g=.8): m=int(2.4*SR); q=np.arange(m)/SR; put(np.sin(2*np.pi*(38*q+5*(1-np.exp(-q/.05))))*np.exp(-q/.7),t,g,.5,.3)
for k in('03','08','09','14a','16','18a','20','22','25'): air(at[k])
for k in('05','08','16','25'): hit(at[k])
a,b_=int(at['26']*SR),int(at['29']*SR); w=filt(r.normal(0,1,(b_-a,2)),[180,900],'band',1); lfo=.5+.5*np.sin(np.arange(b_-a)/SR*1.1)[:,None]; w*=lfo*.16; f=int(.8*SR); w[:f]*=np.linspace(0,1,f)[:,None]; w[-f:]*=np.linspace(1,0,f)[:,None]; X[a:b_]+=w
m=int(2.6*SR); ir=filt(r.normal(0,1,(m,2)),[220,4200],'band',1)*np.exp(-np.arange(m)/SR/.6)[:,None]; ir/=np.sqrt((ir**2).sum(0)); X+=fftconvolve(wet,ir,axes=0)[:n]*.7
X=np.tanh(X*(.15/np.sqrt((X**2).mean()))); sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import wavio as sf; sf.write(sys.argv[2],X*.9/np.abs(X).max(),SR); print('score',round(L,1),'s')
