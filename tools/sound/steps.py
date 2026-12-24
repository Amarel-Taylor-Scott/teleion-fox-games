"""Real steps for the games, out of free recordings. steps.py WORK_DIR   Every page is asked for its licence first: without CC0 nothing is taken.
Single steps are cut out where they begin, the five clearest of each ground go one after the other into src/sound/steps/GROUND.mp3, half a second each. Where they come from stands in src/sound/steps/SOURCES.json"""
import datetime,hashlib,html,json,os,re,subprocess,sys,numpy as np
H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/sound/steps'); S=sys.argv[1]; os.makedirs(S,exist_ok=True); SR=48000; N=5; L=.5
P={'grass':['steps-in-the-short-grass-s0854','steps-in-the-grass-quick-s1254'],'leaves':['feet-in-leaves-s0137'],'snow':['steps-in-the-snow-3-s3363'],'mud':['steps-in-the-mud-s0495'],'water':['shoes-in-the-water-s0690'],'wood':['footsteps-shoe-on-parquet-s0376'],'stone':['footsteps-shoe-on-concrete-s0514'],'gravel':['footsteps-on-gravels-4-s3216']}
curl=lambda u,o=None:subprocess.run(['curl','-sfL','--max-time','50','--retry','2','-A','Mozilla/5.0',*(['-o',o] if o else []),u],capture_output=True)
def fetch(p):
    f=f'{S}/{p}.audio'; h=curl(f'https://bigsoundbank.com/{p}.html').stdout.decode('utf8','ignore'); ok=re.search(r'CC0 \(public domain\)[^<]{0,40}',h); n=re.search(r's(\d{4})$',p)[1]
    if not ok: print(p,'does not say CC0, left out'); return None
    if not os.path.exists(f):
        for k in('flac','ogg','mp3'):
            if curl(f'https://bigsoundbank.com/UPLOAD/{k}/{n}.{k}',f).returncode==0 and os.path.getsize(f)>3000: break
        else: print(p,'no file'); return None
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-t','120','-ac','1','-ar',str(SR),'-af','highpass=f=55','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
    return x,dict(page=f'https://bigsoundbank.com/{p}.html',licence=html.unescape(ok[0]).strip(),sha256=hashlib.sha256(open(f,'rb').read()).hexdigest(),taken=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d'))
def cut(x):
    """where a step begins: loud after quiet. The clearest ones are far above what lies before them"""
    h=240; e=np.sqrt((x[:len(x)//h*h].reshape(-1,h)**2).mean(1))+1e-7; s=np.convolve(e,np.ones(3)/3,'same'); C=[]
    for i in range(30,len(s)-110):
        w=s[i:i+12].max()
        if s[i]>.25*w and w==s[max(0,i-24):i+40].max(): C.append((w/np.median(s[max(0,i-28):i-3]),i,w))
    C.sort(reverse=True); M=np.median([c[2] for c in C[:30]]) if C else 0; out=[]
    for q,i,w in C:
        if len(out)<N and .45*M<w<2.2*M and all(abs(i-j)>90 for _,j,_ in out): out.append((q,i,w))
    R=[]
    for q,i,w in out:
        a=max(0,i*h-int(.035*SR)); y=x[a:a+int(L*SR)].copy(); y=np.pad(y,(0,int(L*SR)-len(y))); n=int(.006*SR); y[:n]*=np.linspace(0,1,n); m=int(.16*SR); y[-m:]*=np.linspace(1,0,m)**1.5; R.append((y/np.abs(y).max()*.8,q))
    return R
src={}
for g,L_ in P.items():
    A=[]
    for p in L_:
        r=fetch(p)
        if r: c=cut(r[0]); A+=[(y,q,p) for y,q in c]; src[p]=r[1]
    A=sorted(A,key=lambda t:-t[1])[:N]
    if len(A)<N: print(g,'only',len(A),'clear steps'); 
    if not A: continue
    y=np.concatenate([A[i%len(A)][0] for i in range(N)]).astype(np.float32); o=f'{H}/{g}.mp3'; subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ar','32000','-b:a','72k',o],input=y.tobytes(),check=True); y.tofile(f'{S}/{g}.f32'); print(g,len(A),'steps',[round(a[1]) for a in A],os.path.getsize(o)//1000,'KB')
json.dump(src,open(f'{H}/SOURCES.json','w'),indent=1)
