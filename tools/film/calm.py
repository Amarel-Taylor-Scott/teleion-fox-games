"""Flashing pictures can harm people with light sensitive epilepsy (WCAG 2.3.1: at most 3 flashes in any second).
calm.py see FILM.mp4 ...            the worst second of every film; exit 1 if one flashes too much
calm.py fix IN.mp4 OUT.mp4          softens light and dark only around the seconds that flash, sound untouched
Real faults (a camera through a wall, a white blink) belong in the game or the plan, not here. Look at the picture first."""
import sys,subprocess,os,json
import numpy as np
from PIL import Image
GX,GY,FPS,MAX=16,9,30,3.0; AIM=2.6; NEED=7   # 7 of 144 fields is a twentieth of the picture
def lin(x): return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def small(f): b=subprocess.run(['ffmpeg','-v','error','-threads','2','-i',f,'-vf','fps=30,scale=128:72:flags=area,format=gray','-f','rawvideo','-'],capture_output=True,check=True).stdout; return np.frombuffer(b,np.uint8).reshape(-1,72,128)
def fields(G): return lin(G.reshape(len(G),GY,8,GX,8).mean((2,4)).reshape(len(G),-1)/255.)
def flashes(X):
    """for every picture k: flashes in the second that starts there, in the field that ranks NEED-th"""
    top,low,way,T=X[0].copy(),X[0].copy(),np.zeros(X.shape[1]),np.zeros_like(X)
    for i,x in enumerate(X):
        top,low=np.maximum(top,x),np.minimum(low,x); down=(way>=0)&(top-x>=.1)&(x<.8); up=(way<=0)&(x-low>=.1)&(low<.8)&~down; T[i]=down|up; way=np.where(down,-1,np.where(up,1,way)); low,top=np.where(T[i]>0,x,low),np.where(T[i]>0,x,top)
    C=np.cumsum(np.vstack([np.zeros(X.shape[1]),T]),0); w=min(FPS,len(X)); return np.sort(C[w:]-C[:-w],1)[:,-NEED]/2
def worst(f): r=flashes(fields(small(f))); k=int(r.argmax()); return float(r[k]),k/FPS
def soft(near,n):
    """1 inside the bad seconds, falling to 0 over half a second"""
    w=np.zeros(n)
    for k in near: w[max(0,k-3):k+FPS+3]=1
    e=15; p=np.pad(w,e,mode='edge'); m=np.array([p[i:i+2*e+1].max() for i in range(n)]); m=np.pad(m,e//2,mode='edge'); return np.convolve(m,np.ones(e//2*2+1)/(e//2*2+1),'valid')
def gain(Y,s,way):
    """Y: pictures as small luma 0..1 (n,h,w). Returns what to multiply. way 'tone': toward the calm middle of the picture; 'curve': the same for every point by itself, flatter but without a glow at edges, for strong cases; 'time': toward the light just before and after"""
    from scipy.ndimage import gaussian_filter1d,gaussian_filter
    L=gaussian_filter(Y,(0,3,3),mode='nearest')+.03 if way!='curve' else Y+.03
    M=gaussian_filter1d(L,9,axis=0,mode='nearest') if way=='time' else np.exp(gaussian_filter1d(np.log(L).mean((1,2)),12,mode='nearest'))[:,None,None]
    if way=='curve': gain.mid=M.ravel()
    return np.clip((M/L)**s[:,None,None],.35,2.2)
def fix(a,b,way='curve',show=print):
    G=small(a); n=len(G); r=flashes(fields(G)); S=np.zeros(n); Y=G/255.; g=np.ones_like(Y)
    show('before',round(float(r.max()),1),'at',round(int(r.argmax())/FPS,1),'s')
    for _ in range(40):
        bad=np.nonzero(r>AIM)[0]
        if not len(bad): break
        S=np.minimum(.9,S+.05*soft(bad,n)); g=gain(Y,S,way); r=flashes(fields(np.clip(Y*g,0,1)*255))
    show('softened',round(float((S>.02).mean()*n/FPS),1),'s, strongest',round(float(S.max()),2),'leaves',round(float(r.max()),1))
    V=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height','-of','json',a]))['streams'][0]; W,H=V['width'],V['height']
    rd=subprocess.Popen(['ffmpeg','-v','error','-threads','2','-i',a,'-vf','fps=30,format=yuv420p','-f','rawvideo','-'],stdout=subprocess.PIPE)
    wr=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','yuv420p','-s',f'{W}x{H}','-r','30','-i','-','-i',a,'-map','0:v','-map','1:a?','-c:v','libx264','-preset','fast','-crf','17','-threads','4','-c:a','copy','-movflags','+faststart','-f','mp4',b+'.part'],stdin=subprocess.PIPE)
    for i in range(n):
        q=rd.stdout.read(W*H*3//2)
        if len(q)<W*H*3//2: break
        if S[i]>.004:
            y=np.frombuffer(q,np.uint8).astype(np.float32)
            if way=='curve': m=np.clip((gain.mid[i]/(np.clip((y[:W*H].reshape(H,W)-16)/219,0,1)+.03))**S[i],.35,2.2); k=m[::2,::2].ravel()
            else: m=np.asarray(Image.fromarray(g[i].astype(np.float32)).resize((W,H),Image.BICUBIC)); k=np.asarray(Image.fromarray(g[i].astype(np.float32)).resize((W//2,H//2),Image.BICUBIC)).ravel()
            l=np.clip((y[:W*H].reshape(H,W)-16)*m+16,16,235).ravel(); c=(y[W*H:]-128)*np.tile(np.clip(k,.5,1.5),2)+128; q=(np.concatenate([l,np.clip(c,16,240)])+.5).astype(np.uint8).tobytes()
        wr.stdin.write(q)
    wr.stdin.close(); assert wr.wait()==0; rd.stdout.close(); rd.wait(); os.replace(b+'.part',b); return worst(b)
if __name__=='__main__':
    if len(sys.argv)<3 or sys.argv[1] not in('see','fix'): sys.exit(__doc__)
    if sys.argv[1]=='fix': r,t=fix(sys.argv[2],sys.argv[3],sys.argv[4] if len(sys.argv)>4 else 'curve'); print('now',round(r,1),'at',round(t,1),'s'); sys.exit(r>MAX)
    bad=0
    for f in sys.argv[2:]: r,t=worst(f); print('ok ' if r<=MAX else 'BAD',os.path.basename(f),f'{r:.1f} flashes in one second at {t:.1f} s',flush=True); bad+=r>MAX
    sys.exit(bad>0)
