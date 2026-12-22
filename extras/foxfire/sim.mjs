// The rules of Foxfire: Lantern Road. No drawing, no clock, no storage: the same seed and the same key presses
// always give the same run, so a scripted player can check every road (tests/road.test.mjs).
export const dt=1/120, LANE=2.1, JUMP=9.65, GRAV=24;
const {sin,cos,abs,min,max,floor,round,PI,sign}=Math;
export const clamp=(v,a=0,b=1)=>max(a,min(b,v)), mix=(a,b,k)=>a+(b-a)*k;
export const rng=s=>{let n=(Math.imul(s|0,1103515245)+231771)>>>0;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)};
const hash=(a,b)=>{let h=Math.imul(a|0,374761393)^Math.imul((b|0)+7,668265263);h=Math.imul(h^h>>>13,1274126177);return(h^h>>>16)>>>0};

// Every stretch of road has a rule of its own.
export const KINDS={
  shrine:{name:'Lantern Road',rule:'Step aside, jump and duck',pace:1,lanes:3},
  bridge:{name:'Rope Bridge',rule:'Mind the holes. The wind pushes you over',pace:.96,lanes:3},
  roofs:{name:'Roof Town',rule:'Leap from roof to roof',pace:1,lanes:3},
  river:{name:'River Stones',rule:'The fox hops by itself. Pick the next stone',pace:.92,lanes:3},
  slide:{name:'Leaf Slide',rule:'Five lanes, downhill. Fly off the ramps',pace:1.28,lanes:5},
  bamboo:{name:'Misty Bamboo',rule:'Bamboo falls. Low: jump. High: duck',pace:.97,lanes:3},
  chase:{name:'Thousand Gates',rule:'A crow stole a lamp. Lights bring you closer',pace:1.08,lanes:3}
};
export const POWERS={shield:{name:'Blue flame',text:'Takes one hit for you',time:0},magnet:{name:'Green flame',text:'Pulls lights to you',time:9},glide:{name:'White flame',text:'You fall like a feather',time:9},double:{name:'Violet flame',text:'Lights count twice',time:11}};
export const MODES={run:{name:'Run',speed:1,hearts:3,space:1},easy:{name:'Easy run',speed:.82,hearts:5,space:1.18},calm:{name:'Calm walk',speed:.7,hearts:0,space:1.35}};
export const LAP=6; // stretches from one great shrine to the next
const FORK=46, SPLIT=3.25;

// ---- the road in space: one sample a metre
export class Path{
  constructor(s0,f){this.s0=s0;this.x=[f.x];this.y=[f.y];this.z=[f.z];this.h=[f.h]}
  add(k,g){const n=this.x.length-1,h=this.h[n]+k,m=this.h[n]+k/2;this.h.push(h);this.x.push(this.x[n]+sin(m));this.z.push(this.z[n]-cos(m));this.y.push(this.y[n]+g)}
  at(s,o={}){const q=clamp(s-this.s0,0,this.x.length-1),i=min(floor(q),this.x.length-2),k=q-i,over=s-this.s0-q;
    o.h=mix(this.h[i],this.h[i+1],k);o.x=mix(this.x[i],this.x[i+1],k)+sin(o.h)*over;o.z=mix(this.z[i],this.z[i+1],k)-cos(o.h)*over;o.y=mix(this.y[i],this.y[i+1],k);return o}
  get end(){return this.s0+this.x.length-1}
}
export const paceOf=(level,mode)=>min(18.2,11.2+.52*level)*MODES[mode].speed;

// Weather belongs to a stretch and changes how it runs: rain and snow make the road slippery, wind pushes.
export function weatherOf(g){if(g.index<2||g.kind==='bamboo')return'clear';const r=g.look%100,w=r<38?'clear':r<58?'rain':r<74?'snow':r<90?'wind':'mist';if(w==='snow'&&!['shrine','roofs','slide','chase'].includes(g.kind))return'clear';if(w==='wind'&&!['shrine','roofs','chase'].includes(g.kind))return'clear';return w}
const SLIP={rain:[150,11],snow:[185,14.5]};

// ---- one stretch
export function stretch(o){ // {seed,index,kind,level,mode,s0,from,turn,fork,gift,first}
  const R=rng(hash(o.seed,o.index*8+(o.turn>0?2:o.turn<0?1:0))),K=KINDS[o.kind],v=paceOf(o.level,o.mode)*K.pace,m=MODES[o.mode],hard=clamp(o.level/14);
  const T=max(.98,1.72-.052*o.level)*m.space*(o.kind==='slide'?1.05:1),half=(K.lanes-1)/2,pick=a=>a[floor(R()*a.length)],span=(a,b)=>a+(b-a)*R();
  const len=round(v*(o.first?17.5:o.kind==='chase'?17:span(13.5,16.5))+(o.fork?FORK:0)),s0=o.s0,s1=s0+len,items=[],gaps=[],gusts=[],stones=[];
  const seg={...o,name:K.name,lanes:K.lanes,v,len,s1,items,gaps,gusts,stones,water:null,roofs:[],forkAt:o.fork?s1-FORK:Infinity,look:floor(R()*1e6)};seg.weather=weatherOf(seg);const windy=seg.weather==='wind';
  const put=(s,lane,act,x={})=>items.push({s,lane,act,...x}),light=(s,lane,y=.85)=>put(s,lane,'light',{y});
  const last=(o.fork?s1-FORK:s1)-v*1.25;let s=s0+v*(o.gift||o.index===0?2.1:1.75),lane=0,n=0;
  const trail=(a,b,la,lb,arc)=>{const c=max(3,round((b-a)/2.9));for(let i=1;i<=c;i++){const k=i/(c+1),q=a+(b-a)*k,e=clamp((k-.25)/.5);if(e>.01&&e<.99&&la!==lb)continue;light(q,e<.5?la:lb,.85)}
    if(arc)for(const j of [-1,0,1])light(b+j*2.1,lb,2.3-abs(j)*.45)};
  if(o.gift){put(s0+v*1.05,0,o.gift==='heart'?'heart':o.gift==='lights'?'purse':'power',{kind:o.gift,y:1})}
  // rows: a wall of lanes with at least one way through. The lights show one of the ways.
  const row=(acts,skip)=>{ // acts: one entry per lane, null is open
    const ways=acts.map((a,i)=>a==='dodge'?null:i-half).filter(x=>x!==null),near=ways.filter(w=>abs(w-lane)<=(T>1.15?2:1)),to=pick(near.length?near:ways);
    acts.forEach((a,i)=>a&&put(s,i-half,a,{row:n}));const a=acts[to+half];
    if(!skip)trail(s-v*T*.8,s,lane,to,a==='jump');lane=to;n++};
  const all=a=>Array(K.lanes).fill(a),walls=c=>{const a=all(null),free=floor(R()*K.lanes);let k=0;for(const i of [...a.keys()].sort(()=>R()-.5)){if(i!==free&&k<c){a[i]='dodge';k++}}return a};
  const mixed=()=>{const a=[pick(['jump','duck']),'dodge',pick([null,'jump','duck'])];return a.sort(()=>R()-.5)};
  const gapAll=(sec,drop=0)=>{const L=v*sec;gaps.push({s,len:L,lanes:null,drop});for(const j of [-1,0,1])light(s+L/2+j*2.2,lane,2.2-abs(j)*.5);n++;s+=L};
  const spare=()=>{if(n%5===4)s+=v*T*.55}; // a breath after every phrase
  if(o.first){ // the first seconds teach by doing: aside, jump, duck
    const rows=[[null,'dodge','dodge'],all('jump'),all('duck'),['dodge','dodge',null],['dodge',null,'dodge'],all('jump'),mixed()];s=s0+v*2.6;for(const r of rows){if(s>last)break;row(r);s+=v*max(T,1.9)}
  }else if(o.kind==='river'){
    const step=v*.6*m.space**.5,a=s;s+=step*.5;seg.water=[a-1,a-1];let j=0,wide=0;
    while(s<last-step){const far=wide>3&&R()<.2+.12*hard&&j>4;if(far){stones.push({s,lanes:[]});light(s,lane,3.1);wide=0;s+=step}
      const b=clamp(lane+pick(j<2?[0]:[-1,0,1,-1,1]),-1,1),L=[b];if(R()<.55-.25*hard){const x=clamp(b+pick([-1,1]),-1,1);if(x!==b)L.push(x)}
      stones.push({s,lanes:L});if(far||R()<.72)light(s,b,.95);lane=b;j++;wide++;s+=step}
    seg.water[1]=s-step*.35;seg.step=step;
  }else while(s<last){
    const r=R();
    if(o.kind==='shrine')row(r<.38?walls(2):r<.55?all('jump'):r<.7?all('duck'):r<.76?walls(1):mixed());
    if(o.kind==='bamboo')row(r<.33?all('jump'):r<.66?all('duck'):r<.8?walls(2):mixed());
    if(o.kind==='chase')row(r<.62-.3*hard?walls(1):walls(2));
    if(o.kind==='bridge'){
      if(r<.2)gapAll(.36);
      else if(r<.74){const a=walls(r<.42?1:2),L=[];a.forEach((x,i)=>x&&L.push(i-1));const free=[-1,0,1].filter(x=>!L.includes(x)),to=free.sort((p,q)=>abs(p-lane)-abs(q-lane))[0];trail(s-v*T*.8,s,lane,to);lane=to;const ln=span(4.2,6.5);gaps.push({s,len:ln,lanes:L});n++;s+=ln}
      else row(r<.88?all('duck'):walls(1));
      if(n%3===2&&s+v*1.5<last){const dir=pick([-1,1]);s+=v*.75;gusts.push({s,dir});lane=clamp(lane+dir,-1,1);s+=v*.25}
    }
    if(o.kind==='roofs'){
      if(n%3===2)gapAll(span(.34,.43),span(-1.9,.5));else row(r<.45?walls(r<.2?1:2):r<.72?all('duck'):mixed());
    }
    if(o.kind==='slide'){
      if(r<.2){const to=clamp(lane+pick([-1,0,1]),-2,2);put(s,to,'ramp');for(let j=0;j<6;j++)light(s+v*(.18+j*.13),to,1.2+4*(j/5)*(1-j/5)*2.2);lane=to;n++;s+=v*.55}
      else if(r<.4){const to=clamp(lane+pick([-1,1,-2,2]),-2,2);trail(s-v*T*.7,s,lane,to);put(s,to,'gate');lane=to;n++}
      else if(r<.6){const a=all('jump');a[floor(R()*5)]='dodge';row(a)}
      else row(walls(3));
    }
    if(windy&&n%3===1&&s+v*2.4<last){const dir=pick([-1,1]);s+=v*.8;gusts.push({s,dir});lane=clamp(lane+dir,-1,1);s+=v*.3}
    s+=v*T;spare();
  }
  if(o.index>0&&!o.first&&o.kind!=='river'){ // one flame a stretch, a little off the way
    const spot=s0+len*span(.35,.6),free=items.filter(i=>['dodge','jump','duck','ramp'].includes(i.act)),q=[0,2,4,6,8,-2,-4].map(d=>spot+d).find(x=>!free.some(i=>abs(i.s-x)<v*.36)&&!gaps.some(g=>x>g.s-4&&x<g.s+g.len+4));
    if(q)put(q,pick([-1,0,1]),R()<.13?'heart':'power',{kind:R()<.13?'heart':pick(Object.keys(POWERS)),y:1});
    for(const i of items)if(i.act==='power'&&i.kind==='heart')i.act='heart';
  }
  items.sort((a,b)=>a.s-b.s);
  if(o.kind==='chase'){const L=items.filter(i=>i.act==='light').length;seg.need=max(8,round(L*(o.mode==='run'?.62:.45)))}
  // the line through the land
  const P=seg.path=new Path(s0,o.from),K1=[];let h=o.from.h,q=0;const bend=(d,l)=>{l=round(l);for(let i=0;i<l;i++)K1.push(d/l*(1-cos(2*PI*(i+.5)/l)));h+=d;q+=l};
  if(o.turn)bend(o.turn*.8,56);else for(let i=0;i<14;i++){K1.push(0);q++}
  const wild={shrine:.8,bridge:.3,roofs:.55,river:.6,slide:.9,bamboo:.9,chase:.8}[o.kind],stop=len-(o.fork?FORK+12:14);
  while(q<stop){const d=clamp((R()<.5?-1:1)*span(.35,1)*wild+(-h)*.45,-1.05,1.05),l=abs(d)*58+14;if(q+l>stop)break;bend(d,l);for(let i=0,k=span(4,22);i<k&&q<stop;i++,q++)K1.push(0)}
  const p1=R()*6,inGap=x=>gaps.find(g=>g.drop&&x>=g.s&&x<g.s+g.len);
  for(let i=0;i<len;i++){const x=s0+i+.5,e=clamp((i-6)/22)*clamp((len-i-6)/22);let g=0;
    if(o.kind==='slide')g=-.24*e+.05*sin(i*.12)*e;else if(o.kind==='shrine'||o.kind==='bamboo'||o.kind==='chase')g=.055*sin(i*.055+p1)*e;else if(o.kind==='bridge')g=-.05*cos(PI*i/len)*e;else if(o.kind==='roofs'){const G=inGap(x);g=G?G.drop/G.len:0}
    P.add(K1[i]??0,g)}
  return seg;
}
// two roads leave a fork; each starts beside the other
const beside=(f,d)=>({x:f.x+cos(f.h)*d,z:f.z+sin(f.h)*d,y:f.y,h:f.h});

export class Run{
  constructor({seed=1,mode='run',teach=false,start=0,time=1,plan=null}={}){this.plan=plan;
    Object.assign(this,{seed,mode,teach,clock:0,s:0,u:0,lane:0,du:0,y:0,vy:0,duck:0,dist:0,hearts:MODES[mode].hearts,most:MODES[mode].hearts,lights:0,streak:0,points:0,charge:0,boost:0,boostTime:3.4*time,powerTime:time,shield:0,magnet:0,glide:0,double:0,
      guard:0,hurt:0,lift:0,buffer:0,coyote:0,hop:null,cursor:0,end:'',events:[],since:9,left:0,near:0,catch:0,caught:false,chosen:[]});
    this.stats={lights:0,jumps:0,ducks:0,close:0,flares:0,stretches:0,clean:0,caught:0,powers:0,forks:0,gates:0,ramps:0,hits:0,leaps:0,shrines:0,smash:0,kinds:{}};this.hitsHere=0;
    this.segs=[];this.options=null;this.order=rng(hash(seed,99));this.next(start);this.speed=paceOf(start,mode)*.6;this.at=this.segs[0];this.grow()}
  kindFor(index,not=[]){if(this.plan?.[index]&&!not.length)return this.plan[index];const L=index%LAP;if(index===0)return'shrine';if(L===LAP-1)return'chase';const past=this.segs.slice(-3).map(g=>g.kind),pool=['bridge','roofs','river','slide','bamboo','shrine'].filter(k=>!not.includes(k)),fresh=pool.filter(k=>!past.includes(k)),seen=this.seen??={},least=min(...fresh.map(k=>seen[k]??0)),b=fresh.filter(k=>(seen[k]??0)===least);return b[floor(this.order()*b.length)]}
  // build the road ahead: a plain stretch, or two to choose from
  next(start=0){
    const prev=this.segs.at(-1),index=prev?prev.index+1:start,L=index%LAP,base={seed:this.seed,mode:this.mode,level:index,index,s0:prev?.s1??0},fork=L===1||L===3,from=prev?prev.path.at(prev.s1):{x:0,y:0,z:0,h:0};
    if(prev?.fork){const a=this.kindFor(index),b=this.kindFor(index,[a]),gifts=['heart','lights',...Object.keys(POWERS)].sort(()=>this.order()-.5);
      this.options=[[-1,a,gifts[0]],[1,b,gifts[1]]].map(([turn,kind,gift])=>stretch({...base,kind,turn,gift,fork,from:beside(from,turn*SPLIT)}));return}
    const kind=this.kindFor(index);(this.seen??={})[kind]=(this.seen[kind]??0)+1;this.segs.push(stretch({...base,kind,from,fork,first:index===0}))}
  grow(){while(!this.options&&this.segs.at(-1).s1-this.s<330)this.next()}
  choose(){const i=this.u<-.05?0:this.u>.05?1:this.left<0?0:1,g=this.options[i];this.options=null;this.lost=null;(this.seen??={})[g.kind]=(this.seen[g.kind]??0)+1;this.segs.push(g);this.u-=(i?1:-1)*SPLIT;this.lane=clamp(round(this.u/LANE),-1,1);this.stats.forks++;this.chosen.push(i);this.emit('fork',{side:i})}
  get score(){return floor(this.dist*2)+this.points}
  get half(){return this.at.kind==='slide'?this.s<this.at.s1-this.at.v*1.1?2:1:this.s>this.at.forkAt+6?2:1}
  frame(s,o){let g=this.at;if(s<g.s0)g=this.segs.find(x=>s<x.s1)??g;else if(s>=g.s1)g=this.segs.find(x=>s>=x.s0&&s<x.s1)??this.segs.at(-1);return g.path.at(s,o)}
  emit(kind,x={}){this.events.push({kind,s:this.s,u:this.u,y:this.y,...x})}
  input(k){if(this.end)return;
    if(k==='left'||k==='right'){const d=k==='left'?-1:1,to=clamp(this.lane+d,-this.half,this.half);if(to!==this.lane){this.from=this.lane;this.lane=to;this.since=0;this.left=d;this.emit('step')}}
    else if(k==='jump')this.buffer=this.hop?.7:.16;
    else if(k==='duck'){if(this.y>.05&&!this.hop)this.vy=-15;this.duck=.62;this.stats.ducks++;this.emit('duck')}
    else if(k==='flame'&&this.charge>=1&&this.boost<=0){this.charge=0;this.boost=this.boostTime;this.stats.flares++;this.emit('flare')}}
  get airborne(){return this.y>.02}
  hit(why){
    if(this.guard>0||this.boost>0)return false;
    if(this.shield){this.shield=0;this.guard=1;this.emit('shield',{why});return true}
    this.stats.hits++;this.hitsHere++;this.guard=1.7;this.hurt=.45;this.streak=0;this.catch=max(0,this.catch-.12);
    if(this.mode!=='calm'){if(!(this.teach&&this.at.index===0))this.hearts--;this.speed*=.8}
    this.emit('hurt',{why});if(this.mode!=='calm'&&this.hearts<=0){this.end='lost';this.why=why;this.emit('lost')}return true}
  fall(why){this.hit(why)||(this.guard=max(this.guard,1));this.lift=.9;this.hop=null;this.vy=5;this.emit('fall',{why})}
  gapAt(s=this.s){for(const g of this.at.gaps){if(s<g.s+.3)return null;if(s<g.s+g.len-.35&&(!g.lanes||g.lanes.some(l=>abs(this.u-l*LANE)<.78)))return g}return null}
  step(){
    if(this.end)return;this.clock++;this.since+=dt;
    for(const k of ['guard','hurt','boost','magnet','glide','double','duck','lift','coyote'])if(this[k]>0)this[k]=max(0,this[k]-dt);
    const A=this.at,fire=this.boost>0;
    // along the road
    const want=A.v*(1+(fire?.24:0))*(this.s<14&&this.at.index===0?.8:1);this.speed+=(want-this.speed)*dt*2.6;const ds=this.speed*dt;this.s+=ds;this.dist+=ds;
    // across it
    this.lane=clamp(this.lane,-this.half,this.half);const [pull,grip]=!fire&&!A.water&&SLIP[A.weather]||[330,31];this.du+=((this.lane*LANE-this.u)*pull-grip*this.du)*dt;this.u+=this.du*dt;
    // wind
    for(const g of A.gusts)if(!g.done&&this.s>=g.s){g.done=true;if(!fire){this.lane=clamp(this.lane+g.dir,-1,1);this.left=g.dir;this.since=9}this.emit('gust',{dir:g.dir})}
    this.buffer=max(0,this.buffer-dt);this.vertical(A,fire);
    // things on the road
    while(this.cursor<A.items.length&&A.items[this.cursor].s<=this.s+.1){this.meet(A.items[this.cursor++],A,fire);if(this.end)return}
    if(this.magnet>0||fire)for(let i=this.cursor;i<A.items.length&&A.items[i].s<this.s+5;i++){const it=A.items[i];if(it.act==='light'&&!it.got)this.take(it)}
    // the crow
    if(A.kind==='chase'&&!this.caught&&this.catch>=1){this.caught=true;this.stats.caught++;this.points+=500;this.gain(25);for(const i of A.items)if(i.act==='dodge'&&i.s>this.s)i.gone=true;this.emit('caught')}
    if(this.s>=A.s1)this.pass(A);if(this.segs[0].s1<this.s-60)this.segs.shift();this.grow()}
  vertical(A,fire){
    if(A.water&&this.s>=A.water[0]&&this.s<A.water[1]&&!(this.lift>0)){ // stones: hop after hop
      if(!this.hop){let j=A.stones.findIndex(q=>q.s>this.s+1);if(j<0){this.ground(A,fire);return}this.hop={a:this.s,b:A.stones[j].s,j,h:.8,y0:this.y};this.vy=0}
      const h=this.hop,k=clamp((this.s-h.a)/(h.b-h.a));this.y=h.y0*(1-k)+4*h.h*k*(1-k);
      if(k>=1){const q=A.stones[h.j],on=q.lanes.some(l=>abs(this.u-l*LANE)<1.02);this.y=0;
        if(!on&&!fire&&this.guard<=0){this.fall('water');return}
        const big=this.buffer>0;this.buffer=0;const to=A.stones[h.j+(big?2:1)]??(big?A.stones[h.j+1]:null);if(big){this.stats.leaps++;this.stats.jumps++}this.emit(big?'jump':'hop',{lane:round(this.u/LANE)});
        if(!to){this.hop=null;this.vy=6.5;this.y=.02;return}this.hop={a:this.s,b:to.s,j:A.stones.indexOf(to),h:big?2.3:.85,y0:0}}
      return}
    if(this.hop){this.hop=null;this.vy=min(this.vy,2)}
    if(this.lift>0){this.y+=(2.3-this.y)*dt*7;this.vy=0;if(this.lift<.05&&(this.gapAt(this.s+2)||A.water&&this.s>=A.water[0]&&this.s<A.water[1]&&false))this.lift=.12;return}
    this.ground(A,fire)}
  ground(A,fire){
    const hole=!fire&&this.gapAt(),low=this.y<=0;
    if(low&&!hole)this.coyote=.1;
    if((low&&!hole||low&&this.coyote>0)&&this.buffer>0){this.buffer=0;this.coyote=0;this.vy=JUMP;this.y=.001;this.duck=0;this.stats.jumps++;this.emit('jump')}
    else if(low&&hole&&this.coyote<=0){this.guard>0?this.lift=.35:this.fall('gap');return}
    if(this.y>0||this.vy>0){this.vy-=GRAV*dt;if(this.glide>0&&this.vy<-2.6&&this.duck<=0)this.vy=-2.6;this.y+=this.vy*dt;if(this.y<=0){if(this.vy<-3)this.emit('land');this.y=0;this.vy=0}}}
  gain(n){n*=this.double>0?2:1;this.lights+=n;this.stats.lights+=n;return n}
  take(i){i.got=true;this.streak++;const n=this.gain(1);this.points+=5*n*(1+min(4,floor(this.streak/12)));if(this.boost<=0&&this.charge<1){this.charge=min(1,this.charge+1/22);if(this.charge>=1){this.charge=1;this.emit('ready')}}
    if(this.at.kind==='chase'&&!this.caught)this.catch=min(1,this.catch+1/this.at.need);this.emit('light',{s:i.s,u:i.lane*LANE,y:i.y})}
  meet(i,A,fire){
    if(i.got||i.gone)return;const dx=abs(this.u-i.lane*LANE);
    if(i.act==='light'){if(dx<1.1&&abs(this.y+.85-i.y)<1.4)this.take(i);else this.streak=max(0,this.streak-1);return}
    if(i.act==='power'||i.act==='heart'||i.act==='purse'){if(dx>1.2||this.y>2.4)return;i.got=true;this.points+=50;
      if(i.act==='heart'){if(this.hearts<this.most)this.hearts++;else this.gain(10)}else if(i.act==='purse')this.gain(20);else{this.stats.powers++;this[i.kind]=i.kind==='shield'?1:POWERS[i.kind].time*this.powerTime}
      this.emit('gift',{gift:i.act==='power'?i.kind:i.act,s:i.s});return}
    if(i.act==='ramp'){if(dx<1.15&&this.y<.5){this.vy=12.4;this.y=.02;this.stats.ramps++;this.points+=60;this.emit('ramp')}return}
    if(i.act==='gate'){if(dx<1.1){i.got=true;this.stats.gates++;this.points+=80;this.speed+=2.2;this.emit('gate',{s:i.s})}return}
    const flat=i.act==='dodge';
    if(dx<1.02&&(flat?this.y<2.35:i.act==='jump'?this.y<.8:this.duck<=0&&this.y<2.5)){
      if(fire){i.got=true;this.stats.smash++;this.points+=60;this.emit('smash',{s:i.s,u:i.lane*LANE});return}
      if(this.hit(i.act))i.bumped=true;return}
    if(flat&&this.since<.34&&this.from===i.lane&&this.near!==i.row){this.near=i.row;this.stats.close++;this.points+=40;this.charge=min(1,this.charge+.05);this.emit('close')}}
  pass(A){
    const clean=this.hitsHere===0;this.stats.stretches++;this.stats.kinds[A.kind]=(this.stats.kinds[A.kind]??0)+1;if(clean){this.stats.clean++;this.points+=150}
    this.hitsHere=0;this.cursor=0;this.hop=null;const great=A.index%LAP===LAP-1;this.catch=0;this.caught=false;
    if(this.options)this.choose();else if(!this.segs.includes(A)||this.segs.at(-1)===A)this.next();
    this.at=this.segs[this.segs.indexOf(A)+1];
    if(great){this.stats.shrines++;this.points+=1000;if(this.hearts<this.most)this.hearts++;this.emit('shrine',{n:this.stats.shrines})}
    this.emit('stretch',{seg:this.at,clean,was:A.kind})}
}

// ---- a player made of simple rules. It sees only what stands on the road.
// react: seconds before a row at which it starts to act. slip: how often it does nothing. rand: its own dice.
export function guide(r,{react=1.1,slip=0,rand=()=>1}={}){
  const m=r.bot??={},A=r.at,v=r.speed;if(r.end)return;
  if(r.charge>=1&&r.hearts<3&&r.boost<=0)r.input('flame');
  if(A.water&&r.s<A.water[1]&&A.stones.length&&r.s>A.stones[0].s-v*.8){
    const j=r.hop?r.hop.j:0,q=A.stones[j],w=A.stones[j+1],id=A.index*1000+j;if(!q)return;if(m.id!==id){m.id=id;m.skip=rand()<slip;m.pressed=false}
    if(m.skip)return;if(q.lanes.length&&!q.lanes.includes(r.lane)){const to=q.lanes.slice().sort((a,b)=>abs(a-r.lane)-abs(b-r.lane))[0];r.input(to<r.lane?'left':'right')}
    if(r.hop&&w&&!w.lanes.length&&!m.pressed&&(r.s-r.hop.a)/(r.hop.b-r.hop.a)>.4){m.pressed=true;r.input('jump')}return}
  // fork: take the side that is nearer
  if(r.options&&r.s>A.forkAt+8){const side=r.want??(r.lane<0?-1:r.lane>0?1:r.seed%2?1:-1);if(sign(r.lane)!==side||abs(r.lane)<1)r.input(side<0?'left':'right');return}
  let row=null;const need={},half=A.lanes===5?2:1;
  for(let i=r.cursor;i<A.items.length;i++){const t=A.items[i];if(!['dodge','jump','duck'].includes(t.act)||t.gone)continue;if(row===null)row=t.s;if(t.s>row+.5)break;need[t.lane]=t.act}
  const g=A.gaps.find(g=>g.s+g.len>r.s+.2);
  if(g&&(row===null||g.s<row)){row=g.s;for(const k in need)delete need[k];for(let l=-half;l<=half;l++)if(!g.lanes||g.lanes.includes(l))need[l]=g.lanes?'dodge':'gap'}
  const wind=A.gusts.find(w=>!w.done);if(wind&&row!==null&&wind.s<row&&row-r.s>v*.35)return;
  if(row===null)return;const t=(row-r.s)/v;if(t>react)return;
  if(m.id!==A.index*1e5+floor(row)){m.id=A.index*1e5+floor(row);m.skip=rand()<slip;m.done=0}if(m.skip)return;
  const cost=l=>need[l]==='dodge'?99:abs(l-r.lane)+(need[l]?.6:0)-(A.items.some((i,k)=>k>=r.cursor&&i.act==='light'&&i.lane===l&&abs(i.s-row)<4)?.5:0);
  let best=r.lane;for(let l=-half;l<=half;l++)if(cost(l)<cost(best)-.01)best=l;
  if(best!==r.lane&&r.since>.09){r.input(best<r.lane?'left':'right');return}
  const a=need[r.lane];if(a==='jump'&&t<.36&&!m.done&&!r.airborne){m.done=1;r.input('jump')}if(a==='gap'&&t<.13&&!m.done&&!r.airborne){m.done=1;r.input('jump')}if(a==='duck'&&t<.3&&!m.done){m.done=1;r.input('duck')}
}
