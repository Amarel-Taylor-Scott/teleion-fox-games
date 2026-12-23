"""Auditor: watches finished films without getting tired. film.py FILE.mp4 ...
Black or frozen parts, silence, loudness, peaks, wrong size or length of sound and picture, a first picture that is empty, more than 3 flashes in a second (film/calm.py says how to repair it)."""
import sys,subprocess,re,json,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../film'); from calm import worst
def out(*c): r=subprocess.run(c,capture_output=True,text=True); return r.stdout+r.stderr
bad=0
for f in sys.argv[1:]:
    P=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',f])); v=next(s for s in P['streams'] if s['codec_type']=='video'); a=next((s for s in P['streams'] if s['codec_type']=='audio'),None); T=float(P['format']['duration']); say=[]
    x=out('ffmpeg','-hide_banner','-threads','2','-i',f,'-vf','scale=160:-2,fps=10,blackdetect=d=0.4:pix_th=0.06,freezedetect=n=0.0006:d=2.5','-af','silencedetect=n=-50dB:d=2.5,ebur128=peak=true','-f','null','-')
    for m in re.finditer(r'black_start:([\d.]+) black_end:([\d.]+)',x):
        if float(m[2])<T-1.5: say.append(f'black {m[1]} to {m[2]} s')
    L=[float(q) for q in re.findall(r'freeze_start: ([\d.]+)',x)]; D=[float(q) for q in re.findall(r'freeze_duration: ([\d.]+)',x)]
    for i,s in enumerate(L):
        d=D[i] if i<len(D) else T-s
        if s+d<T-.5: say.append(f'picture stands still at {s:.1f} s for {d:.1f} s')
    for m in re.finditer(r'silence_start: ([\d.-]+)',x):
        if float(m[1])<T-4: say.append(f'silence at {float(m[1]):.1f} s')
    I=re.findall(r'I:\s+(-?[\d.]+) LUFS',x); pk=re.findall(r'Peak:\s+(-?[\d.]+) dBFS',x); lufs=float(I[-1]) if I else -99; peak=float(pk[-1]) if pk else 0
    if not -18.5<=lufs<=-12: say.append(f'loudness {lufs}')
    if peak>-.4: say.append(f'peak {peak}')
    if (v['width'],v['height']) not in((1920,1080),(1080,1920)): say.append(f"size {v['width']}x{v['height']}")
    if v.get('pix_fmt')!='yuv420p': say.append(v.get('pix_fmt'))
    if not a or abs(float(a.get('duration',T))-float(v.get('duration',T)))>.4: say.append('sound and picture differ in length')
    fl,at=worst(f); say+=[f'{fl:.1f} flashes in one second at {at:.1f} s'] if fl>3 else []
    print('ok ' if not say else 'BAD',f.split('/')[-1],f'{T:.0f} s, {lufs} LUFS, peak {peak}','; '.join(say)); bad+=bool(say)
sys.exit(1 if bad else 0)
