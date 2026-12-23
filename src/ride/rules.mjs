// The Long Way Round: an endless world and what can be ridden through it. No drawing, no clock. The same seed is the same world, in every direction, for ever.
// Nothing is stored: every hill, road, village and tree is worked out from its place and the seed, whenever somebody comes near.
import {WORLDS} from '../trails/worlds.mjs';
export const STEP=1/60,CELL=250,WIDE=4.6,WATER=-3.2;
const {abs,min,max,floor,sqrt,hypot,sin,cos,atan2,PI,exp}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
export const wrap=a=>atan2(sin(a),cos(a)),seedOf=t=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const hash=(a,b,s)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(s|0,2246822519);h=Math.imul(h^h>>>13,1274126177);h^=h>>>16;h=Math.imul(h,2654435761);return((h^h>>>15)>>>0)/4294967296};
// ---- the lands. warm and wet say where a land likes to be, tall how high its hills are
const SITE={FoxValley:[.52,.48,9],StillRiver:[.55,.72,6],Emberwood:[.74,.36,11],FireflyMarsh:[.62,.9,4],CrystalCaverns:[.24,.5,13],Wildlands:[.68,.18,7],Frostspine:[.1,.62,20],SunbeamCanopy:[.8,.66,12],HomeValley:[.44,.66,8],FarCoast:[.88,.5,5],KingdomRoad:[.42,.3,10],StarRoad:[.2,.22,14],KiteCliffs:[.6,.05,22],HollowWood:[.4,.86,9],SteamSprings:[.3,.78,8],RoadHome:[.5,.56,9]};
export const LANDS=WORLDS.filter(w=>w.at||SITE[w.id]).map(w=>({...w,at:w.at??SITE[w.id],tall:(w.at??SITE[w.id])[2],cold:w.cold??/Frostspine|CrystalCaverns/.test(w.id),gentle:w.gentle??/FoxValley|HomeValley|RoadHome|StillRiver/.test(w.id)}));
// ---- what one can ride. rough: how much of the speed is left beside the road. slide: 0 grips, 1 slides
export const RIDES={
 bike:{title:'The motorcycle',about:'Quick, light, leans into every bend.',top:29,push:13,turn:2.1,slide:.18,rough:.62,snow:.6,size:.9},
 sidecar:{title:'Motorcycle and sidecar',about:'A friend sits beside you. Steadier, a little slower.',top:26,push:11,turn:1.75,slide:.1,rough:.66,snow:.62,size:1.25,friend:true},
 van:{title:'The post van',about:'Slow to start, does not mind bumps.',top:23,push:9,turn:1.5,slide:.06,rough:.72,snow:.66,size:1.5,heavy:true},
 sled:{title:'The snow sled',about:'Slides like a dream. Fastest where it is cold.',top:27,push:11.5,turn:2,slide:.62,rough:.6,snow:1.12,size:1.05},
 leaf:{title:'The floating leaf',about:'Knows no road and no water. It simply floats.',top:24,push:9.5,turn:1.9,slide:.5,rough:.96,snow:.96,size:1.1,floats:true}};
const A=['Plum','Moss','Lantern','Otter','Birch','Honey','Kettle','Fern','Acorn','Tinder','Clover','Heron','Pebble','Willow','Button','Thistle','Barley','Copper'],Z=['bridge','ford','hill','well','corner','end','gate','field','brook','wood','stead','hollow'];
export class Land{
  constructor(seed='fox'){this.name=String(seed);this.s=seedOf(seed)&0x7fffffff;this.N=new Map();this.R=new Map();this.B=new Map();this.T=new Map();this.off=[(this.s%9973)*7.1,(this.s%7919)*5.3];
    // the first village lies in a gentle land: look for one near the middle
    this.home=null;for(let r=0;r<14&&!this.home;r++)for(let i=-r;i<=r&&!this.home;i++)for(let j=-r;j<=r&&!this.home;j++)if(max(abs(i),abs(j))===r){const n=this.node(i,j);if(n.village&&LANDS[this.land(n.x,n.z)].gentle)this.home=n}
    for(let r=0;r<20&&!this.home;r++){const n=this.node(r,0);if(n.village)this.home=n}}
  value(x,z,k){const i=floor(x),j=floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v),q=(m,n)=>hash(i+m,j+n,this.s+k);return mix(mix(q(0,0),q(1,0),a),mix(q(0,1),q(1,1),a),b)}
  // how much of every land is here. Adds up to 1
  weights(x,z){const X=x+this.off[0],Y=z+this.off[1],f=(k)=>clamp((this.value(X/1500,Y/1500,k)*.68+this.value(X/620,Y/620,k+1)*.32-.5)*1.75+.5),w=f(11),m=f(23);let t=0;const W=LANDS.map(l=>{const d=((l.at[0]-w)**2+(l.at[1]-m)**2)*190,e=exp(-d);t+=e;return e});return t>1e-9?W.map(e=>e/t):W.map((_,i)=>i?0:1)}
  land(x,z){const W=this.weights(x,z);return W.indexOf(max(...W))}
  // the quiet shape of the land: roads follow it. rough() adds the small hills
  soft(x,z){const X=x+this.off[0],Z=z+this.off[1];return(this.value(X/420,Z/420,31)-.40)*56+(this.value(X/170,Z/170,37)-.5)*13}
  bumps(x,z,tall){const X=x+this.off[0],Z=z+this.off[1];return((this.value(X/64,Z/64,41)-.5)*1.5+(this.value(X/27,Z/27,43)-.5)*.6)*tall*.8}
  node(i,j){const k=i+','+j;let n=this.N.get(k);if(!n){const x=(i+.5+(hash(i,j,this.s+1)-.5)*.5)*CELL,z=(j+.5+(hash(i,j,this.s+2)-.5)*.5)*CELL,v=hash(i,j,this.s+3)<.52;n={i,j,k,x,z,village:v,name:A[floor(hash(i,j,this.s+4)*A.length)]+Z[floor(hash(i,j,this.s+5)*Z.length)]};this.N.set(k,n)}return n}
  // every crossing has a road to the east or to the south, most have both. So one never stands at the end of the world
  has(i,j,d){const e=hash(i,j,this.s+7)<.74;return d?!e||hash(i,j,this.s+8)<.62:e}
  road(i,j,d){const k=i+','+j+','+d;let r=this.R.get(k);if(r!==undefined)return r;if(!this.has(i,j,d)){this.R.set(k,null);return null}const a=this.node(i,j),b=d?this.node(i,j+1):this.node(i+1,j),dx=b.x-a.x,dz=b.z-a.z,L=hypot(dx,dz),nx=-dz/L,nz=dx/L,w1=(hash(i,j,this.s+9+d)-.5)*74,w2=(hash(i,j,this.s+19+d)-.5)*52,P=[];const n=28;let len=0;
    for(let t=0;t<=n;t++){const u=t/n,o=sin(u*PI)*w1+sin(u*PI*2)*w2*sin(u*PI);P.push([a.x+dx*u+nx*o,a.z+dz*u+nz*o]);if(t)len+=hypot(P[t][0]-P[t-1][0],P[t][1]-P[t-1][1])}r={k,a,b,P,len};this.R.set(k,r);return r}
  links(n){const o=[],add=(r,m)=>r&&o.push([m,r]);add(this.road(n.i,n.j,0),this.node(n.i+1,n.j));add(this.road(n.i,n.j,1),this.node(n.i,n.j+1));add(this.road(n.i-1,n.j,0),this.node(n.i-1,n.j));add(this.road(n.i,n.j-1,1),this.node(n.i,n.j-1));return o}
  // the pieces of road near a place, kept in squares of 48 meters
  near(x,z){const bi=floor(x/48),bj=floor(z/48),k=bi+','+bj;let L=this.B.get(k);if(!L){L=[];const ci=floor(x/CELL),cj=floor(z/CELL),x0=bi*48-34,x1=bi*48+82,z0=bj*48-34,z1=bj*48+82;for(let i=ci-2;i<=ci+1;i++)for(let j=cj-2;j<=cj+1;j++)for(const d of [0,1]){const r=this.road(i,j,d);if(!r)continue;for(let t=0;t<r.P.length-1;t++){const p=r.P[t],q=r.P[t+1];if(max(p[0],q[0])>x0&&min(p[0],q[0])<x1&&max(p[1],q[1])>z0&&min(p[1],q[1])<z1)L.push([p[0],p[1],q[0],q[1],r,t])}}this.B.set(k,L);if(this.B.size>4000)this.B.delete(this.B.keys().next().value)}return L}
  way(x,z){let D=1e9,o=null;for(const s of this.near(x,z)){const ax=s[2]-s[0],az=s[3]-s[1],t=clamp(((x-s[0])*ax+(z-s[1])*az)/(ax*ax+az*az)),px=s[0]+ax*t,pz=s[1]+az*t,d=(x-px)**2+(z-pz)**2;if(d<D){D=d;o={x:px,z:pz,road:s[4],at:s[5]+t}}}if(o)o.d=sqrt(D);return o}
  height(x,z,tall){if(tall===undefined){const W=this.weights(x,z);tall=LANDS.reduce((a,l,i)=>a+l.tall*W[i],0)}const w=this.way(x,z),free=this.soft(x,z)+this.bumps(x,z,tall);if(!w||w.d>30)return free;const r=max(this.soft(w.x,w.z),WATER+1.3);return mix(r,free,smooth(WIDE+1.2,30,w.d))}
  // trees, stones and berries of a square of 26 meters. Nothing stands on a road or in a village square
  things(ti,tj){const k=ti+','+tj;let L=this.T.get(k);if(L)return L;L=[];const cx=(ti+.5)*26,cz=(tj+.5)*26,W=this.weights(cx,cz),l=W.indexOf(max(...W)),land=LANDS[l],n=2+floor((hash(ti,tj,this.s+51)*.5+this.value(cx/130,cz/130,57)*.75)*8);
    for(let q=0;q<n;q++){const x=(ti+hash(ti*7+q,tj,this.s+52))*26,z=(tj+hash(ti,tj*7+q,this.s+53))*26,w=this.way(x,z);if(w&&w.d<WIDE+2.3)continue;const c=this.square(x,z);if(c<26)continue;if(this.height(x,z)<WATER+.5)continue;const big=hash(ti+q,tj-q,this.s+54),t=big<.72?land.near[floor(hash(ti,tj+q*3,this.s+55)*land.near.length)]:'Boulder',size=.85+hash(ti-q,tj,this.s+56)*.6;L.push({k:t,x,z,size,r:t==='Boulder'?1.15*size:/Bush|Cluster|Coil|Glass/.test(t)?.7*size:.55*size,turn:hash(ti,tj,q)*6.3,land:l})}
    this.T.set(k,L);if(this.T.size>6000)this.T.delete(this.T.keys().next().value);return L}
  // the houses of a village stand around its square, never across a road
  houses(n){if(n.H)return n.H;n.H=[];if(!n.village)return n.H;const out=this.links(n).map(([m,r])=>{const q=r.a===n?r.P[2]:r.P.at(-3);return atan2(q[0]-n.x,q[1]-n.z)});for(let k=0;k<9&&n.H.length<5;k++){const a=k/9*2*PI+hash(n.i,n.j,this.s+81)*.6,d=15+hash(n.i+k,n.j,this.s+82)*4;if(out.some(o=>abs(wrap(o-a))<.52))continue;const x=n.x+sin(a)*d,z=n.z+cos(a)*d;if(this.height(x,z)<WATER+.6)continue;n.H.push({x,z,rot:a+PI,r:3.1,blue:hash(n.i,n.j+k,this.s+83)<.4})}return n.H}
  square(x,z){const i=floor(x/CELL),j=floor(z/CELL);let d=1e9;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const n=this.node(i+a,j+b);if(n.village)d=min(d,hypot(n.x-x,n.z-z))}return d}
  // what lies along a road: rows of berries, a ramp now and then
  along(r){if(r.stuff)return r.stuff;const o=[],h=(q)=>hash(r.a.i*3+q,r.a.j*5+(r.k.endsWith('1')?1:0),this.s+61);const at=(u,x)=>{const t=clamp(u)*(r.P.length-1),i=min(r.P.length-2,floor(t)),f=t-i,p=r.P[i],q=r.P[i+1],l=hypot(q[0]-p[0],q[1]-p[1]);return{x:mix(p[0],q[0],f)-(q[1]-p[1])/l*x,z:mix(p[1],q[1],f)+(q[0]-p[0])/l*x,rot:atan2(-(q[0]-p[0]),-(q[1]-p[1]))}};
    for(let g=0;g<3;g++){const u=.18+g*.27+h(g)*.1,x=(h(g+9)-.5)*5;for(let q=0;q<6;q++)o.push({k:'berry',id:r.k+'b'+g+q,...at(u+q*.012,x+sin(q)*.4)})}if(h(20)<.5)o.push({k:'ramp',id:r.k+'r',...at(.42+h(21)*.2,0)});for(let q=1;q<6;q++)o.push({k:'lamp',id:r.k+'l'+q,...at(q/6,(q%2?1:-1)*(WIDE+1.3))});return r.stuff=o}
  // the way along the roads. Looks at as much of the world as it needs, and no more
  route(x,z,to,most=2600){const w=this.way(x,z)??(()=>{let best=null;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const n=this.node(floor(x/CELL)+a,floor(z/CELL)+b),d=hypot(n.x-x,n.z-z),r=this.links(n)[0];if(r&&(!best||d<best.d))best={d,road:r[1],at:r[1].a===n?0:r[1].P.length-1}}return best})();if(!w)return null;const r=w.road,f=w.at/(r.P.length-1),G=new Map(),open=[],put=(n,g,from,road)=>{const o=G.get(n.k);if(o&&o.g<=g)return;G.set(n.k,{n,g,from,road});open.push([g+hypot(n.x-to.x,n.z-to.z),n.k])};put(r.a,r.len*f,null,r);put(r.b,r.len*(1-f),null,r);const done=new Set();let c=0;
    while(open.length&&c++<most){let b=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[b][0])b=i;const [,k]=open.splice(b,1)[0];if(done.has(k))continue;done.add(k);const q=G.get(k);if(k===to.k){const P=[];let e=q,first=true;const chain=[];while(e){chain.unshift(e);e=e.from}let prev=null;for(const s of chain){const R=s.road;let L;if(!prev){L=s.n===r.a?r.P.slice(0,floor(w.at)+1).reverse():r.P.slice(floor(w.at)+1)}else L=R.a===prev?R.P.slice(1):R.P.slice(0,-1).reverse();P.push(...L);prev=s.n}return{P,len:q.g,nodes:chain.map(s=>s.n)}}
      for(const [m,road] of this.links(q.n))if(!done.has(m.k))put(m,q.g+road.len,q,road)}return null}
  // a village the post has to go to: some crossings away, and there is a way
  goal(from,k,far){for(let t=0;t<60;t++){const a=hash(k*13+t,far,this.s+71)*2*PI,d=far+floor(t/12),i=from.i+Math.round(cos(a)*d),j=from.j+Math.round(sin(a)*d),n=this.node(i,j);if(!n.village||n.k===from.k)continue;const r=this.route(from.x,from.z,n);if(r)return{n,r}}return null}
}
// ---- a ride
export class Ride{
  constructor(land,ride='bike',opt={}){this.L=land;this.V=RIDES[ride];this.ride=ride;this.tick=0;this.events=[];const h=opt.at?land.node(...opt.at):land.home,l=land.links(h)[0][1],Q=l.a===h?l.P[1]:l.P.at(-2);this.p={x:h.x,z:h.z,y:0,vy:0,f:0,s:0,rot:atan2(-(Q[0]-h.x),-(Q[1]-h.z)),lean:0,air:false,wet:0,dist:0,bump:0};this.p.y=land.height(h.x,h.z);this.got=new Set();this.berries=0;this.letters=opt.letters??0;this.stars=opt.stars??0;this.jumps=0;this.last=h;this.seen=new Set([land.land(h.x,h.z)]);this.next()}
  say(k,d={}){if(this.events.length<400)this.events.push({k,...d})}
  next(){const g=this.L.goal(this.last,this.letters+1,2+min(5,floor(this.letters/2)));if(!g){this.job=null;return}const len=g.r.len;this.job={to:g.n,from:this.last,len,par:len/(this.V.top*.6)+8,t:0,P:g.r.P,at:0};this.say('letter',{to:g.n.name,len})}
  // input: {x: -1 left to 1 right, brake, gas (1 unless told)}
  step(q={}){const p=this.p,V=this.V,L=this.L,dt=STEP;this.tick++;if(this.job)this.job.t+=dt;p.bump=max(0,p.bump-dt);const w=L.way(p.x,p.z),here=L.land(p.x,p.z),cold=LANDS[here].cold,road=w&&w.d<WIDE+.4;if(!this.seen.has(here)&&this.tick%30===0){this.seen.add(here);this.say('land',{land:here})}
    const g=L.height(p.x,p.z),low=g<WATER;let top=V.top*(road?cold&&!V.floats?mix(1,V.snow,.35):1:cold?V.snow*(V.snow>1?1:V.rough/.62):V.rough);if(low&&!V.floats)top*=.3;
    const gas=clamp(q.gas??1),sx=-sin(p.rot),sz=-cos(p.rot),up=(L.height(p.x+sx*2,p.z+sz*2)-L.height(p.x-sx*2,p.z-sz*2))/4;
    if(!p.air){if(q.brake)p.f-=min(max(p.f+3,0),26*dt);else p.f+=clamp(top*gas-p.f,-14*dt,V.push*dt*(1-.55*clamp(p.f/V.top)));p.f-=clamp(up,-.5,.5)*9*dt;p.f=clamp(p.f,-3,V.top*1.35)}
    const st=clamp(q.x??0,-1,1),k=clamp(abs(p.f)/7)*(1-.45*clamp(p.f/V.top));p.lean+=(st-p.lean)*dt*(p.air?2:7);const turn=p.lean*V.turn*k*(p.air?.35:1);p.rot-=turn*dt*sign(p.f);p.s+=(p.f*turn*V.slide*.9-p.s*(p.air?.2:mix(9,1.6,V.slide)))*dt;
    const nx=-sin(p.rot),nz=-cos(p.rot),ox=p.x,oz=p.z;p.x+=(nx*p.f-nz*p.s)*dt;p.z+=(nz*p.f+nx*p.s)*dt;p.dist+=hypot(p.x-ox,p.z-oz);
    // trees and stones
    if(p.y<g+3)for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const t of L.things(floor(p.x/26)+a,floor(p.z/26)+b)){this.touch(t,V.size*.55,nx,nz)}
    {const c=L.square(p.x,p.z);if(c<26){const i=floor(p.x/CELL),j=floor(p.z/CELL);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const t of L.houses(L.node(i+a,j+b))){this.touch(t,V.size*.5,nx,nz)}}}
    // up and down
    const n=max(L.height(p.x,p.z),V.floats?WATER+.25:-1e9),fly=V.floats?.55:0;if(!p.air){const v=(n+fly-p.y)/dt;if(v<p.vy-11*dt-2.2&&p.f>12&&!V.floats){p.air=true;p.t0=this.tick;p.vy=max(0,min(p.vy,7))}else{p.vy=mix(p.vy,v,.4);p.y=V.floats?p.y+(n+fly-p.y)*min(1,dt*7):n}}else{p.vy-=17*dt;p.y+=p.vy*dt;if(p.y<=n){p.y=n;p.air=false;const t=(this.tick-p.t0)*dt;if(t>.45){this.jumps++;this.say('land_',{t});}p.vy=0}}
    if(low&&!V.floats){p.wet+=dt;if(p.wet>1.6){const b=L.way(p.x,p.z)??{x:this.last.x,z:this.last.z};p.x=b.x;p.z=b.z;p.y=L.height(p.x,p.z);p.f=0;p.s=0;p.wet=0;this.say('wet')}else if(p.wet<dt*1.5)this.say('splash')}else p.wet=max(0,p.wet-dt);
    // on the road: berries, ramps
    if(w&&w.d<9)for(const t of L.along(w.road)){if(t.k==='lamp'||this.got.has(t.id)&&t.k==='berry')continue;const d=hypot(t.x-p.x,t.z-p.z);if(t.k==='berry'&&d<1.7&&p.y<n+2){this.got.add(t.id);this.berries++;this.say('berry',{x:t.x,z:t.z})}else if(t.k==='ramp'&&d<2.4&&!p.air&&p.f>9&&abs(cos(p.rot-t.rot))>.6&&!V.floats){p.air=true;p.t0=this.tick;p.vy=4.2+p.f*.13;p.y+=.6;this.say('ramp')}}
    if(this.got.size>4000)this.got=new Set([...this.got].slice(-2000));
    const J=this.job;if(J){if(this.tick%20===0)this.follow();if(hypot(J.to.x-p.x,J.to.z-p.z)<15&&p.f<V.top*1.4){const s=J.t<J.par?3:J.t<J.par*1.5?2:1;this.letters++;this.stars+=s;this.last=J.to;this.say('brought',{to:J.to.name,stars:s,t:J.t,land:L.land(J.to.x,J.to.z)});this.next()}}else if(this.tick%120===0)this.next()}
  // something solid. It stops a part of the speed, and then one slides around it to the nearer side: nobody sticks to a tree
  touch(t,wide,nx,nz){const p=this.p,dx=p.x-t.x,dz=p.z-t.z,d=hypot(dx,dz),r=t.r+wide,dt=STEP;if(d>=r||d<1e-4)return;p.x=t.x+dx/d*r;p.z=t.z+dz/d*r;const hit=clamp(-(nx*dx+nz*dz)/d);if(hit>.2&&p.f>5&&p.bump<=0){this.say('bump',{x:t.x,z:t.z,hard:p.f*hit});p.bump=.6}p.f*=1-hit*.6;if(hit>.05){const q=nx*dz-nz*dx>0?1:-1;p.x+=q*dz/d*5*hit*dt;p.z-=q*dx/d*5*hit*dt;p.rot-=q*hit*3*dt;p.f=max(p.f,2.5)}}
  // keeps the way in front of us, and looks for a new one when somebody has left it
  follow(){const J=this.job,p=this.p;let b=J.at,D=1e9;for(let i=max(0,J.at-3);i<min(J.P.length,J.at+22);i++){const d=hypot(J.P[i][0]-p.x,J.P[i][1]-p.z);if(d<D){D=d;b=i}}J.at=b;J.left=J.P.slice(b).reduce((a,q,i,L)=>i?a+hypot(q[0]-L[i-1][0],q[1]-L[i-1][1]):0,0);if(D>60&&this.tick%60===0){const r=this.L.route(p.x,p.z,J.to);if(r){J.P=r.P;J.at=0}}}
  ahead(m){const J=this.job;if(!J)return null;let i=J.at,s=0;while(i<J.P.length-1&&s<m){s+=hypot(J.P[i+1][0]-J.P[i][0],J.P[i+1][1]-J.P[i][1]);i++}return J.P[i]}
}
const sign=v=>v<-.5?-1:1;
// ---- a rider made of rules. care 0: perfect, 1: late and wide
export function rider(R,care=0,seed=1){let q={x:0},n=0,w=0;const r=k=>hash(k,seed,99);return()=>{const p=R.p;if(n++%(1+floor(care*10))===0){const a=R.ahead(7+abs(p.f)*.62);if(!a)q={x:0,gas:.3};else{const e=wrap(p.rot-atan2(-(a[0]-p.x),-(a[1]-p.z))),b=R.ahead(20+abs(p.f)*1.5)??a,c=abs(wrap(p.rot-atan2(-(b[0]-p.x),-(b[1]-p.z))));w=(r(n)-.5)*care*.5;q={x:clamp(e*2.6+w,-1,1),brake:c>.75&&p.f>13+7*(1-care)||abs(e)>1.2&&p.f>8,gas:c>.45?.72:1}}}return q}}
export function tour(seed,ride='bike',letters=3,care=0,most=600){const L=new Land(seed),R=new Ride(L,ride),go=rider(R,care,seedOf(seed)&255);let n=0,bumps=0,wet=0,off=0;const from=R.p;for(;n<most*60&&R.letters<letters;n++){R.step(go());for(const e of R.events){if(e.k==='bump')bumps++;if(e.k==='wet')wet++}R.events.length=0;const w=L.way(R.p.x,R.p.z);if(!w||w.d>WIDE+1)off++}return{ok:R.letters>=letters,secs:n/60,letters:R.letters,stars:R.stars,bumps,wet,off:off/n,km:R.p.dist/1000,speed:R.p.dist/(n/60),jumps:R.jumps,berries:R.berries,lands:R.seen.size,at:[R.p.x|0,R.p.z|0]}}
