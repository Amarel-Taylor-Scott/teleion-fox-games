// World Foundry simulation. Fixed 60 steps a second, seeded, no drawing. The same seed and input give the same world.
import {Graph} from './graph.mjs';
export const STEP=1/60, RADIUS=112;
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const seedOf=t=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const {sin,cos,hypot,atan2,PI,floor,min,max,exp,abs}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
const turn=(a,b,k)=>{let d=(b-a+PI)%(2*PI);if(d<0)d+=2*PI;return a+(d-PI)*k};
export function land(seed,T){
  const P=(x,y)=>{let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^seed;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
  const noise=(x,y)=>{const i=floor(x),j=floor(y),u=ease(x-i),v=ease(y-j);return mix(mix(P(i,j),P(i+1,j),u),mix(P(i,j+1),P(i+1,j+1),u),v)};
  const fbm=(x,y)=>noise(x,y)*.55+noise(x*2.1+9,y*2.1)*.28+noise(x*4.3,y*4.3+5)*.17;
  const river=z=>40+sin(z*.028+seed%7)*13+sin(z*.061)*5;
  const path=(x,z)=>abs(x-sin(z*.045)*7*clamp((abs(z)-6)/20));
  const height=(x,z)=>{
    const d=hypot(x,z);let h=(fbm(x*.021+40,z*.021+40)-.46)*T.hills+(noise(x*.09,z*.09)-.5)*T.bumps;
    h=mix(h,T.home,ease(clamp(1-(d-9)/18)));
    h=mix(h,h*.35+T.home*.65,ease(clamp(1-(path(x,z)-1.5)/8))*clamp(1-(d-80)/20));
    if(T.river>0)h=mix(h,T.water-1.5,ease(clamp(1-(abs(x-river(z))-T.river*.35)/(T.river*.9))));
    return h+ease(clamp((d-90)/34))*11
  };
  // Heights are read from a grid, so a step does not recompute noise for every animal.
  const G=1.2,N=250,O=-G*N/2,grid=new Float32Array((N+1)*(N+1));for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)grid[j*(N+1)+i]=height(O+i*G,O+j*G);
  const quick=(x,z)=>{const u=clamp((x-O)/G,0,N-.001),v=clamp((z-O)/G,0,N-.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*(N+1)+i;return(grid[k]*(1-a)+grid[k+1]*a)*(1-b)+(grid[k+N+1]*(1-a)+grid[k+N+2]*a)*b};
  return {height:quick,noise,fbm,path,river}
}
export class World{
  constructor(onto,place,seed='fox',opts={}){
    this.o=onto;this.place=place;this.seedText=String(seed);this.seed=seedOf(seed+'|'+place);this.rand=rng(this.seed);
    this.terrain=onto.part(place,'Terrain');this.sky=onto.part(place,'Sky');this.weather=onto.part(place,'Weather');this.goal=onto.part(place,'Goal')??{lights:0};
    this.land=land(this.seed,this.terrain);this.tick=0;this.lights=0;this.events=[];this.list=[];this.rain=0;this.stormIn=Infinity;this.done=false;
    this.parts=new Map();this.graph=new Graph(onto.relations);this.scatter(opts.scale??1);
    this.player=this.add(opts.hero??'RedFox',0,3,PI);Object.assign(this.player,{hero:true,air:0,vy:0,speed:0,dist:0,lean:0,warm:this.info(this.player.type).Warm?.most??100});
    this.story=opts.chapter?onto.part(opts.chapter,'Tale'):null;this.love=onto.links(this.player.type,'loves')[0]??null;
    (opts.company??[]).forEach((c,i)=>this.join(this.add(c,-1.4+2.8*i,5,PI)));
    if(this.story?.frees&&this.love){const g=this.list.find(e=>this.info(e.type).Gate);this.lost=this.add(this.love,g.x+6.5,g.z+2.5,2);this.lost.still=true;this.cage=this.add('IceCage',g.x+6.5,g.z+2.5)}
    this.movers=this.list.filter(e=>this.info(e.type).Move);this.items=this.list.filter(e=>this.info(e.type).Collect);
    this.fires=this.list.filter(e=>this.info(e.type).Heat);this.pads=this.list.filter(e=>this.info(e.type).Platform);
    this.gate=this.list.find(e=>this.info(e.type).Gate);this.solid=new Map();
    for(const e of this.list){const s=this.info(e.type).Solid;if(s&&!this.info(e.type).Move){const k=floor(e.x/8)+','+floor(e.z/8);(this.solid.get(k)??this.solid.set(k,[]).get(k)).push({x:e.x,z:e.z,r:s.radius*e.size,y:e.y+s.height*e.size})}}
  }
  info(t){let p=this.parts.get(t);if(!p){p={};for(const c of Object.keys(this.o.get(t).set))p[c]=this.o.part(t,c);this.parts.set(t,p)}return p}
  add(type,x,z,turnY=0,lift=0){const L=this.info(type).Look,s=(L?.size??1)*(1+(this.rand()-.5)*2*(L?.vary??0)),e={id:this.list.length,type,x,z,y:this.land.height(x,z)+lift,lift,rot:turnY,size:s,home:[x,z],go:0,speed:0,dist:0,want:turnY,seed:this.rand(),near:Infinity,on:true};this.list.push(e);return e}
  scatter(scale){
    const S=this.info(this.place).Scatter?.items??{},placed=new Map(),r=this.rand,T=this.terrain,key=(x,z)=>floor(x/6)+','+floor(z/6);
    const clear=(x,z,g)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const p of placed.get(key(x+i*6,z+j*6))??[])if(hypot(p[0]-x,p[1]-z)<g+p[2])return false;return true};
    const rank=s=>!s?9:s.at?0:s.on?2:s.fixed?1:3; // what the story needs is placed before what only decorates
    for(const s of Object.values(S).sort((a,b)=>rank(a)-rank(b))){
      if(!s||!this.o.types[s.type])continue;
      if(s.at){const [x,z,ry=0,lift=0]=s.at;this.add(s.type,x,z,ry,lift);(placed.get(key(x,z))??placed.set(key(x,z),[]).get(key(x,z))).push([x,z,s.gap??2]);continue}
      if(s.on){const B=this.list.filter(e=>this.o.isA(e.type,s.on)).sort((a,b)=>this.land.noise(a.x,a.z)-this.land.noise(b.x,b.z)).slice(0,s.count);for(const e of B)this.add(s.type,e.x,e.z,0,(this.info(e.type).Platform?.height??0)*e.size);continue}
      const moves=!!this.info(s.type).Move,n=Math.round((s.count??1)*(s.fixed?1:scale)),near=s.from??12,far=s.to??92;
      for(let i=0,tries=0;i<n&&tries<n*(s.fixed?200:14);tries++){
        const a=(s.even&&tries<n*30?(i+.7*r())/n:r())*2*PI,d=Math.sqrt(mix(near*near,far*far,r())),x=cos(a)*d,z=sin(a)*d,h=this.land.height(x,z);
        if(!s.wet&&h<T.water+.35||s.wet&&(h>T.water-.2||h<T.water-1.6)||!s.onPath&&this.land.path(x,z)<2.6||s.grove&&this.land.noise(x*.045+s.grove,z*.045)<.5||!moves&&!clear(x,z,s.gap??1))continue;
        this.add(s.type,x,z,r()*2*PI,s.lift??0);if(!moves)(placed.get(key(x,z))??placed.set(key(x,z),[]).get(key(x,z))).push([x,z,s.gap??1]);i++}
    }
  }
  floor(x,z,y){let h=this.land.height(x,z),pad=null;for(const p of this.pads??[]){const P=this.info(p.type).Platform,t=p.y+P.height*p.size;if(hypot(p.x-x,p.z-z)<P.radius*p.size&&y>=t-.45&&t>h){h=t;pad=p}}return h}
  say(kind,data={}){this.events.push({kind,tick:this.tick,...data})}
  push(e,r){for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of this.solid.get(floor(e.x/8+i)+','+floor(e.z/8+j))??[]){const dx=e.x-s.x,dz=e.z-s.z,d=hypot(dx,dz),m=s.r+r;if(d<m&&e.y<s.y){const k=d>1e-4?m/d:1;e.x=s.x+(d>1e-4?dx:m)*k;e.z=s.z+dz*k}}
    const d=hypot(e.x,e.z);if(d>RADIUS-12){e.x*=(RADIUS-12)/d;e.z*=(RADIUS-12)/d}}
  join(e){const n=this.graph.to(this.player.id,'follows').length;e.side=n%2?1:-1;e.still=false;this.scary=null;this.graph.add(e.id,'follows',this.player.id,null,'world')}
  wake(){this.open=true;this.say('open');if(this.cage){this.cage.on=false;this.graph.drop(this.cage.id);for(const L of this.solid.values()){const i=L.findIndex(q=>q.x===this.cage.x&&q.z===this.cage.z);if(i>=0)L.splice(i,1)}this.join(this.lost);this.say('freed',{id:this.lost.id})}}
  step(input={}){
    this.tick++;const t=this.tick*STEP,p=this.player,I=this.info(p.type),dt=STEP;
    // weather
    if(this.weather?.every>0){const W=this.weather,c=(t+W.every*.45)%W.every,lead=W.every-W.lasts;this.stormIn=c<lead?lead-c:0;this.rain+=((c>=lead?1:0)-this.rain)*dt*.7}
    // the fox
    const M=I.Move,J=I.Jump??{height:0,glide:0},ix=input.x??0,iz=input.z??0,len=hypot(ix,iz);
    const deep=this.land.height(p.x,p.z)<this.terrain.water-.55&&p.air<.1,top=(input.run?M.run:M.walk)*(deep?.5:1);
    p.speed+=((len>.08?top*min(1,len):0)-p.speed)*(1-exp(-dt*(len>.08?6:9)));
    if(len>.08){const w=atan2(-ix,-iz),b=p.rot;p.rot=turn(p.rot,w,1-exp(-dt*M.turn));let d=p.rot-b;p.lean+=(clamp(d/dt*.22,-1,1)-p.lean)*dt*7}else p.lean*=1-dt*6;
    p.x-=sin(p.rot)*p.speed*dt;p.z-=cos(p.rot)*p.speed*dt;p.dist+=p.speed*dt;this.push(p,.35);
    let g=this.floor(p.x,p.z,p.y);if(deep)g=max(g,this.terrain.water-.55);
    const ground=p.y<=g+.04;
    if(ground&&input.jump&&!p.held&&J.height>0){p.vy=Math.sqrt(2*22*J.height);p.y=g+.05;p.held=true;this.say('jump')}
    if(!input.jump)p.held=false;
    if(!ground||p.vy>0){p.vy-=22*dt;if(input.jump&&p.vy<0&&J.glide>0)p.vy=max(p.vy,-J.glide);p.y+=p.vy*dt;if(p.y<=g){p.y=g;if(p.vy<-5)this.say('land');p.vy=0}}
    else{p.vy=0;p.y=p.y>g?max(g,p.y-9*dt):g}
    p.air+=((p.y>g+.12?1:0)-p.air)*dt*11;
    // warmth
    if(I.Warm){let heat=0;for(const f of this.fires){const H=this.info(f.type).Heat;if(hypot(f.x-p.x,f.z-p.z)<H.radius)heat=max(heat,H.power)}
      const cold=(this.weather?.cold??0)+(this.weather?.storm_cold??0)*this.rain;p.warm=clamp(p.warm+(heat>0?heat:-cold*I.Warm.loss)*dt,0,I.Warm.most);
      if(p.warm<=0){p.x=0;p.z=3;p.y=this.land.height(0,3);p.warm=I.Warm.most;this.say('cold')}}
    // things to pick up
    for(const e of this.items)if(e.on){const C=this.info(e.type).Collect;if(hypot(e.x-p.x,e.z-p.z)<C.radius&&abs(e.y-p.y)<1.5){e.on=false;this.graph.drop(e.id);this.graph.add(p.id,'carries',e.id,null,'world');this.lights+=C.value;this.say('light',{id:e.id,n:this.lights});if(this.lights>=this.goal.lights&&!this.open)this.wake()}}
    if(this.gate&&this.open&&!this.done&&hypot(this.gate.x-p.x,this.gate.z-p.z)<2.6){this.done=true;this.say('through',{to:this.o.links(this.place,'leads_to')[0]??null})}
    // everyone else: behaviour comes from components and relations, never from type names
    for(const e of this.movers)if(e!==p)this.animal(e,t);
  }
  animal(e,t){
    if(e.still)return;
    const A=this.info(e.type),M=A.Move,dt=STEP,r=()=>{e.seed=(e.seed*9301.13+.49297)%1;return e.seed};let tx=null,tz,v=0;
    const lead=this.graph.one(e.id,'follows');if(A.Follow&&lead!==undefined){const o=this.list[lead],s=e.side*A.Follow.beside,b=A.Follow.behind;tx=o.x+cos(o.rot)*s+sin(o.rot)*b;tz=o.z-sin(o.rot)*s+cos(o.rot)*b;const d=hypot(tx-e.x,tz-e.z);v=d>.5?min(M.run*1.25,d*2.2):0;if(d>30){e.x=tx;e.z=tz}}
    if(this.shy(e.type)&&(this.tick+e.id)%6===0){let best=1e9;e.flee=0;const was=this.graph.one(e.id,'flees_from');
      for(const m of this.scary??=this.feared()){if(m===e)continue;const d=hypot(m.x-e.x,m.z-e.z);if(d<best&&d<this.fears(e.type,m.type)){best=d;e.flee=1;e.from=m.id;e.fx=e.x-m.x;e.fz=e.z-m.z}}
      if(e.flee)this.graph.add(e.id,'flees_from',e.from,null,'world');else if(was!==undefined)this.graph.cut(e.id,'flees_from',was)}
    if(e.flee){tx=e.x+e.fx*4;tz=e.z+e.fz*4;v=M.run}
    else if(A.Signal&&this.stormIn<A.Signal.before){ // walk to shelter before the storm, as a warning the player can read
      if(!e.shelter){let best=70;for(const s of this.shelters(e.type)){const d=hypot(s.x-e.x,s.z-e.z);if(d<best){best=d;e.shelter=[s.x+1.5*cos(e.id),s.z+1.5*sin(e.id)];this.graph.add(e.id,'shelters_at',s.id,null,'world')}}e.shelter??=e.home}
      [tx,tz]=e.shelter;v=hypot(tx-e.x,tz-e.z)>1.2?M.run*.6:0}
    else if(A.Wander&&tx===null){if(e.shelter){e.shelter=null;const s=this.graph.one(e.id,'shelters_at');if(s!==undefined)this.graph.cut(e.id,'shelters_at',s)}e.go-=dt;if(e.go<=0){e.go=2+r()*6;e.rest=r()<A.Wander.rest;const a=r()*2*PI,d=r()*A.Wander.radius;e.tx=e.home[0]+cos(a)*d;e.tz=e.home[1]+sin(a)*d}
      tx=e.tx;tz=e.tz;v=e.rest||hypot(tx-e.x,tz-e.z)<.8?0:M.walk}
    if(tx!==null&&v>0)e.rot=turn(e.rot,atan2(-(tx-e.x),-(tz-e.z)),1-exp(-dt*M.turn));
    e.speed+=(v-e.speed)*dt*5;if(v===0&&e.speed<.02&&!A.Fly&&e.still0){e.speed=0;return}e.still0=true;const ox=e.x,oz=e.z;e.x-=sin(e.rot)*e.speed*dt;e.z-=cos(e.rot)*e.speed*dt;
    if(!A.Fly){this.push(e,.3);if(this.land.height(e.x,e.z)<this.terrain.water-.3&&!A.Follow){e.x=ox;e.z=oz;e.go=0;e.rot+=.3}}
    e.dist+=e.speed*dt;const h=max(this.land.height(e.x,e.z),this.terrain.water-.3);
    e.y=A.Fly?h+A.Fly.height*e.size+sin(t*1.3+e.id)*.8:h+(M.hop?abs(sin(e.dist*2.6))*M.hop*min(1,e.speed):0)
  }
  shelters(t){this.shade??=new Map();let v=this.shade.get(t);if(!v){const ok=new Map();v=this.list.filter(s=>{let k=ok.get(s.type);if(k===undefined)ok.set(s.type,k=!!this.o.between(t,'shelters_under',s.type));return k});this.shade.set(t,v)}return v}
  feared(){const T=[...new Set(this.movers.map(m=>m.type))];return this.movers.filter(m=>T.some(t=>this.fears(t,m.type)))} // only these need checking, so ten thousand rabbits stay cheap
  shy(t){this.shyOf??=new Map();let v=this.shyOf.get(t);if(v===undefined){v=this.o.links(t,'fears').length>0;this.shyOf.set(t,v)}return v}
  fears(a,b){const k=a+'>'+b;this.memo??=new Map();let v=this.memo.get(k);if(v===undefined){v=this.o.between(a,'fears',b)?.data.distance??0;this.memo.set(k,v)}return v}
  hash(){let h=2166136261;const f=new Float64Array(1),u=new Uint32Array(f.buffer);const add=v=>{f[0]=v;h=Math.imul(h^u[0],16777619);h=Math.imul(h^u[1],16777619)};
    add(this.tick);add(this.lights);for(const e of this.list){add(e.type.length);add(e.x);add(e.y);add(e.z);add(e.rot);add(e.on?1:0)}return(h>>>0).toString(16).padStart(8,'0')}
}
// A simple player made of rules: go to the nearest light, then to the gate. Used by tests and by "Watch the fox".
export function guide(w){const p=w.player;let t=null,b=1e9;if(!w.open)for(const e of w.items)if(e.on){const d=hypot(e.x-p.x,e.z-p.z);if(d<b){b=d;t=e}}t??=w.gate;if(!t)return{};
  let dx=t.x-p.x,dz=t.z-p.z,d=hypot(dx,dz)||1;w.stuck=p.speed>1&&hypot(p.x-(w.lx??1e9),p.z-(w.lz??1e9))<p.speed*STEP*.35?(w.stuck??0)+1:max(0,(w.stuck??0)-.5);w.lx=p.x;w.lz=p.z;
  const s=w.stuck>14?1.1:0;dx/=d;dz/=d;return{x:dx*cos(s)-dz*sin(s),z:dx*sin(s)+dz*cos(s),run:b>6||w.open,jump:!(p.held&&p.vy===0)&&(w.stuck>8||(t.y-p.y>1.2&&d<5)||p.vy!==0&&t.y>p.y-2)}}
