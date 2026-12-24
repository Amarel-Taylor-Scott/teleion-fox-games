// What a step sounds like, by the ground under it. No recordings: small physical pictures of what happens, worked out sample by sample.
// step('snow',{weight:.6,seed:4}) gives a Float32Array. The same call gives the same sound, so games and films can both use it, and a test can check it.
const {sin,cos,exp,PI,abs,max,min,floor,round,sqrt}=Math,TAU=2*PI;
const rng=s=>{s=(s*2654435761^0x9e3779b9)>>>0;return()=>{s=s+0x6d2b79f5>>>0;let t=Math.imul(s^s>>>15,s|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
// ---- the parts every ground is made of
// a thing that rings: wood, stone, ice. f: [frequency, how long, how loud]
const ring=(o,R,at,F,g=1)=>{for(const [f,l,v] of F){const w=TAU*f/R,n=min(o.length-at,floor(l*6*R));for(let i=0;i<n;i++)o[at+i]+=sin(w*i)*exp(-i/(l*R))*v*g*min(1,i/(R*.0006))}};
// air and small dust: noise through a band. shape(t) from 0 to 1 says how loud
const band=(o,R,r,f0,f1,len,v,shape,at=0)=>{const n=min(o.length-at,floor(len*R)),k0=1-exp(-TAU*f0/R),k1=1-exp(-TAU*min(f1,R*.45)/R);let a=0,b=0,c=0;for(let i=0;i<n;i++){const x=r()*2-1;a+=(x-a)*k1;c+=(a-c)*k1;b+=(c-b)*k0;o[at+i]+=(c-b)*v*shape(i/n)}};
// many small things that break or knock: snow, leaves, gravel. Each one is a very short ring at its own pitch
const grains=(o,R,r,count,len,f0,f1,life,v,when=u=>u)=>{for(let k=0;k<count;k++){const at=floor(when(r())*len*R),f=f0*(f1/f0)**r(),g=v*(.25+r()*r()*.9),l=life*(.5+r());if(at<o.length)ring(o,R,at,[[f,l,g],[f*1.7,l*.6,g*.4]],r()<.5?1:-1)}};
// a bubble rises and closes: its pitch climbs. That is what makes water sound wet
const bubble=(o,R,at,f,l,v)=>{let ph=0;const n=min(o.length-at,floor(l*5*R));for(let i=0;i<n;i++){const t=i/R;ph+=TAU*f*(1+t/l*.35)/R;o[at+i]+=sin(ph)*exp(-t/l)*v*min(1,i/(R*.001))}};
const thud=(o,R,f,l,v)=>{let ph=0;const n=min(o.length,floor(l*6*R));for(let i=0;i<n;i++){const t=i/R;ph+=TAU*f*(1+exp(-t*60)*.9)/R;o[i]+=sin(ph)*exp(-t/l)*v*min(1,i/(R*.002))}};
const soft=u=>sin(PI*min(1,u*1.02))**2,fall=u=>exp(-u*5)*min(1,u*40),press=u=>sin(PI*u)**.7;
export const GROUND={
  grass:(o,R,r,w)=>{thud(o,R,95,.02,.32*w);band(o,R,r,1700,5200,.12,.42,soft);grains(o,R,r,7,.1,2500,6000,.0016,.07)},
  earth:(o,R,r,w)=>{thud(o,R,120,.022,.6*w);band(o,R,r,180,900,.07,.55,fall);grains(o,R,r,5,.06,900,2200,.002,.07)},
  leaves:(o,R,r,w)=>{thud(o,R,90,.016,.22*w);grains(o,R,r,46,.2,1900,7800,.0032,.24,u=>u**1.5);band(o,R,r,2600,8000,.19,.3,fall)},
  snow:(o,R,r,w)=>{thud(o,R,75,.02,.28*w);const f=900+r()*260;for(let k=0;k<34;k++){const u=k/34,at=floor((.012+u*.15)*R*(1+(r()-.5)*.02));ring(o,R,at,[[f*(1+u*.35)*(1+(r()-.5)*.07),.0026,.26*press(u)]])}band(o,R,r,500,2600,.18,.5,press)},
  sand:(o,R,r,w)=>{thud(o,R,80,.018,.25*w);band(o,R,r,700,3400,.16,.62,press)},
  mud:(o,R,r,w)=>{thud(o,R,70,.035,.6*w);band(o,R,r,90,620,.14,.75,press);bubble(o,R,floor(.085*R),170+r()*70,.02,.5);bubble(o,R,floor(.125*R),300+r()*120,.011,.26)},
  water:(o,R,r,w)=>{thud(o,R,110,.02,.2*w);band(o,R,r,900,6000,.2,.42,fall);for(let k=0;k<11;k++)bubble(o,R,floor((.015+r()*.19)*R),420*4**r(),.006+r()*.013,.1+r()*.17)},
  wood:(o,R,r,w)=>{const f=.94+r()*.12;thud(o,R,100,.02,.35*w);ring(o,R,0,[[196*f,.034,.62*w],[431*f,.022,.4],[742*f,.013,.22],[1310*f,.006,.14]]);band(o,R,r,1500,5000,.012,.3,fall)},
  stone:(o,R,r,w)=>{const f=.93+r()*.14;thud(o,R,150,.009,.4*w);ring(o,R,0,[[1540*f,.0042,.42],[2710*f,.003,.3],[4200*f,.0018,.2]]);band(o,R,r,1000,6500,.02,.35,fall)},
  gravel:(o,R,r,w)=>{thud(o,R,95,.014,.3*w);grains(o,R,r,30,.13,1700,4600,.0024,.36,u=>u**1.3);band(o,R,r,900,3800,.1,.24,fall)},
  ice:(o,R,r,w)=>{const f=.9+r()*.2;ring(o,R,0,[[2350*f,.016,.3],[3730*f,.012,.22],[5480*f,.008,.14]]);thud(o,R,170,.008,.2*w);band(o,R,r,4200,9500,.09,.2,fall)}};
export const GROUNDS=Object.keys(GROUND);
export function step(ground,{weight=.6,seed=1,rate=44100}={}){const o=new Float32Array(round(.3*rate));(GROUND[ground]??GROUND.earth)(o,rate,rng(seed*31+GROUNDS.indexOf(ground)*977+7),.55+weight*.75);
  let e=0;for(const v of o)e+=v*v;const n=o.length;const g=LOUD[ground]*(.55+weight*.75)/max(1e-6,sqrt(e/n));let p=0;for(let i=0;i<n;i++){o[i]*=g*min(1,(n-i)/(rate*.02));p=max(p,abs(o[i]))}if(p>.92)for(let i=0;i<n;i++)o[i]*=.92/p;return o}
// how loud each one is beside the others. Snow and grass are quiet, wood and stone are not
const LOUD={grass:.028,earth:.042,leaves:.05,snow:.046,sand:.034,mud:.05,water:.055,wood:.06,stone:.045,gravel:.05,ice:.035};
// ---- which ground lies where. The land says what is usual, the place may know better
export const OF_LAND={FoxValley:'grass',HomeValley:'grass',StillRiver:'gravel',Emberwood:'leaves',FireflyMarsh:'mud',CrystalCaverns:'stone',Wildlands:'earth',Frostspine:'snow',SunbeamCanopy:'wood',SpringValley:'grass',KiteCliffs:'grass',HollowWood:'leaves',SteamSprings:'sand',RoadHome:'earth',StarRoad:'ice',FarCoast:'sand',KingdomRoad:'stone'};
// ---- in the browser. Real steps out of free recordings (steps/SOURCES.json), five takes of each ground in one file. An open listening model
// heard the worked out ones as a drum machine and the real ones as somebody walking, so the worked out ones only bridge the time until a file is there.
const REAL={grass:'grass',leaves:'leaves',snow:'snow',mud:'mud',water:'water',wood:'wood',stone:'stone',gravel:'gravel',earth:'stone',sand:'snow',ice:'stone'},SOFT={earth:.6,sand:.7,ice:.8},FILES=new Map();
export class Feet{
  constructor(ctx,out){this.c=ctx;this.out=out;this.S={};this.last=-1}
  real(g){const n=REAL[g];if(!n)return null;const k=this.R??=new Map();if(!k.has(n)){k.set(n,null);let f=FILES.get(n);if(!f)FILES.set(n,f=fetch(new URL(`./steps/${n}.mp3`,import.meta.url)).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}));f.then(b=>this.c.decodeAudioData(b.slice(0))).then(b=>k.set(n,b)).catch(()=>FILES.delete(n))}return k.get(n)}
  takes(g){return this.S[g]??=Array.from({length:5},(_,i)=>{const d=step(g,{seed:i+1,rate:this.c.sampleRate}),b=this.c.createBuffer(1,d.length,this.c.sampleRate);b.copyToChannel(d,0);return b})}
  // a fox is lighter than a person in shoes: a little higher, and quieter
  play(ground,{loud=1,pan=0,fast=1}={}){if(!GROUND[ground])ground='earth';let i=floor(Math.random()*5);if(i===this.last)i=(i+1)%5;this.last=i;const R=this.real(ground),s=this.c.createBufferSource(),g=this.c.createGain(),v=(.94+Math.random()*.12)*fast;let n=s.connect(g);if(pan&&this.c.createStereoPanner){const p=this.c.createStereoPanner();p.pan.value=pan;n=n.connect(p)}n.connect(this.out);if(R){s.buffer=R;s.playbackRate.value=v*1.2;g.gain.value=loud*(SOFT[ground]??1)*.7;s.start(0,i*.5+.02,.46)}else{s.buffer=this.takes(ground)[i];s.playbackRate.value=v;g.gain.value=loud;s.start()}return!!R}
}
// a WAV file, for films
export function wav(d,rate=44100){const b=new DataView(new ArrayBuffer(44+d.length*2)),s=(o,t)=>[...t].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));s(0,'RIFF');b.setUint32(4,36+d.length*2,true);s(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,rate,true);b.setUint32(28,rate*2,true);b.setUint16(32,2,true);b.setUint16(34,16,true);s(36,'data');b.setUint32(40,d.length*2,true);d.forEach((v,i)=>b.setInt16(44+i*2,max(-1,min(1,v))*32767,true));return new Uint8Array(b.buffer)}
