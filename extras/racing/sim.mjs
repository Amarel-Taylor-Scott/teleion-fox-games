// The rules of Rattlewood Rally. No drawing, no clock, no storage: the same seed and hands give the same race.
// Rivals drive the same cars with the same step() as you. They get no extra speed, ever.
import {TRACKS} from './tracks.mjs';
export {TRACKS,LANDS,CUPS} from './tracks.mjs';
export const dt=1/60,G=24,VERGE=4.6,LAPS=3;
const {sin,cos,abs,min,max,floor,round,PI,sign,hypot,exp,atan2,sqrt}=Math,TAU=2*PI;
export const clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,k)=>a+(b-a)*k,wrap=a=>atan2(sin(a),cos(a));
export const rng=s=>{let n=(Math.imul(s|0,1103515245)+231771)>>>0;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)};

// weight 0 light .. 1 heavy. top, push (acceleration), turn, and how they drive when nobody holds the wheel
export const DRIVERS=[
  {id:'rowan',name:'Rowan',kind:'fox',car:'crate',color:0xd8432c,top:27.2,push:15,turn:1,weight:.5,text:'Steady. Good at everything',ai:{skill:.97,drift:.7,cut:.6,line:0,block:.3,slip:.07,late:.1}},
  {id:'lark',name:'Lark',kind:'fox2',car:'canoe',color:0x1d8f94,top:27.6,push:14.4,turn:.97,weight:.45,text:'Brakes late and is proud of it',ai:{skill:1.03,drift:.8,cut:.7,line:.3,block:.2,slip:.16,late:.5}},
  {id:'skitter',name:'Skitter',kind:'squirrel',car:'log',color:0x8c5a34,top:26.3,push:18.5,turn:1.09,weight:.1,text:'Light and quick. Knows every short cut',ai:{skill:.99,drift:.6,cut:1,line:-.4,block:.1,slip:.18,late:.2}},
  {id:'tumble',name:'Tumble',kind:'raccoon',car:'tub',color:0x8fa3b0,top:27,push:15.6,turn:1.01,weight:.55,text:'Sits behind you, then does not',ai:{skill:.97,drift:.55,cut:.5,line:.2,block:.5,slip:.1,late:.15,draft:1}},
  {id:'burdock',name:'Burdock',kind:'bear',car:'barrel',color:0xc98a3c,top:28.7,push:13,turn:.96,weight:1,text:'Slow to start, hard to stop',ai:{skill:.98,drift:.45,cut:.2,line:0,block:.9,slip:.08,late:.05}},
  {id:'juniper',name:'Juniper',kind:'grey',car:'shell',color:0x9a6a3a,top:26.4,push:16.4,turn:1.06,weight:.15,text:'Long, clean drifts. Shy in a crowd',ai:{skill:1.01,drift:1,cut:.8,line:-.2,block:0,slip:.09,late:.1,shy:1}},
  {id:'mallow',name:'Mallow',kind:'silver',car:'basket',color:0xd9b36a,top:27.3,push:15,turn:1.02,weight:.4,text:'Never hurries. Saves the best item',ai:{skill:.97,drift:.6,cut:.4,line:.1,block:.2,slip:.05,late:0,save:1}}];
export const LEVELS={easy:{name:'Easy',skill:.8,gas:.75,slip:2,drift:.3},normal:{name:'Normal',skill:.91,gas:.862,slip:1.2,drift:.65},sharp:{name:'Sharp',skill:1.02,gas:.92,slip:.6,drift:1}};
// no item takes more than a second and a half from anybody, and none finds its way to you by itself
export const ITEMS={acorn:{name:'Acorn',text:'Rolls straight ahead'},honey:{name:'Honey',text:'Leave it behind you'},pepper:{name:'Pepper',text:'A burst of speed'},leaf:{name:'Leaf shield',text:'Stops one hit'},rope:{name:'Rope',text:'Pulls you to the car ahead'}};
export const POINTS=[10,8,6,5,4,3,2];

// ---- the road
const spline=(P,closed,step)=>{const n=P.length,at=i=>closed?P[(i%n+n)%n]:P[clamp(i,0,n-1)],raw=[],m=closed?n:n-1;
  for(let i=0;i<m;i++){const [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],D=(p,q)=>max(.001,hypot(p[0]-q[0],p[1]-q[1])**.5),t1=D(a,b),t2=t1+D(b,c),t3=t2+D(c,d);for(let k=0;k<24;k++){const t=mix(t1,t2,k/24),L=(p,q,x,y)=>p.map((v,j)=>x===y?v:(v*(y-t)+q[j]*(t-x))/(y-x)),A1=L(a,b,0,t1),A2=L(b,c,t1,t2),A3=L(c,d,t2,t3),B1=L(A1,A2,0,t2),B2=L(A2,A3,t1,t3);raw.push(L(B1,B2,t1,t2))}}
  raw.push(closed?raw[0]:P[n-1]);let len=0;const S=[0];for(let i=1;i<raw.length;i++)S.push(len+=hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]));const N=round(len/step),out=[];let j=0;for(let i=0;i<(closed?N:N+1);i++){const s=i*len/N;while(j<raw.length-2&&S[j+1]<s)j++;const k=(s-S[j])/max(1e-6,S[j+1]-S[j]);out.push(raw[j].map((v,q)=>mix(v,raw[j+1][q],k)))}return{pts:out,len,N,ds:len/N}};
export class Way{
  constructor(P,closed,w){const q=spline(P,closed,2);Object.assign(this,{closed,w,len:q.len,N:closed?q.N:q.N+1,ds:q.ds});const n=this.N,I=i=>closed?(i%n+n)%n:clamp(i,0,n-1);this.I=I;let y=q.pts.map(p=>p[2]);for(let r=0;r<6;r++)y=y.map((_,i)=>(y[I(i-2)]+y[I(i-1)]+y[i]+y[I(i+1)]+y[I(i+2)])/5);
    this.x=q.pts.map(p=>p[0]);this.z=q.pts.map(p=>p[1]);this.y=y;this.h=this.x.map((_,i)=>atan2(this.x[I(i+1)]-this.x[I(i-1)],-(this.z[I(i+1)]-this.z[I(i-1)])));let k=this.h.map((_,i)=>wrap(this.h[I(i+1)]-this.h[I(i-1)])/(2*this.ds));for(let r=0;r<3;r++)k=k.map((_,i)=>(k[I(i-1)]+2*k[i]+k[I(i+1)])/4);this.k=k;this.bank=k.map(v=>clamp(v*3.2,-.14,.14))}
  at(s,o={}){const q=this.closed?((s%this.len)+this.len)%this.len/this.ds:clamp(s/this.ds,0,this.N-1.001),i=floor(q),k=q-i,j=this.I(i+1);o.x=mix(this.x[i],this.x[j],k);o.z=mix(this.z[i],this.z[j],k);o.y=mix(this.y[i],this.y[j],k);o.h=this.h[i]+wrap(this.h[j]-this.h[i])*k;o.k=mix(this.k[i],this.k[j],k);o.bank=mix(this.bank[i],this.bank[j],k);return o}
  // nearest place on the road. near: last known place, to look only close by
  find(x,z,near=null){let b=0,d=1e18;const R=near===null?this.N:7,c=near===null?0:round(near/this.ds);for(let j=near===null?0:-R;j<(near===null?this.N:R+1);j++){const i=this.I(c+j),e=(this.x[i]-x)**2+(this.z[i]-z)**2;if(e<d){d=e;b=i}}const h=this.h[b],f=(x-this.x[b])*sin(h)-(z-this.z[b])*cos(h),s=b*this.ds+f,p=this.at(s),u=(x-p.x)*cos(p.h)+(z-p.z)*sin(p.h);return{s:this.closed?((s%this.len)+this.len)%this.len:clamp(s,0,this.len),u,p}}
  get line(){return this._line??=racing(this)}
}
// the quick line: the road's middle pulled straight, then the speed each place allows
function racing(W){const n=W.N,o=new Float64Array(n),lim=W.w-1.9,px=i=>W.x[i]+cos(W.h[i])*o[i],pz=i=>W.z[i]+sin(W.h[i])*o[i];for(const g of [8,5,3,2])for(let r=0;r<110;r++)for(let i=0;i<n;i++){const a=W.I(i-g),b=W.I(i+g);if(!W.closed&&(i<g||i>=n-g))continue;const mx=(px(a)+px(b))/2,mz=(pz(a)+pz(b))/2,u=(mx-W.x[i])*cos(W.h[i])+(mz-W.z[i])*sin(W.h[i]);o[i]=clamp(mix(o[i],u,.7),-lim,lim)}
  const k=[];for(let i=0;i<n;i++){const a=W.I(i-3),b=W.I(i+3),h1=atan2(px(i)-px(a),-(pz(i)-pz(a))),h2=atan2(px(b)-px(i),-(pz(b)-pz(i)));k.push(wrap(h2-h1)/max(1,hypot(px(b)-px(a),pz(b)-pz(a))/2))}return{o,k}}

export class Track{
  constructor(def){this.def=def;this.main=new Way(def.pts,true,def.w);const M=this.main,L=M.len;this.len=L;const c=def.cut;if(c){const a=c.from*L,b=c.to*L,A=M.at(a,{}),B=M.at(b,{}),D=hypot(A.x-B.x,A.z-B.z),Q=[[A.x,A.z],[A.x+sin(A.h)*D*c.k[0],A.z-cos(A.h)*D*c.k[0]],[B.x-sin(B.h)*D*c.k[1],B.z+cos(B.h)*D*c.k[1]],[B.x,B.z]],P=[];for(let i=0;i<=12;i++){const t=i/12,q=1-t;P.push([0,1].map(j=>q*q*q*Q[0][j]+3*q*q*t*Q[1][j]+3*q*t*t*Q[2][j]+t*t*t*Q[3][j]).concat(mix(A.y,B.y,t*t*(3-2*t))-(c.dip??0)*sin(PI*t)**.7))}this.cut=new Way(P,false,c.w);{const W=this.cut;for(let i=0;i<W.N;i++){const q=M.find(W.x[i],W.z[i]),k=clamp((abs(q.u)-c.w)/(def.w+9)),e=k*k*(3-2*k),near=q.p.y+clamp(q.u,-def.w-VERGE,def.w+VERGE)*q.p.bank;W.y[i]=mix(near,W.y[i],e);W.bank[i]=mix(q.p.bank*cos(wrap(W.h[i]-q.p.h)),W.bank[i],e)}}Object.assign(this.cut,{from:a,to:b,laps:c.laps,cutway:true})}
    this.ramps=(def.ramps??[]).map(([s,u,len])=>({s:this.straight(s*L),u,len,h:1.5,half:def.w*.8}));this.boxes=[];const N=def.w>6.5?4:3;for(const f of [.055,.3,.56,.79])for(let i=0;i<N;i++)this.boxes.push({s:f*L,u:(i-(N-1)/2)*2.7});
    this.pads=[.155,.44,.69,.955].map((f,i)=>({s:this.calm(f*L)*1,u:(i%2?1:-1)*def.w*.38}));this.loose=(def.loose??[]).map(r=>r.map(x=>x*L));this.mud=(def.mud??[]).map(r=>r.map(x=>x*L))}
  calm(s){let b=s,k=9;for(let d=-24;d<=24;d+=4){const v=abs(this.main.at(s+d).k);if(v<k-.002){k=v;b=s+d}}return((b%this.len)+this.len)%this.len}
  // the straightest stretch near a place, away from the mouths of the short cut
  straight(s){let b=s,k=9;for(let d=-90;d<=90;d+=5){const q=((s+d)%this.len+this.len)%this.len;if(q<30||q>this.len-45||this.cut&&(abs(q-this.cut.from)<45||q>this.cut.to-70&&q<this.cut.to+25))continue;let m=0;for(let e=-12;e<=44;e+=4)m=max(m,abs(this.main.at(q+e).k));m+=abs(d)*.00005;if(m<k){k=m;b=q}}return b}
  open(lap){return!!this.cut&&this.cut.laps.includes(clamp(lap,1,LAPS))}
  // where a place on the short cut would be on the main road
  main_s(way,s){return way.cutway?mix(way.from,way.to,s/way.len):s}
  surface(way,s,u){if(abs(u)>way.w)return'verge';const m=this.main_s(way,s);if(way.cutway)return this.def.cut.mud?'mud':this.def.cut.loose?'loose':'cut';for(const [a,b] of this.mud)if(m>a&&m<b)return'mud';for(const [a,b] of this.loose)if(m>a&&m<b)return'loose';return'road'}
  // height of what you drive on
  height(way,s,u,p=way.at(s)){let y=p.y+clamp(u,-way.w-VERGE,way.w+VERGE)*p.bank;if(!way.cutway)for(const r of this.ramps){const d=s-r.s;if(d>0&&d<r.len&&abs(u-r.u)<r.half)y+=r.h*(d/r.len)**1.3}return y}
}
const GRIP={road:9.5,cut:8.5,loose:4.4,mud:7,verge:6},DRAG={road:1,cut:.95,loose:.985,mud:.74,verge:.6};

export class Car{
  constructor(d,i){Object.assign(this,{d,i,x:0,y:0,z:0,h:0,vx:0,vz:0,vy:0,st:0,yaw:0,air:0,ground:true,drift:0,charge:0,level:0,boost:0,power:0,slip:0,sling:0,item:null,shield:0,spin:0,safe:0,rope:0,lap:1,s:0,u:0,prog:0,done:0,time:0,laps:[],place:i+1,trick:false,honeyed:0,back:0,stuck:0,wait:0,pitch:0,roll:0,squash:0,cones:0,side:0,prog0:0,surf:'road',way:null,events:[]})}
  get v(){return this.vx*sin(this.h)-this.vz*cos(this.h)}
  get speed(){return hypot(this.vx,this.vz)}
}
export class Race{
  constructor({track='hay',seed=1,level='normal',mode='race',players=[0],rivals=null,laps=LAPS}={}){
    this.def=TRACKS.find(t=>t.id===track);this.T=new Track(this.def);Object.assign(this,{seed,level,mode,laps:mode==='drive'?Infinity:laps,t:0,count:mode==='drive'?0:3,ended:false,shots:[],honey:[],events:[]});this.R=rng(seed*77+5);this.L=LEVELS[level];
    this.players=players;const ids=[...players];if(mode==='race'){const rest=DRIVERS.map((_,i)=>i).filter(i=>!players.includes(i));ids.push(...(rivals??rest))}
    // rivals start ahead, players at the back
    const order=mode==='race'?[...ids.slice(players.length).sort(()=>this.R()-.5),...players]:players;this.cars=order.map((d,i)=>{const c=new Car(DRIVERS[d],i);c.player=players.indexOf(d);const s=-7-i*4.4,u=(i%2?1:-1)*2.3,p=this.T.main.at(s);c.x=p.x+cos(p.h)*u;c.z=p.z+sin(p.h)*u;c.h=p.h;c.way=this.T.main;c.s=((s%this.T.len)+this.T.len)%this.T.len;c.u=u;c.prog=s;c.y=this.T.height(c.way,c.s,u);c.brain={r:rng(seed*31+d*7+3),off:0,slipT:0,cut:null,q:0};return c});
    this.boxes=this.T.boxes.map(b=>({...b,off:0}));this.lap=1;this.setLap(1);if(mode==='drive'){this.lights=[];const r=rng(this.def.id.length+this.def.name.length*7);for(let i=0;i<24;i++)this.lights.push({s:this.T.len*(i+.5)/24,u:(r()-.5)*2*(this.def.w-1.5),got:false})}}
  // what the lap changes: the short cut, and things that rolled onto the road
  setLap(n){this.lap=n;const d=this.def;this.things=[];if(n>=2||this.mode==='drive')0;const all=(d.bales??[]);const use=this.mode==='drive'?[]:n===1?all.slice(0,1):n===2?all.slice(0,2):all;for(const [f,u] of use)this.things.push({s:f*this.T.len,u,kind:n>=3?d.roll??'bale':'bale',r:1.05});for(const o of this.things){const p=this.T.main.at(o.s);o.x=p.x+cos(p.h)*o.u;o.z=p.z+sin(p.h)*o.u;o.y=this.T.height(this.T.main,o.s,o.u)}}
  get cutOpen(){return this.mode==='drive'||this.T.open(this.lap)}
  emit(kind,c,x={}){this.events.push({kind,car:c,...x})}
  // everything that can take time from a car goes through here
  hit(c,why){if(c.safe>0||c.spin>0||c.done)return false;if(c.shield>0){c.shield=0;c.safe=1;this.emit('block',c);return false}c.spin=.75;c.safe=3.6;c.drift=0;c.charge=0;c.boost=0;c.vx*=.62;c.vz*=.62;this.emit('hit',c,{why});return true}
  place(c){const main=this.T.main,cut=this.T.cut;const a=main.find(c.x,c.z,c.way===main?c.s:c.ms??c.s);let best=a,way=main;c.ms=a.s;
    if(cut&&this.cutOpen){const m=c.way===cut?this.T.main_s(cut,c.s):c.s;if(c.way===cut||m>cut.from-14&&m<cut.to+14&&(c.brain.look=(c.brain.look??0)+1)%2===0||c.cs!==undefined&&c.cs!==null){const b=cut.find(c.x,c.z,c.cs??null);c.cs=b.s;const end=b.s<=.5||b.s>=cut.len-.5;if(!end&&(abs(b.u)<cut.w+VERGE)&&(abs(b.u)/cut.w<abs(a.u)/main.w-(c.way===cut?-.12:.12))){best=b;way=cut}if(end&&hypot(c.x-b.p.x,c.z-b.p.z)>20)c.cs=null}}
    c.way=way;c.s=best.s;c.u=best.u;c.p=best.p;return best}
  step(inputs={}){
    if(this.ended)return;if(this.count>0){this.count-=dt;for(const c of this.cars){const i=c.player>=0?inputs[c.player]??{}:{gas:this.count<c.brain.off*.4+.42};c.wait=i.gas?c.wait+dt:0;c.ready=c.wait}if(this.count<=0)for(const c of this.cars){const q=c.player>=0?c.ready:.2+c.brain.r()*.7;if(q>.15&&q<.85){c.boost=.75;c.power=1.2;if(c.player>=0)this.emit('start',c)}}return}
    this.t+=dt;for(const b of this.boxes)if(b.off>0)b.off-=dt;const lead=max(...this.cars.map(c=>c.lap));if(lead!==this.lap&&lead<=this.laps&&this.mode!=='drive'){this.setLap(lead);this.emit('lap',null,{n:lead})}
    for(const c of this.cars)this.drive(c,c.player>=0&&!c.done&&!c.auto?inputs[c.player]??{}:this.think(c));
    this.bumps();this.items();this.order();if(this.mode!=='drive'&&this.cars.filter(c=>c.player>=0).every(c=>c.done)&&(this.after=(this.after??0)+dt)>2.2)this.ended=true}
  order(){const key=c=>c.done?1e7-c.done:c.prog;const o=[...this.cars].sort((a,b)=>key(b)-key(a));o.forEach((c,i)=>c.place=i+1);this.rank=o}
  drive(c,inp){
    const T=this.T,d=c.d,p0=this.place(c),W=c.way,surf=T.surface(W,c.s,c.u);c.surf=surf;for(const k of ['spin','safe','shield','boost','rope','honeyed','sling','squash'])if(c[k]>0)c[k]=max(0,c[k]-dt);
    const out=c.spin>0,gas=out?0:inp.gas?1:0,brake=out?0:inp.brake?1:0,want=out?0:clamp(inp.steer??0,-1,1);c.st+=(want-c.st)*min(1,dt*10);
    let f=c.v,side=c.vx*cos(c.h)+c.vz*sin(c.h);const fast=clamp(f/7,-1,1);
    // drift: hold it in a bend, let go for a push
    if(inp.drift&&!c.drift&&c.ground&&f>12&&abs(want)>.25&&!out){c.drift=sign(want);c.charge=0;c.level=0;c.hopped=true;this.emit('drift',c)}
    if(inp.drift&&!c.ground&&!c.trick&&c.air>.05&&c.big){c.trick=true;this.emit('trick',c)}
    if(c.drift&&(!inp.drift||f<9||out)){if(c.level&&!out){c.boost=max(c.boost,[0,.55,1.05,1.7][c.level]);c.power=[0,1.17,1.22,1.27][c.level];this.emit('turbo',c,{level:c.level})}c.drift=0;c.charge=0;c.level=0}
    let yaw=c.st*fast*(1.92-.031*max(0,f))*d.turn;if(c.drift){const k=(c.st*c.drift+1)/2;yaw=c.drift*mix(.34,1.86,k)*d.turn*clamp(f/16,.6,1);if(c.ground){c.charge+=dt*mix(.62,1.25,k);const l=c.charge>2.55?3:c.charge>1.45?2:c.charge>.62?1:0;if(l>c.level){c.level=l;this.emit('spark',c,{level:l})}}}
    if(!c.ground)yaw*=.45;c.yaw+=(yaw-c.yaw)*min(1,dt*(c.drift?9:12));c.h+=c.yaw*dt;f=c.v;side=c.vx*cos(c.h)+c.vz*sin(c.h);
    // speed
    let top=d.top*(this.mode==='drive'?.86:1);const push=c.boost>0?c.power:1,pull=c.slip>=1?1.09:1;top*=max(push*(c.sling>0?1.06:1),pull);const drag=surf==='road'||c.boost>0&&surf!=='mud'?1:DRAG[surf];top*=drag;if(c.honeyed>0)top*=.62;if(c.rope>0)top*=1.16;top*=inp.lift??1;
    if(c.ground){const slope=(T.height(W,c.s+1,c.u)-T.height(W,c.s-1,c.u))/2*cos(wrap(c.h-p0.p.h));f-=clamp(slope,-.3,.3)*8.5*dt;if(brake)f=f>.5?max(0,f-27*dt):max(-7,f-9*dt);else if(gas){f+=f<top?(d.push*(c.boost>0?2.1:1)*(1-(max(0,f)/top)**2)+1.2)*dt:(top-f)*min(1,dt*(drag<.9?2.6:1.5))}else f-=sign(f)*min(abs(f),(3.4+abs(f)*.12)*dt);
      // the tyres turn sideways speed into forward speed, slowly when it is slippery
      const g=GRIP[surf]*(c.drift?.34:1)*(c.honeyed>0?.4:1),keep=exp(-g*dt),lost=side*side*(1-keep*keep);side*=keep;f=sign(f||1)*sqrt(f*f+lost*(c.drift?.93:.8))}
    c.vx=sin(c.h)*f+cos(c.h)*side;c.vz=-cos(c.h)*f+sin(c.h)*side;c.x+=c.vx*dt;c.z+=c.vz*dt;c.side=side;
    // up and down
    const q=this.place(c),ground=T.height(c.way,c.s,c.u,q.p),fly=c.y+c.vy*dt-.5*G*dt*dt;if(c.ground&&fly>ground+.07){c.ground=false;c.air=0;c.big=c.vy>2.4;c.trick=false}
    if(!c.ground){c.vy-=G*dt;c.y=fly;c.air+=dt;if(c.y<=ground){const hard=c.vy;c.y=ground;c.ground=true;c.squash=clamp(-hard*.03,0,.3);if(c.air>.3)this.emit('land',c,{air:c.air});if(c.trick&&c.air>.35){c.boost=max(c.boost,.8);c.power=1.2;this.emit('turbo',c,{level:1,trick:true})}c.vy=0;c.trick=false}}
    else{c.vy=clamp((ground-c.y)/dt,-9,9);c.y=ground}
    // fences at the edge of the grass: they turn you, they do not stop you
    const lim=c.way.w+VERGE-1,other=c.way===T.main?T.cut&&this.cutOpen&&c.s>T.cut.from-2&&c.s<T.cut.to+2&&c.cs!=null?T.cut.find(c.x,c.z,c.cs):null:T.main.find(c.x,c.z,c.ms);const inside=other&&abs(other.u)<(c.way===T.main?T.cut.w:T.main.w)+VERGE-1;
    if(abs(c.u)>lim&&!inside){const e=sign(c.u),h=q.p.h,over=abs(c.u)-lim;c.x-=cos(h)*e*over;c.z-=sin(h)*e*over;c.u=e*lim;const vn=(c.vx*cos(h)+c.vz*sin(h))*e;if(vn>0){c.vx-=cos(h)*e*vn*1.25;c.vz-=sin(h)*e*vn*1.25;const k=1-clamp(vn/26,0,.3);c.vx*=k;c.vz*=k;const along=wrap(c.h-h);if(abs(along)<1.6)c.h-=along*min(1,dt*7);if(vn>5){this.emit('wall',c,{hard:vn});c.drift=0;c.charge=0}}}
    // round the track
    const m=T.main_s(c.way,c.s),was=((c.prog%T.len)+T.len)%T.len;let ds=m-was;if(ds>T.len/2)ds-=T.len;if(ds<-T.len/2)ds+=T.len;if(abs(ds)<60)c.prog+=ds;const lap=clamp(floor(c.prog/T.len)+1,1,this.laps+1);if(lap>c.lap&&!c.done){c.laps.push(this.t-(c.laps.reduce((a,b)=>a+b,0)));c.lap=lap;if(lap>this.laps){c.done=this.t;c.lap=this.laps;this.emit('finish',c)}else this.emit('line',c,{n:lap})}
    // facing the wrong way, or not moving
    c.back=cos(wrap(c.h-q.p.h))<-.3&&f>3?c.back+dt:0;c.stuck=f<2.5&&gas&&!out?c.stuck+dt:0;if(c.stuck>2.2||inp.reset&&!c.done){c.stuck=0;const p=T.main.at(c.ms);c.x=p.x;c.z=p.z;c.h=p.h;c.vx=sin(p.h)*8;c.vz=-cos(p.h)*8;c.y=T.height(T.main,c.ms,0)+.8;c.ground=false;c.vy=0;c.safe=1.5;c.way=T.main;c.s=c.ms;c.cs=null;this.emit('reset',c)}
    for(const o of T.pads){if(c.way===T.main&&c.ground&&abs(c.u-o.u)<1.7&&abs(c.s-o.s)<1.8&&!(c.boost>.6)){c.boost=.8;c.power=1.22;this.emit('pad',c)}}
    if(inp.item&&c.item&&!out)this.use(c);
    if(this.lights)for(const l of this.lights)if(!l.got&&c.way===T.main&&abs(c.s-l.s)<2&&abs(c.u-l.u)<2.2){l.got=true;c.cones++;this.emit('light',c);if(this.lights.every(x=>x.got)){this.rounds=(this.rounds??0)+1;this.lights.forEach(x=>x.got=false);this.emit('all',c)}}}
  bumps(){const C=this.cars;for(let i=0;i<C.length;i++){const a=C[i];
      for(let j=i+1;j<C.length;j++){const b=C[j],dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz);if(d>2.05||d<.01||abs(a.y-b.y)>1.6)continue;const nx=dx/d,nz=dz/d,ma=.7+a.d.weight,mb=.7+b.d.weight,o=2.05-d,k=mb/(ma+mb);a.x-=nx*o*k;a.z-=nz*o*k;b.x+=nx*o*(1-k);b.z+=nz*o*(1-k);const v=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;if(v>0){const J=v*1.15;a.vx-=nx*J*k;a.vz-=nz*J*k;b.vx+=nx*J*(1-k);b.vz+=nz*J*(1-k);if(v>2.5)this.emit('bump',a,{other:b,hard:v})}}
      for(const o of this.things){if(o.gone)continue;const dx=o.x-a.x,dz=o.z-a.z,d=hypot(dx,dz);if(d>o.r+.95||a.y>o.y+1.1)continue;o.gone=1.2;o.kx=a.vx*1.2+dx*3;o.kz=a.vz*1.2+dz*3;const k=.72+.12*a.d.weight;a.vx*=k;a.vz*=k;this.emit('thing',a,{o})}
      // in the wake of the car ahead
      let wake=null;if(a.speed>17&&a.ground)for(const b of C){if(b===a)continue;const dx=b.x-a.x,dz=b.z-a.z,f=dx*sin(a.h)-dz*cos(a.h),s=dx*cos(a.h)+dz*sin(a.h);if(f>2.4&&f<13&&abs(s)<1.5+f*.04&&abs(wrap(a.h-b.h))<.45)wake=b}
      if(wake){a.slip=min(1,a.slip+dt*.8);if(a.slip===1&&!a.wake)this.emit('wake',a);a.wake=wake}else{if(a.slip>=1){a.sling=1.1;this.emit('sling',a)}a.slip=max(0,a.slip-dt*2.5);if(a.slip<1)a.wake=null}}
    for(const o of this.things)if(o.gone>0){o.gone-=dt;o.x+=o.kx*dt;o.z+=o.kz*dt;if(o.gone<=0)o.gone=-1}}
  give(c){const n=this.cars.length,k=n>1?(c.place-1)/(n-1):.5,r=this.R(),W={acorn:k===0?.06:.3,honey:.34-.24*k,pepper:.16+.3*k,leaf:.38-.26*k,rope:k<.15?0:.22};let sum=0;for(const i in W)sum+=W[i];let q=r*sum;for(const i in W)if((q-=W[i])<=0)return i;return'pepper'}
  use(c){const k=c.item;c.item=null;this.emit('use',c,{item:k});const sx=sin(c.h),cz=-cos(c.h);
    if(k==='pepper'){c.boost=max(c.boost,1.35);c.power=1.27}if(k==='leaf')c.shield=8;if(k==='rope'){const a=this.rank?.find(q=>q.place===c.place-1);c.rope=a&&a.prog-c.prog<70?2.1:1.1;c.roped=a}
    if(k==='honey')this.honey.push({x:c.x-sx*2.6,z:c.z-cz*2.6,y:c.y,t:22,by:c,new:.4});if(k==='acorn')this.shots.push({x:c.x+sx*2.2,z:c.z+cz*2.2,vx:sx*max(38,c.speed+13),vz:cz*max(38,c.speed+13),y:c.y,t:2.3,by:c,ms:c.ms})}
  items(){const T=this.T;for(const c of this.cars){if(this.mode==='race'&&!c.done)for(const b of this.boxes)if(b.off<=0&&c.way===T.main&&abs(c.s-b.s)<1.5&&abs(c.u-b.u)<1.35&&c.y<T.height(T.main,b.s,b.u)+1.6){b.off=4;this.emit('box',c,{b});if(!c.item){c.item=this.give(c);c.brain.held=0}}
      for(const h of this.honey){if(h.t<=0||h.by===c&&h.new>0)continue;if(hypot(h.x-c.x,h.z-c.z)<1.5&&c.ground){h.t=0;if(c.safe<=0&&!c.done){if(c.shield>0){c.shield=0;c.safe=1;this.emit('block',c)}else{c.honeyed=1.15;c.safe=3;c.drift=0;this.emit('sticky',c)}}}}}
    for(const h of this.honey){h.t-=dt;h.new-=dt}this.honey=this.honey.filter(h=>h.t>0);
    for(const a of this.shots){a.t-=dt;a.x+=a.vx*dt;a.z+=a.vz*dt;const q=T.main.find(a.x,a.z,a.ms);a.ms=q.s;a.y=T.height(T.main,q.s,q.u,q.p);if(abs(q.u)>T.main.w+VERGE+(T.cut&&this.cutOpen&&q.s>T.cut.from&&q.s<T.cut.to?9:0))a.t=0;for(const c of this.cars){if(c===a.by)continue;const dx=c.x-a.x,dz=c.z-a.z,d=hypot(dx,dz),toward=(dx*a.vx+dz*a.vz)>0;if(toward&&d<26&&abs(dx*a.vz-dz*a.vx)/hypot(a.vx,a.vz)<2){if(!a.told){a.told=true;this.emit('warn',c)}}if(d<1.5&&c.y<a.y+1.5){a.t=0;this.hit(c,'acorn');break}}}this.shots=this.shots.filter(a=>a.t>0)}
  // ---- how the rivals drive. They look at the road, the cars near them and what lies on it.
  think(c,L=this.L){const B=c.brain,A=c.d.ai,T=this.T,v=max(4,c.speed),me=c.player>=0?{...A,skill:.98,slip:.02}:A;const hand=me.drift*(L.drift??1);const skill=me.skill*(c.done?.7:L.skill);
    // now and then somebody loses the thread: late on the brake, or a lazy hand
    if(B.slipT>0)B.slipT-=dt;else if((B.next=(B.next??2)-dt)<0){B.next=1.4+B.r()*1.6;if(!c.done&&B.r()<me.slip*L.slip){B.slipT=.5+B.r()*.7;B.slipK=B.r()<.5+me.late*.5?'late':'wide';B.slips=(B.slips??0)+1}B.off=me.line+(B.r()-.5)*1.4}
    // which way
    const cut=T.cut,m=T.main_s(c.way,c.s);if(cut&&this.cutOpen){const to=cut.from-m;if(to>0&&to<45&&B.cutLap!==c.lap){B.cutLap=c.lap;B.cut=B.r()<me.cut}if(to>45||m>cut.to)B.cut=false}else B.cut=false;
    let W=c.way,s=c.s;if(W===T.main&&B.cut&&cut.from-m<6&&m<cut.from+30){W=cut;s=max(0,m-cut.from)}
    // aim at a place ahead on the quick line
    const look=5.5+v*.44,ahead=(d)=>{let w=W,q=s+d;if(w===cut&&w&&q>=w.len){q=w.to+q-w.len;w=T.main}else if(w===T.main&&B.cut&&q>cut.from&&s<cut.from){q-=cut.from;w=cut}const i=w.I(floor((w.closed?((q%w.len)+w.len)%w.len:q)/w.ds));return{w,q,i,p:w.at(q),o:w.line.o[i],k:w.line.k[i]}};
    const a=ahead(look);let u=a.o+B.off*.5;
    // round cars and things
    const lim=a.w.w-1.3;for(const b of this.cars){if(b===c)continue;const dp=b.prog-c.prog;if(dp>0&&dp<5+v*.55&&b.way===c.way&&abs(b.u-c.u)<2.5&&c.speed>b.speed-1.5){if(me.draft&&dp>6&&c.slip<1)u=b.u;else u=b.u+(b.u>0?-1:1)*2.7}if(me.shy&&abs(dp)<4&&abs(b.u-c.u)<3)u=c.u+(c.u>b.u?1.2:-1.2);if(dp<0&&dp>-9&&b.player>=0&&B.r()<me.block*.5&&abs(b.u-c.u)<2.6)u=mix(u,b.u,.45)}
    if(W===T.main){for(const o of this.things){if(o.gone)continue;const d=((o.s-s)%T.len+T.len)%T.len;if(d<look+16&&abs(o.u-u)<2.5&&B.slipT<=0)u=o.u+(o.u>0?-1:1)*2.9}for(const h of this.honey){const d=hypot(h.x-c.x,h.z-c.z);if(d<22&&d>2){const q=T.main.find(h.x,h.z,s+d);if(abs(q.u-u)<1.8&&((q.s-s+T.len)%T.len)<25)u=q.u+(q.u>0?-1:1)*2.4}}if(!c.item&&this.mode==='race')for(const b of this.boxes){const d=((b.s-s)%T.len+T.len)%T.len;if(b.off<=0&&d<look+14&&d>3&&abs(b.u-u)<1.6)u=b.u}}
    u=clamp(u,-lim,lim);const tx=a.p.x+cos(a.p.h)*u,tz=a.p.z+sin(a.p.h)*u;let err=wrap(atan2(tx-c.x,-(tz-c.z))-c.h);if(B.slipT>0&&B.slipK==='wide')err*=.45;
    // speed for what is coming
    let allow=99,bend=0;for(let d=3;d<8+v*1.15;d+=4){const q=ahead(d),k=abs(q.k)*1.04,su=T.surface(q.w,q.q,0),lat=(su==='loose'?19:25)*skill*(hand>.4?1.12:1),vmax=sqrt(lat/max(k,.004));allow=min(allow,sqrt(vmax*vmax+2*17*max(0,d-3)));if(d<18)bend+=q.k}
    if(B.slipT>0&&B.slipK==='late')allow*=1.3;const brake=c.speed>allow+2.2,gas=c.speed<allow+.4,turn=bend/4;let steer=clamp(err*2.7-c.yaw*.05,-1,1);
    let drift=false;if(c.drift){const enough=c.level>=(me.drift>.9?2:1)&&abs(turn)<.022||c.drift*err<-.16||abs(turn)<.012&&c.level===0;drift=!enough;steer=clamp(err*3.1,-1,1)}else if(abs(turn)>.029){if(!B.bend){B.bend=true;B.will=B.r()<hand}if(B.will&&c.speed>16.5&&abs(err)>.14&&sign(turn)===sign(err))drift=true}else if(abs(turn)<.014)B.bend=false;
    if(!c.ground&&c.big&&c.air>.1)drift=B.r()<.06*hand||c.trick;
    // items
    let item=false;if(c.item){B.held=(B.held??0)+dt;const near=this.cars.find(b=>b!==c&&b.prog>c.prog&&b.prog-c.prog<26&&abs(b.u-c.u)<1.4),behind=this.cars.find(b=>b!==c&&b.prog<c.prog&&c.prog-b.prog<12),wait=me.save?3.5:1.2;if(B.held>wait){if(c.item==='acorn')item=!!near&&abs(turn)<.02&&B.r()<.03;if(c.item==='honey')item=!!behind&&B.r()<.04||B.held>14;if(c.item==='pepper')item=abs(turn)<.012&&allow>30&&!c.boost;if(c.item==='leaf')item=!!behind||B.held>7;if(c.item==='rope')item=c.place>1&&abs(turn)<.02}}
    return{gas:gas&&!brake,brake,steer,drift,item,lift:c.player>=0&&!c.done?1:c.done?.75:L.gas}}
}
// what is written down for a ghost: place ten times a second
export const snap=c=>[round(c.x*20)/20,round(c.y*20)/20,round(c.z*20)/20,round(wrap(c.h)*100)/100,c.drift];
