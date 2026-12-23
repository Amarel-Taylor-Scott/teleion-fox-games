// Fox Trails: the rules. No drawing here. The same level and the same input always give the same run, 60 steps a second.
// A trail is a line. s is the way along it in meters, x is left and right, y is the height above the path.
// A level is a short list of patterns ("logs", "slalom", "gap" ...). layout() turns it into things that lie on the trail.
export const STEP=1/60,HALF=4.6,HEARTS=3;
const {abs,min,max,sin,floor,round,PI}=Math,clamp=(v,a,b)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const seedOf=t=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};

// ---- patterns. Each one gets P: {t: how tight, 0 easy to 1 hard, n: how many, side: -1 or 1} and puts things down with add(kind, meters from the start, x, more).
// v is the speed in meters a second, so distances are fair at every speed. Every pattern gives back its length.
const beat=(v,t)=>v*mix(1.75,.92,t);                     // the way between two demands
const row=(add,a,b,x,y=.6,n)=>{n??=max(2,round((b-a)/2.4));for(let i=0;i<n;i++){const k=n<2?0:i/(n-1);add('berry',mix(a,b,k),typeof x==='function'?x(k):x,{y:typeof y==='function'?y(k):y})}};
const arc=(add,at,v,x,n=5,h=1.9)=>row(add,at-v*.3,at+v*.42,x,k=>.6+h*sin(k*PI),n); // berries that show how to jump
export const PATTERNS={
 rest:{about:'an easy stretch with berries',teaches:'steer',ask:0,make(add,v,P,r){const L=v*2.4,a=(r()-.5)*5,b=(r()-.5)*5;row(add,3,L-3,k=>mix(a,b,k));return L}},
 weave:{about:'berries in a long wave',teaches:'steer',ask:.15,make(add,v,P){const L=v*mix(3.6,3,P.t),m=mix(2.2,3.6,P.t);row(add,2,L-2,k=>sin(k*PI*2*(P.n>3?1.5:1))*m*P.side,.6,14);return L}},
 logs:{about:'logs right across the path',teaches:'jump',ask:.35,make(add,v,P){const d=beat(v,P.t)*1.15;for(let i=0;i<P.n;i++){const s=d*(i+.8);add('log',s,0,{w:HALF+1});if(i%2===0)arc(add,s,v,0)}return d*(P.n+.4)}},
 halflogs:{about:'logs that leave one side free',teaches:'steer',ask:.3,make(add,v,P){const d=beat(v,P.t)*1.1;for(let i=0;i<P.n;i++){const s=d*(i+.8),q=(i%2?1:-1)*P.side;add('log',s,q*2.4,{w:mix(2.4,3.1,P.t)});add('berry',s,-q*3,{y:.6})}return d*(P.n+.4)}},
 branches:{about:'low branches to slide under',teaches:'duck',ask:.4,make(add,v,P){const d=beat(v,P.t)*1.2;for(let i=0;i<P.n;i++){const s=d*(i+.8);add('branch',s,0,{w:HALF+1});row(add,s-2,s+2.4,0,.35,3)}return d*(P.n+.4)}},
 overunder:{about:'over a log, under a branch',teaches:'duck',needs:['jump','duck'],ask:.65,make(add,v,P){const d=beat(v,P.t)*1.25;for(let i=0;i<P.n;i++)add((i+(P.side>0?1:0))%2?'branch':'log',d*(i+.8),0,{w:HALF+1});return d*(P.n+.4)}},
 slalom:{about:'stones to run around',teaches:'steer',ask:.4,make(add,v,P){const d=beat(v,P.t)*.95;let q=P.side;for(let i=0;i<P.n+1;i++){const s=d*(i+.8);add('rock',s,q*1.5,{r:mix(1.5,2.1,P.t)});add('berry',s,-q*2.6,{y:.6});q=-q}return d*(P.n+1.4)}},
 lanes:{about:'thorns on two of three ways',teaches:'steer',needs:['steer'],ask:.5,make(add,v,P,r){const d=beat(v,P.t)*1.3;let free=1;for(let i=0;i<P.n;i++){const s=d*(i+.9);let q=floor(r()*3);if(q===free)q=(q+1)%3;free=q;for(let k=0;k<3;k++)if(k!==free)add('thorns',s,(k-1)*3.1,{r:1.45});row(add,s-2.5,s+2.5,(free-1)*3.1,.6,3)}return d*(P.n+.6)}},
 gap:{about:'a brook to jump',teaches:'jump',ask:.45,make(add,v,P){const d=beat(v,P.t)*1.5;for(let i=0;i<P.n;i++){const s=d*(i+.7),w=v*mix(.36,.62,P.t);add('gap',s,0,{to:s+w});arc(add,s+w/2,v,0,5,2.1)}return d*(P.n+.4)}},
 stones:{about:'flat stones over wide water',teaches:'jump',needs:['jump'],ask:.7,make(add,v,P){const d=v*mix(.8,.9,P.t),n=P.n+1,a=v*.7;let x=0;add('gap',a,0,{to:a+d*(n+.62)});for(let i=0;i<n;i++){x=clamp(x+(i%2?1:-1)*P.side*mix(.9,1.7,P.t),-3,3);const s=a+d*(i+.8);add('pad',s,x,{r:v*mix(.26,.205,P.t)});add('berry',s,x,{y:.7})}return a+d*(n+.62)+v*.9}},
 plank:{about:'a narrow bridge',teaches:'steer',needs:['steer'],ask:.45,make(add,v,P){const a=v*1.2,L=v*mix(1.2,2.2,P.t),x=P.side*mix(.6,2.4,P.t);row(add,2,a,k=>x*k,.6,4);add('gap',a,0,{to:a+L});add('plank',a-.4,x,{to:a+L+.4,w:mix(1.6,1.1,P.t)});row(add,a+1,a+L-1,x);return a+L+v}},
 mushroom:{about:'a bouncy mushroom and berries up high',teaches:'bounce',ask:.3,make(add,v,P){const a=v*1.2,x=P.side*1.6;row(add,2,a-1.5,x,.6,3);add('spring',a,x,{r:1.25});row(add,a+v*.22,a+v*1.15,x,k=>1.6+3.1*sin((k*.86+.1)*PI),7);return a+v*2}},
 hedge:{about:'a hedge too high to jump. The mushroom helps',teaches:'bounce',needs:['bounce'],ask:.55,make(add,v,P){const a=v*1.5,x=P.side*mix(.6,2.2,P.t);row(add,2,a-1.5,k=>x*k,.6,4);add('spring',a,x,{r:mix(1.7,1.3,P.t)});add('hedge',a+v*.5,0,{w:HALF+1});row(add,a+v*.22,a+v*1.1,x,k=>1.6+3*sin((k*.86+.1)*PI),6);return a+v*2.1}},
 mud:{about:'mud that holds your paws, and a dry side',teaches:'steer',ask:.35,make(add,v,P){const L=v*mix(1.2,2,P.t),a=v*.8;add('mud',a,P.side*mix(1.8,1.2,P.t),{to:a+L,w:mix(2.8,3.4,P.t)});row(add,a,a+L,-P.side*3.5);return a+L+v*.7}},
 ice:{about:'ice, where turning takes time',teaches:'ice',needs:['steer'],ask:.55,make(add,v,P){const d=beat(v,P.t)*1.25,n=P.n,a=v*.6;add('ice',a,0,{to:a+d*(n+.4),w:HALF+1});let q=P.side;for(let i=0;i<n;i++){add('rock',a+d*(i+.8),q*2.2,{r:mix(1.3,1.8,P.t)});add('berry',a+d*(i+.8),-q*2.1,{y:.6});q=-q}return a+d*(n+.4)+v*.4}},
 wind:{about:'wind from the side',teaches:'wind',needs:['steer'],ask:.5,make(add,v,P){const L=v*mix(2.4,3.4,P.t),a=v*.4;add('wind',a,0,{to:a+L,push:-P.side*mix(1.6,3.1,P.t)});const d=L/3;for(let i=0;i<3;i++)add('thorns',a+d*(i+.6),-P.side*3.1,{r:1.4});row(add,a+2,a+L-2,P.side*1.7);return a+L+v*.4}},
 rollers:{about:'round logs rolling towards you',teaches:'jump',needs:['jump'],ask:.6,make(add,v,P){const d=beat(v,P.t)*1.35;for(let i=0;i<P.n;i++){const s=d*(i+1);add('roller',s,0,{w:HALF+1,pace:mix(.5,1.1,P.t)});if(i%2)arc(add,s,v,0)}return d*(P.n+.6)}},
 crossing:{about:'animals crossing the path',teaches:'steer',needs:['steer'],ask:.55,make(add,v,P,r){const d=beat(v,P.t)*1.25;let q=P.side;for(let i=0;i<P.n;i++){const s=d*(i+1),x=q*mix(.8,1.8,P.t);add('crosser',s,x,{r:mix(1.1,1.35,P.t),from:q,kind:floor(r()*3)});add('berry',s,-q*2.8,{y:.6});q=-q}return d*(P.n+.6)}},
 fork:{about:'the path splits: easy side or berry side',teaches:'choose',needs:['steer','jump'],ask:.5,make(add,v,P){const a=v*1.1,L=v*mix(2.6,3.6,P.t),q=P.side;add('wall',a,0,{to:a+L,w:.55});for(let i=0;i<3;i++){const s=a+L*(i+.6)/3;add(i%2&&P.t>.3?'branch':'log',s,q*2.7,{w:2});row(add,s+v*.18,s+v*.55,q*2.7,.6,4)}return a+L+v*.8}},
 ravine:{about:'a wide ravine. Hold jump and glide',teaches:'glide',needs:['jump'],ask:.6,make(add,v,P){const a=v*1.4,w=v*mix(.76,.98,P.t);add('gap',a,0,{to:a+w});row(add,a-v*.05,a+w+v*.05,0,k=>.9+2*sin(min(1,k*1.2)*PI*.72),7);return a+w+v*1.3}},
 kit:{about:'a lost kit waits on one side',teaches:'choose',needs:['steer'],ask:.35,make(add,v,P){const s=v*1.6;add('kit',s,P.side*2.9,{y:0});add('thorns',s,-P.side*1.2,{r:1.3});return s+v*1.1}},
 // the second book. The first one was invented and written by a small model that had only read works/README.md
 logpile:{about:'a log across the path, and a rock right behind it on one side',teaches:'steer',needs:['jump'],ask:.5,make(add,v,P){const d=beat(v,P.t)*1.25,b=v*.13;for(let i=0;i<P.n;i++){const s=d*(i+.8),q=(i%2?-1:1)*P.side;add('log',s,0,{w:HALF+1});add('rock',s+b,q*mix(1,1.4,P.t),{r:mix(1.4,1.8,P.t)});add('berry',s+b,-q*2.4,{y:.6});arc(add,s,v,-q*1.2)}return d*(P.n+.4)}},
 tunnel:{about:'a long low roof. Stay down until the end',teaches:'tunnel',needs:['duck'],ask:.5,make(add,v,P){const a=v*1.1,L=v*mix(.8,1.7,P.t);add('tunnel',a,0,{to:a+L,w:HALF+1});row(add,a+1,a+L-1,P.side*mix(0,1.6,P.t),.35);return a+L+v*.8}},
 steam:{about:'warm springs that blow left and right in turns',teaches:'steam',needs:['steer'],ask:.55,make(add,v,P){const d=beat(v,P.t)*1.45,T=mix(3,2.2,P.t);for(let i=0;i<P.n;i++){const s=d*(i+1);for(const q of [-1,1])add('steam',s,q*2.4,{r:2.32,every:T,phase:(q*P.side>0?0:T/2)+i*T*.31});add('berry',s+v*.5,(i%2?1:-1)*2.4,{y:.6})}return d*(P.n+.7)}},
 updraft:{about:'a gorge too wide to glide. Warm air carries you',teaches:'lift',needs:['glide'],ask:.65,make(add,v,P){const a=v*1.4,w=v*mix(1.7,2.5,P.t);add('gap',a,0,{to:a+w});add('lift',a+v*.3,0,{to:a+w-v*.62,w:mix(4,2.6,P.t)});row(add,a+v*.1,a+w-v*.1,0,k=>1.5+3.1*sin(min(1,k*1.05)*PI*.86),9);return a+w+v*1.4}}
};
export const LIFT=5; // how high warm air carries a fox
// a spring blows for a good third of its time, and hisses half a second before
export const blows=(e,tick)=>{const u=(tick*STEP+e.phase)%e.every;return u<e.every*.4?1:u>e.every-.5?-1:0};
export const KINDS=Object.keys(PATTERNS);

// ---- a level becomes a trail
// level: {id, world, speed, seed, segs:[[pattern, tight, many, side], ...], goal}. Every third of the way there is a fire: from there you go on after a fall.
export function layout(L){
  const T=[],v=L.speed,r=rng(seedOf(L.seed??L.id));let s=v*2.2;const fires=[0],marks=[];const third=L.segs.length/ (L.fires??3);
  L.segs.forEach(([k,t=.3,n=3,side=1],i)=>{const p=PATTERNS[k];if(!p)throw Error('no pattern '+k);
    if(i&&floor(i/third)!==floor((i-1)/third)){s+=v*.5;T.push({k:'fire',s,x:0,y:0});fires.push(s);s+=v*.9}
    const at=s;marks.push({k,s:at,i});const len=p.make((k,ds,x,m={})=>T.push({k,s:at+ds,x,y:0,seg:i,...m,...(m.to===undefined?{}:{to:at+m.to})}),v,{t,n,side},r);s=at+len});
  // three lanterns, one in every third, never on something dangerous. A lantern hangs where berries are, so it is always within reach
  const B=T.filter(e=>e.k==='berry'&&e.y>.5),len=s+v*1.6;for(let i=0;i<3;i++){const C=B.filter(e=>e.s>len*i/3+v&&e.s<=len*(i+1)/3);if(!C.length)continue;const w=C.map(e=>1+abs(e.x)+e.y*1.5);let u=r()*w.reduce((a,b)=>a+b,0),j=0;while(j<C.length-1&&(u-=w[j])>0)j++;C[j].k='lantern'}
  T.sort((a,b)=>a.s-b.s);T.forEach((e,i)=>{e.id=i});
  // looked up by the piece of the way they lie on, 8 meters each: g the ground, z zones, o everything one can touch
  const cells=Array.from({length:Math.ceil((len+80)/8)},()=>({g:[],z:[],o:[],gap:false}));for(const e of T){const G=/^(gap|pad|plank)$/.test(e.k),Z=/^(mud|ice|wind|lift|tunnel)$/.test(e.k),m=G?e.r??0:1.6;for(let c=max(0,floor((e.s-m)/8));c<=floor(((e.to??e.s)+m)/8);c++){const q=cells[c];if(!q)continue;(G?q.g:Z?q.z:q.o).push(e);if(e.k==='gap')q.gap=true}}
  return{things:T,cells,length:len,fires,marks,berries:T.filter(e=>e.k==='berry').length,lanterns:T.filter(e=>e.k==='lantern').length,kits:T.filter(e=>e.k==='kit').length}
}

// the same trail seen in a mirror: just as long, just as possible, and still nobody's old friend
export function mirror(T){for(const e of T.things){e.x=-e.x;if(e.push)e.push=-e.push;if(e.from)e.from=-e.from}return T}

// A trail of the day and twenty long roads, made of trails that were already proved. A day looks like "2026-12-24"
export const dayTrail=day=>{const r=rng(seedOf("day"+day));for(let i=0;i<9;i++)r();return{n:26+floor(r()*250),look:floor(r()*16)}}; // from the second land to the twelfth: nobody has to know the last tricks
export const ROADS=20,road=k=>Array.from({length:5},(_,j)=>(floor((k-1)/2)+j)*25+(k*7+j*5)%24+1);

// ---- running
const NONE=[]; // a copy tells nobody
const SOLID={log:.62,roller:.95,hedge:2.7,wall:3.2};      // how high you must be to pass over it
export class Run{
  constructor(level,trail=layout(level)){this.L=level;this.T=trail;this.tick=0;this.events=[];this.hits=[];this.got=new Set();this.done=false;this.falls=0;this.trips=0;this.berries=0;this.lanterns=0;this.kits=0;this.rival=0;this.dusk=-60;
    this.p={s:0,x:0,y:0,vx:0,vy:0,v:0,hearts:HEARTS,duck:0,trip:0,safe:0,glide:false,held:false,ground:true,lean:0,fall:0};}
  say(k,d={}){if(this.events!==NONE)this.events.push({k,...d})}
  copy(){const c=Object.create(Run.prototype);Object.assign(c,this,{p:{...this.p},events:NONE,got:{old:this.got,own:[],has(i){return this.own.includes(i)||this.old.has(i)},add(i){this.own.push(i)}}});return c}
  // the ground under a point: 0, or -Infinity over water that nothing bridges
  floor(s,x){const c=this.T.cells[s>>3];if(!c?.gap)return 0;let over=false;for(const e of c.g)if(e.k==='gap'){if(s>e.s+.45&&s<e.to-.6)over=true}else if(e.k==='pad'?abs(e.s-s)<e.r+.2&&abs(e.x-x)<e.r+.35:s>e.s&&s<e.to&&abs(e.x-x)<e.w+.3)return 0;return over?-Infinity:0}
  zone(k){const p=this.p,c=this.T.cells[p.s>>3];if(c)for(const e of c.z)if(e.k===k&&p.s>e.s&&p.s<e.to&&(k==='wind'||abs(e.x-p.x)<e.w))return e;return null}
  hurt(why){const p=this.p;if(p.safe>0||p.trip>0)return;this.trips++;if(this.events!==NONE)this.hits.push(p.s);p.hearts--;p.trip=.55;p.safe=1.7;this.say('trip',{why});if(p.hearts<=0)this.back('hearts')}
  back(why){const p=this.p;this.falls++;if(this.events!==NONE&&why!=='hearts')this.hits.push(p.s);this.say('back',{why});let f=0;for(const s of this.T.fires)if(s<=p.s)f=s;Object.assign(p,{s:f,x:0,y:0,vx:0,vy:0,v:0,hearts:HEARTS,duck:0,trip:0,safe:1.2,ground:true,fall:0});this.dusk=min(this.dusk,f-45);if(this.L.goal==='race')this.rival=min(this.rival,f+25)}
  // input: {x: -1 to 1, jump, duck}
  step(input={}){
    const p=this.p,L=this.L,dt=STEP;if(this.done)return;this.tick++;
    p.safe=max(0,p.safe-dt);p.trip=max(0,p.trip-dt);
    const mud=p.y<.1&&this.zone('mud'),ice=p.y<.1&&this.zone('ice'),wind=this.zone('wind');
    const want=p.trip>0?L.speed*.45:L.speed*(mud?.55:1)*(p.duck>0?1.06:1);p.v+=(want-p.v)*dt*(p.trip>0?9:2.6);
    const go=clamp(input.x??0,-1,1)*(7.6+L.speed*.12);p.vx+=(go-p.vx)*dt*(ice?1.7:p.y>.1?5:10);p.x+=(p.vx+(wind?wind.push:0))*dt;if(abs(p.x)>HALF){p.x=clamp(p.x,-HALF,HALF);p.vx*=.2}
    const s0=p.s;p.s+=p.v*dt;p.lean+=(clamp(-p.vx*.09,-1,1)-p.lean)*dt*8;
    // jump, glide, slide
    const jump=!!input.jump;
    // a jump a moment too early or too late still counts
    p.late=p.ground?.13:max(0,(p.late??0)-dt);if(jump&&!p.held){p.held=true;p.early=.14}else p.early=max(0,(p.early??0)-dt);if(p.early>0&&p.late>0&&p.trip<=0){p.early=p.late=0;p.y=max(0,p.y);p.vy=8.9;p.ground=false;p.held=true;p.duck=0;this.say('jump')}if(!jump)p.held=false;
    if(input.duck&&p.ground){if(p.duck<=0)this.say('slide');p.duck=.42}else p.duck=max(0,p.duck-dt);
    const g=this.floor(p.s,p.x);
    if(!p.ground||g<p.y){p.ground=false;p.vy-=(jump&&p.vy>0?18:30)*dt*(input.duck&&p.vy<4?1.8:1);p.glide=jump&&p.vy<0&&g<p.y&&p.y>.3&&!input.duck;if(p.glide)p.vy=max(p.vy,-3.3);if(jump&&!input.duck&&p.y>.3&&this.zone('lift')){p.vy+=(min(4.6,(LIFT-p.y)*2.2)-p.vy)*dt*7;p.glide=true;if(!p.up_)this.say('lift');p.up_=true}else p.up_=false;p.y+=p.vy*dt;
      if(p.y<=0&&g===0&&p.y>-.55){if(p.vy<-7)this.say('land');p.y=0;p.vy=0;p.ground=true;p.glide=false}
      if(p.y<-2.2){this.say('splash',{s:p.s,x:p.x});this.back('water');return}}
    // things on the way
    const tall=p.duck>0?.5:1.15;if(p.y<2.3&&p.y+tall>.85&&this.zone('tunnel'))this.hurt('tunnel');
    for(const e of this.T.cells[p.s>>3]?.o??[]){const d=abs(e.s-p.s),dx=abs(e.x-p.x);
      switch(e.k){
        case'log':case'roller':case'hedge':if(e.s>s0-.3&&e.s<=p.s+.3&&dx<e.w&&p.y<SOLID[e.k])this.hurt(e.k);break;
        case'branch':if(e.s>s0-.25&&e.s<=p.s+.25&&dx<e.w&&p.y+tall>.85&&p.y<2.3)this.hurt('branch');break;
        case'rock':case'thorns':case'crosser':if(d<e.r*.72&&dx<e.r+.12&&p.y<(e.k==='rock'?1.7:.9))this.hurt(e.k);break;
        case'steam':if(d<e.r*.6&&dx<e.r+.12&&p.y<3.4&&blows(e,this.tick)>0)this.hurt('steam');break;
        case'wall':if(p.s>e.s&&p.s<e.to&&p.y<SOLID.wall){if(s0<=e.s+.2&&dx<e.w*.7)this.hurt('wall');if(dx<e.w+.35)p.x=e.x+(p.x<e.x?-1:1)*(e.w+.35)}break;
        case'spring':if(d<.8&&dx<e.r&&p.y<.7&&p.vy<=0){p.vy=13.4;p.y=.7;p.ground=false;p.held=true;p.duck=0;this.say('spring',{id:e.id})}break;
        case'berry':case'lantern':case'kit':if(!this.got.has(e.id)&&d<.95&&dx<(e.k==='berry'?1.05:1.4)&&abs(p.y+.5-e.y)<1.35){this.got.add(e.id);this[e.k==='berry'?'berries':e.k+'s']++;this.say(e.k,{id:e.id})}break;
        case'fire':if(s0<e.s&&p.s>=e.s){this.say('fire',{id:e.id});p.hearts=HEARTS}
      }
      if(p.s<s0)return}
    if(L.goal==='race'){const k=this.T.length;this.rival+=dt*L.speed*(L.rival??.93)*(this.rival>p.s+34?.8:1);if(this.rival>=k&&p.s<k){this.done=true;this.won=false;this.say('lost',{why:'race'});return}}
    if(L.goal==='dusk'){this.dusk=max(this.dusk+dt*L.speed*(L.rival??.9),p.s-75);if(this.dusk>p.s-1.5){this.back('dusk');this.dusk=p.s-45}}
    if(p.s>=this.T.length){this.done=true;this.won=true;this.stars=1+(this.berries>=this.T.berries*.7?1:0)+(this.lanterns+this.kits>=this.T.lanterns+this.T.kits?1:0);this.say('won',{stars:this.stars,time:this.tick*STEP})}
  }
}

// ---- a player made of rules. It looks ahead on a copy of the run and takes the best of a few plans, as a person does.
// care: how it differs from a perfect player. late = steps between seeing and doing, shake = how far it misses the way it wants to go, miss = how often it overlooks a plan
export const CARE={sharp:{late:0,shake:0,miss:0},steady:{late:5,shake:.3,miss:.04},new:{late:10,shake:.6,miss:.1}};
const WAYS=[0,-1.5,1.5,-3,3,-4.3,4.3];
export function player(run,care=CARE.sharp,seed=1){
  const r=rng(seedOf('player'+seed)),queue=[];let plan={x:0,a:0},left=0;
  const act=(q,pl,k0)=>{const dx=pl.x-q.p.x,k=k0-(pl.h?1:0);/* a held button must be let go before it can jump again */if(k<0)return{x:clamp(dx*1.4,-1,1)};return{x:abs(dx)<.12?0:clamp(dx*1.4,-1,1),jump:pl.a===1&&k<5||pl.a===2&&k<70||pl.a===7&&k<27||pl.a===3&&k>=14&&k<19||pl.a===5&&k>=14&&k<80||pl.a===9&&k<200,duck:pl.a===4&&k<16||pl.a===6&&k>=14&&k<30||pl.a===8&&k<96}};
  let now=run; // where the fox will be when the next press arrives: one knows what one has already pressed
  const good=(pl,k0=0)=>{const q=now.copy(),t0=q.trips,f0=q.falls,b0=q.berries,l0=q.lanterns+q.kits;let k=0,air=!q.p.ground,land=-1;for(;(k<84||k<(pl.a===9?240:150)&&!q.p.ground)&&!q.done;k++){q.step(act(q,pl,k+k0));if(q.p.ground&&air&&q.falls===f0&&land<0)land=k;air=!q.p.ground;const open=!pl.a&&k>22&&now.p.ground||land>=0&&k-land>14;/* there will be time to think again */if(q.falls>f0)return open?-60+Math.min(30,k-Math.max(0,land))*.5:-900+k;if(q.trips>t0)return open?-50+Math.min(30,k-Math.max(0,land))*.5:-400+k*2}
    let v=(q.berries-b0)*2+(q.lanterns+q.kits-l0)*14-abs(pl.x-now.p.x)*.25-(pl.a?1.5:0)-abs(q.p.x)*.12;if(q.floor(q.p.s,q.p.x)<0&&q.p.y<.6)v-=60;return v};
  let was=true;return()=>{if(run.p.ground&&!was)left=0;was=run.p.ground;/* a landing is a reason to look again */if(--left<=0){if(queue.length){now=run.copy();now.hits=[];for(const o of queue)now.step(o)}else now=run;left=now.p.ground?9:12;const X=[];for(const x of [now.p.x,plan.x,...WAYS])if(!X.some(q=>abs(q-x)<.45))X.push(x);const A=now.p.ground?[0,1,7,2,3,5,4,6]:[0,2,7,4],Z=[0,1,2,3].flatMap(i=>now.T.cells[(now.p.s>>3)+i]?.z??[]);if(Z.some(e=>e.k==='lift'))A.push(9);if(Z.some(e=>e.k==='tunnel')&&now.p.ground)A.push(8);// to go on with what was begun is always one of the choices
    const kept=plan.k?{...plan}:null;let b=kept&&!now.p.ground?good(kept,kept.k)+4:-1e9,o=kept??plan,clean=0,keep=!!kept&&!now.p.ground;
    // calm way ahead: only the ways to run are weighed, and jumps where something hangs up high
    const c=(now.p.s+now.p.v*.2)>>3,high=[0,1,2].flatMap(i=>now.T.cells[c+i]?.o.filter(e=>e.y>1.4&&!now.got.has(e.id)).map(e=>e.x)??[]);
    for(const a of A){if(a&&clean>2&&!high.length)break;const Y=a&&clean>2?X.filter(x=>high.some(h=>abs(h-x)<1.3)):X;for(const x of Y){if(care.miss&&r()<care.miss)continue;const v=good({x,a,h:now.p.held&&now.p.ground});if(!a&&v>-30)clean++;if(v>b){b=v;keep=false;o={x,a,h:now.p.held&&now.p.ground}}}}plan={x:o.x+(r()-.5)*2*care.shake,a:o.a,h:o.h,k:keep?kept.k:0}}
    const o=act(run,plan,plan.k=(plan.k??0));plan.k++;queue.push(o);return queue.length>care.late?queue.shift():{}}
}
export function play(level,care='sharp',seed=1,most=420){const T=layout(level),run=new Run(level,T),next=player(run,CARE[care],seed);let n=0;for(;n<most*60&&!run.done&&run.falls<12;n++)run.step(next());return{ok:!!run.won,secs:run.tick*STEP,trips:run.trips,falls:run.falls,berries:run.berries/max(1,T.berries),lanterns:run.lanterns+run.kits,of:T.lanterns+T.kits,stars:run.stars??0,at:run.p.s,length:T.length,hits:run.hits,events:run.events}}
