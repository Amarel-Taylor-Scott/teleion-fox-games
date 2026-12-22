#!/usr/bin/env python3
"""Records every spoken line with Kokoro (Apache-2.0) on the CPU. Lines live in the packs; a line that did not change is not recorded again.
usage: PYTHON tools/voices.py   (PYTHON needs kokoro_onnx and soundfile)"""
import json,hashlib,os,shutil,subprocess,sys,re
import numpy as np
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); OUT=R+'/src/voice'; os.makedirs(OUT,exist_ok=True)
T=json.load(open(R+'/src/packs/basin.json'))['types']; V=lambda k:T.get(k,{}).get('set',{}).get('Voice',{'voice':'bf_emma','speed':.92})
L=[]; spoken={}
def add(who,text,v):
    if not text: return
    for hero,love in ((('Rowan','Lark'),('Lark','Rowan')) if '{' in text else (('',''),)): L.append((who,text.replace('{hero}',hero).replace('{love}',love),v))
for k,t in T.items():
    s=t.get('set',{}); 
    if 'Shots' in s:
        for x in s['Shots']['list'].values():
            for hero,love in (('Rowan','Lark'),('Lark','Rowan')):
                who={'hero':hero,'love':love}.get(x['who'],x['who']); text=x['say'].replace('{hero}',hero).replace('{love}',love)
                if text: L.append((who,text,V(who))); spoken[f"{who}|{text}"]=None
    if 'Act' in s and s['Act'].get('line'): add(s['Act'].get('name',k),s['Act']['line'],V(k))
    if 'Task' in s:
        for f in('asks','thanks'): add(s['Task'].get('of',''),s['Task'].get(f),V(s['Task'].get('of','')))
    if 'Tale' in s: add('Narrator',s['Tale']['opening'],V('Narrator')); add('Narrator',s['Tale']['ending'],V('Narrator'))
    if 'Effect' in s: add('Narrator',s['Effect'].get('say'),V('Narrator'))
    if 'Lesson' in s:
        for x in s['Lesson']['list'].values(): add('OldCrane',x['say'],V('OldCrane'))
    if 'Note' in s:
        for w in ('Lark','Rowan'): L.append((w,s['Note']['line'],V(w)))
    if 'Secret' in s: add('Narrator',s['Secret']['line'],V('Narrator'))
key=lambda who,text,v:hashlib.sha1(f"{v['voice']}|{v['speed']}|{text}".encode()).hexdigest()[:12]
want={}; index={}
for who,text,v in L: k=key(who,text,v); want[k]=(text,v); index[f'{who}|{text}']=k; index.setdefault(text,k)
todo=[k for k in want if not os.path.exists(f'{OUT}/{k}.mp3')]; print(len(want),'lines,',len(todo),'to record',flush=True)
if todo:
    from kokoro_onnx import Kokoro
    h=os.path.expanduser('~/.cache/hyperframes/tts/'); K=Kokoro(h+'models/kokoro-v1.0.onnx',h+'voices/voices-v1.0.bin')
    for k in todo:
        text,v=want[k]; x,sr=K.create(re.sub('[“”]','',text),voice=v['voice'],speed=v['speed'],lang='en-gb' if v['voice'][0]=='b' else 'en-us')
        x=np.concatenate([np.zeros(int(sr*.05)),x]); pcm=(np.clip(x,-1,1)*32767).astype('<i2').tobytes()
        subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(sr),'-ac','1','-i','pipe:0','-af','loudnorm=I=-18:TP=-2','-ar','24000','-b:a','48k',f'{OUT}/{k}.mp3'],input=pcm,check=True)
for f in os.listdir(OUT):
    if f.endswith('.mp3') and f[:-4] not in want: shutil.move(f'{OUT}/{f}',f'/tmp/old_{f}')
json.dump(index,open(OUT+'/index.json','w'),indent=0,ensure_ascii=False); print('done',sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT))//1000,'KB')
