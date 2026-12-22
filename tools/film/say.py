"""Records the lines of tools/film/lines.json on the CPU with the game's own voices. say.py OUT_FOLDER (needs the python with kokoro_onnx)"""
import json,os,sys,hashlib,numpy as np,soundfile as sf
R=os.path.dirname(os.path.abspath(__file__)); O=sys.argv[1]; os.makedirs(O,exist_ok=True)
V=dict(Narrator=('bf_emma',.92),Rowan=('bm_lewis',.95),Lark=('af_heart',.92),Host=('bm_fable',1.0)); from kokoro_onnx import Kokoro
h=os.path.expanduser('~/.cache/hyperframes/tts/'); K=Kokoro(h+'models/kokoro-v1.0.onnx',h+'voices/voices-v1.0.bin'); T={}
for film,L in json.load(open(R+'/lines.json')).items():
    for i,who,text in L:
        v,sp=V[who]; k=hashlib.sha1(f'{v}{sp}{text}'.encode()).hexdigest()[:10]; f=f'{O}/{k}.wav'
        if not os.path.exists(f):
            x,sr=K.create(text,voice=v,speed=sp,lang='en-gb' if v[0]=='b' else 'en-us'); g=np.flatnonzero(np.abs(x)>.012); x=x[max(0,g[0]-600):g[-1]+2400]; sf.write(f,x/np.abs(x).max()*.8,sr)
        n=sf.info(f); T.setdefault(film,{})[i]=dict(file=f,secs=round(n.duration,2),text=text,who=who)
    print(film,round(sum(q['secs'] for q in T[film].values()),1),'s',flush=True)
json.dump(T,open(O+'/index.json','w'),indent=1)
