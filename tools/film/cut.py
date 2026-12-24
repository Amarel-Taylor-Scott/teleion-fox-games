"""Cuts the shots of a plan into one film: words on the picture, soft or hard cuts, voice, music, sound.
cut.py PLAN.json SHOTS_DIR OUT.mp4 [--fade SECONDS] [--music FILE[,FILE..]] [--from SECONDS] [--voice index.json] [--film name] [--score]"""
import sys,json,os,subprocess,argparse,wave
import numpy as np, wavio as sf
from scipy.signal import resample_poly,butter,sosfilt
from PIL import Image
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser(); [a.add_argument(x) for x in('plan','dir','out')]; import time; t00=time.time(); a.add_argument('--fade',type=float,default=0); a.add_argument('--music',default=''); a.add_argument('--from',dest='frm',type=float,default=0); a.add_argument('--voice'); a.add_argument('--film',default=''); a.add_argument('--score',action='store_true'); a.add_argument('--level',type=float,default=-16); a=a.parse_args()
P=json.load(open(a.plan)); S=P['shots']; W,H=P['size']; FPS=30; SR=48000; tmp=a.dir+'/cut'; os.makedirs(tmp,exist_ok=True); up=H>W; VO=json.load(open(a.voice))[a.film] if a.film else {}
R=os.path.dirname(os.path.abspath(__file__)); FONT='file://'+os.path.expanduser('~/fox-fi/stories/fonts/')
n=[round(s['secs']*FPS) for s in S]; F=round(a.fade*FPS); at=[]; t=0
for k in n: at.append(t); t+=k-F
total=t+F; T=total/FPS
# ---- words, drawn by the browser on clear pictures: [file, first picture, last picture]
CSS=f"@font-face{{font-family:N;src:url({FONT}nunito.woff2);font-weight:200 1000}}@font-face{{font-family:P;src:url({FONT}pacifico.woff2)}}*{{margin:0;box-sizing:border-box}}body{{width:{W}px;height:{H}px;font-family:N;color:#fff8e6;position:relative;background:none;text-align:center;text-wrap:balance}}.sub{{position:absolute;left:{'7%' if up else '14%'};right:{'7%' if up else '14%'};bottom:{'23%' if up else '6.5%'};font-weight:800;font-size:{58 if up else 40}px;line-height:1.28;text-shadow:0 2px 3px #0008,0 0 18px #000a,0 0 5px #0009}}.big{{position:absolute;left:5%;right:5%;top:{'16%' if up else '9%'};text-shadow:0 3px 5px #0009,0 0 34px #000b,0 0 8px #0007}}.big b{{display:block;font:400 {112 if up else 92}px/1.2 P}}.big i{{display:block;font:800 {56 if up else 40}px/1.3 N;margin-top:12px}}.title{{position:absolute;inset:0;display:grid;place-content:center;font:400 {120 if up else 128}px/1.15 P;padding:0 6%;text-shadow:0 4px 8px #000a,0 0 60px #000c}}.end{{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:{38 if up else 28}px;background:#0b211dc4;padding:0 8%}}.end b{{font:400 {88 if up else 78}px/1.2 P}}.end i{{font:900 {64 if up else 56}px/1 N;background:#ffa03f;color:#2b1505;border-radius:22px;padding:24px 38px 28px}}.end small{{font:800 {44 if up else 34}px/1.3 N;color:#cfe3d6}}"
if P.get('words'): CSS+=f".big{{{{top:{P['words']}!important;bottom:auto!important}}}}".replace('{{','{').replace('}}','}') # a plan may say where its words stand, so that they never cover the game
C=[]; BOX=[]
def split(x):
    parts=[]; w=x.split(' '); cur=''
    for q in w:
        cur=(cur+' '+q).strip()
        if q[-1] in '.?!' and len(cur)>16 or (q[-1]==',' and len(cur)>34) or len(cur)>58: parts.append(cur); cur=''
    if cur: parts=parts+[cur] if len(cur)>14 or not parts else parts[:-1]+[parts[-1]+' '+cur]
    return parts
voice=[]
for i,s in enumerate(S):
    b=at[i]; e=b+n[i]
    for ln,o in s.get('vo',[]):
        q=VO[ln]; t0=b/FPS+o; voice.append((t0,q['file'])); L=split(q['text']); tot=sum(len(x)+4 for x in L); c=t0
        for x in L: d=q['secs']*(len(x)+4)/tot; C.append((f'<div class=sub>{x}</div>',round(c*FPS),round((c+d+(.25 if x is L[-1] else 0))*FPS),3)); c+=d
    if s.get('say'): C.append((f"<div class=big><b>{s['say']}</b><i>{s.get('small','')}</i></div>",b+6,min(e-4,b+round(s.get('hold',99)*FPS)),8))
    for t0,t1,x,y in s.get('says',[]): C.append((f'<div class=big><b>{x}</b><i>{y}</i></div>',b+round(t0*FPS),b+round(t1*FPS),3 if t1-t0<3 else 20))
    if s.get('title'): C.append((f"<div class=title>{s['title']}</div>",b+18,b+round(3.8*FPS),16))
    if s.get('end'): z=s['end']; C.append((f"<div class=end><b>{z[0]}</b><i>{z[1]}</i><small>{z[2]}</small></div>",b+round((s['vo'][0][1]+VO[s['vo'][0][0]]['secs']+.1)*FPS) if s.get('vo') else b+8,total+30,10))
with sync_playwright() as p:
    B=p.chromium.launch(); g=B.new_page(viewport={'width':W,'height':H}); open(tmp+'/w.html','w').write(f'<meta charset=utf8><style>{CSS}</style><body></body>'); g.goto('file://'+os.path.abspath(tmp)+'/w.html')
    for i,(h,*_) in enumerate(C): g.evaluate("h=>{document.body.innerHTML=h;return document.fonts.ready}",h); g.wait_for_timeout(60 if i else 400); g.screenshot(path=f'{tmp}/w{i:02d}.png',omit_background=True); im=Image.open(f'{tmp}/w{i:02d}.png'); q=im.getbbox() or (0,0,2,2); im.crop(q).save(f'{tmp}/w{i:02d}.png'); BOX.append(q[:2]) # only the part with words is laid over the film
    B.close()
# ---- sound
N=round(T*SR); mix=np.zeros((N,2))
def load(f,most=1e9):
    x,sr=sf.read(f,always_2d=True); x=x[:int(min(most*sr,len(x)))]; x=x if x.shape[1]==2 else np.repeat(x,2,1); return x if sr==SR else resample_poly(x,SR//np.gcd(sr,SR),sr//np.gcd(sr,SR),axis=0)
def put(x,t,g=1): i=max(0,round(t*SR)); k=min(len(x),N-i); mix[i:i+k]+=x[:k]*g if k>0 else 0
duck=np.ones(N)
for t0,f in voice:
    x=sf.secs(f); i,j=round((t0-.25)*SR),round((t0+x+.35)*SR); duck[max(0,i):j]=.36
sos=butter(1,2.2/(SR/2),output='sos'); duck=np.clip(sosfilt(sos,duck-1)+1,.3,1)
if a.score:
    subprocess.run([sys.executable,R+'/score.py',a.plan,tmp+'/score.wav'],check=True); put(load(tmp+'/score.wav'),0)
elif a.music:
    t=0; M=a.music.split(','); x4=4.0
    for k,f in enumerate(M):
        if f.endswith('.mp3'): subprocess.run(['ffmpeg','-v','error','-y','-i',f,tmp+'/m.wav'],check=True); f=tmp+'/m.wav'
        x=load(f,T+a.frm+9)
        if k==0: x=x[round(a.frm*SR):]; r=round(.5*SR); x[:r]*=np.linspace(0,1,r)[:,None]
        put(x,t); t+=len(x)/SR-x4
        if t>T: break
    assert t+x4>=T-1,('the music is too short',t,T)
mix*=(duck[:,None] if voice else 1)*(1 if voice else 1); e=round(min(5 if T>200 else 1.6,T/4)*SR); mix[-e:]*=(np.linspace(1,0,e)**1.4)[:,None]
if voice and np.abs(mix).max()>0: mix*=.5/np.sqrt((mix**2).mean())*.13
for t0,f in voice: x=load(f); put(x/np.sqrt((x[np.abs(x[:,0])>.02]**2).mean())*.115,t0)
sf.write(tmp+'/mix.wav',np.tanh(mix*1.05)/1.05,SR)
# ---- join, words and sound in one pass
c=['ffmpeg','-v','error','-y','-filter_complex_threads','4']; K=len(S); v=''
for q in S: c+=['-threads','1','-i',f"{a.dir}/{q['id']}.mp4"]
c+=['-i',tmp+'/mix.wav']
for k,(h,b0,b1,fd) in enumerate(C): b1=min(b1,total); c+=['-loop','1','-framerate','30','-t',f'{(b1-b0)/FPS:.3f}','-i',f'{tmp}/w{k:02d}.png']
for i in range(K): v+=f'[{i}:v]trim=end_frame={n[i]},setpts=N/30/TB,fps=30,settb=1/30[p{i}];'
if F:
    last='[p0]'
    for i in range(1,K): v+=f"{last}[p{i}]xfade=transition=fade:duration={a.fade}:offset={at[i]/FPS:.4f}[x{i}];"; last=f'[x{i}]'
else: v+=''.join(f'[p{i}]' for i in range(K))+f'concat=n={K}:v=1:a=0[x];'; last='[x]'
for k,(h,b0,b1,fd) in enumerate(C):
    b1=min(b1,total); d=(b1-b0)/FPS; out='' if b1>=total else f',fade=out:st={d-fd/FPS:.3f}:d={fd/FPS:.3f}:alpha=1'
    v+=f"[{K+1+k}:v]format=rgba,fade=in:st=0:d={fd/FPS:.3f}:alpha=1{out},setpts=PTS+{b0/FPS:.4f}/TB[c{k}];{last}[c{k}]overlay={BOX[k][0]}:{BOX[k][1]}:eof_action=pass:enable='between(t,{b0/FPS:.3f},{b1/FPS:.3f})'[y{k}];"; last=f'[y{k}]'
v+=f"{last}{'fade=in:d=0.5,' if T>=30 else ''}fade=out:st={T-1.1:.2f}:d=1.1,format=yuv420p[v];[{K}:a]loudnorm=I={a.level}:TP=-1.5:LRA=11,aresample=48000[a]"
c+=['-filter_complex',v,'-map','[v]','-map','[a]','-r','30','-c:v','libx264','-preset','veryfast' if T>200 else 'fast','-crf',str(20 if T>200 else 18),'-threads','8','-c:a','aac','-b:a','192k','-movflags','+faststart','-f','mp4',a.out+'.part']; subprocess.run(c,check=True); os.replace(a.out+'.part',a.out)
e=subprocess.run(['ffmpeg','-v','error','-i',a.out,'-f','null','-'],capture_output=True,text=True).stderr.strip(); d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',a.out]))
print(a.out,round(d,1),'s, planned',round(T,1),round(os.path.getsize(a.out)/1e6,1),'MB',round(time.time()-t00),'s of work','reads clean' if not e else 'BROKEN '+e[:300]); sys.exit(1 if e or abs(d-T)>.3 else 0)
