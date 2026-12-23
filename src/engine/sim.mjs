import {apart} from './bodies.mjs';
import {prepare as movesPrepare,before as movesFirst,after as movesAfter,roll as rollNow} from './moves.mjs';
import {KINDS,watch,careful} from './kinds.mjs';import {roundOf,lay} from './rounds.mjs';
// World Foundry simulation. Fixed 60 steps a second, seeded, no drawing. The same seed and input give the same world.
import {Graph} from './graph.mjs';import {gait} from './gait.mjs';
export const STEP=1/60, RADIUS=112, LOW=1.7; // solids lower than LOW can be stood on
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const seedOf=t=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const {sin,cos,hypot,atan2,PI,floor,min,max,exp,abs,sign}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
const turn=(a,b,k)=>{let d=(b-a+PI)%(2*PI);if(d<0)d+=2*PI;return a+(d-PI)*k};
const nearestOf=(p,L,r)=>{let b=r,v=null;for(const e of L){const d=hypot(e.x-p.x,e.z-p.z);if(d<b){b=d;v=e}}return v};
export function land(seed,T){
  const P=(x,y)=>{let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^seed;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
  const noise=(x,y)=>{const i=floor(x),j=floor(y),u=ease(x-i),v=ease(y-j);return mix(mix(P(i,j),P(i+1,j),u),mix(P(i,j+1),P(i+1,j+1),u),v)};
  const fbm=(x,y)=>noise(x,y)*.55+noise(x*2.1+9,y*2.1)*.28+noise(x*4.3,y*4.3+5)*.17;
  const river=T.river>0?z=>40+sin(z*.028+seed%7)*13+sin(z*.061)*5:()=>1e4;
  // a kingdom: more than one valley wide, with regions that have a height and colors of their own, and roads between them
  const S=T.scale||1,places=Object.values(T.regions??{}),roads=places.map(p=>[p.from?.[0]??0,p.from?.[1]??0,p.x,p.z]);
  const road=(x,z)=>{let b=1e3;for(const [a,c,e,f] of roads){const u=e-a,v=f-c,t=clamp(((x-a)*u+(z-c)*v)/(u*u+v*v)),w=sin(t*PI)*sin(t*9+a+f)*6,n=hypot(u,v);b=min(b,hypot(x-a-u*t+v/n*w,z-c-v*t-u/n*w))}return b};
  const path=places.length?road:(x,z)=>abs(x-sin(z*.045)*7*clamp((abs(z)-6)/20));
  const size=T.size??RADIUS*S;
  const height=(x,z)=>{
    const d=hypot(x,z);
    if(T.shape==='slope')return z*T.tilt+(noise(x*.05,z*.05)-.5)*2.4+ease(clamp((abs(x)-11)/9))*7;
    if(T.shape==='lake'){const isle=min(hypot(x,z-T.isle),hypot(x,z+T.isle));return mix(T.home,T.water-3,ease(clamp((isle-5)/3)))+(fbm(x*.08,z*.08)-.5)*.5+ease(clamp((d-size)/16))*(12-T.water)}
    if(T.shape==='arena')return T.home+(fbm(x*.05,z*.05)-.5)*T.bumps*ease(clamp((d-size*.55)/9))+ease(clamp((d-size)/14))*9;
    let h=(fbm(x*.021+40,z*.021+40)-.46)*T.hills+(noise(x*.09,z*.09)-.5)*T.bumps;
    h=mix(h,T.home,ease(clamp(1-(d-9)/18)));
    h=mix(h,h*.35+T.home*.65,ease(clamp(1-(path(x,z)-1.5)/8))*clamp(1-(d-80*S)/20));
    for(const p of places)h=mix(h,T.home+(p.up??0)+(noise(x*.07,z*.07)-.5)*1.4,ease(clamp(1-(hypot(x-p.x,z-p.z)-(p.r??16))/24)));
    if(T.river>0)h=mix(h,T.water-1.5,ease(clamp(1-(abs(x-river(z))-T.river*.35)/(T.river*.9))));
    return h+ease(clamp((d-(RADIUS*S-22))/34))*11*(S>1?1.8:1)
  };
  // Heights are read from a grid, so a step does not recompute noise for every animal.
  // Relief: ways, lakes and rivers a place cuts into its ground. Each is a line with a width, a soft edge and a height.
  const cuts=Object.values(T.relief??{}).map(c=>{const X=c.p.map(p=>p[0]),Z=c.p.map(p=>p[1]),m=c.r+c.e;return{...c,x0:min(...X)-m,x1:max(...X)+m,z0:min(...Z)-m,z1:max(...Z)+m}});
  const cut=(x,z)=>{let h=height(x,z);for(const c of cuts){if(x<c.x0||x>c.x1||z<c.z0||z>c.z1)continue;let d=1e9;for(let i=0;i<c.p.length;i++){const [ax,az]=c.p[i],[bx,bz]=c.p[min(i+1,c.p.length-1)],l=(bx-ax)**2+(bz-az)**2,t=l?clamp(((x-ax)*(bx-ax)+(z-az)*(bz-az))/l):0;d=min(d,hypot(x-ax-(bx-ax)*t,z-az-(bz-az)*t))}h=mix(h,c.h,ease(clamp(1-(d-c.r)/c.e)))}return h};
  const G=1.2,N=Math.round(250*S),O=-G*N/2,grid=new Float32Array((N+1)*(N+1));for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)grid[j*(N+1)+i]=cut(O+i*G,O+j*G);
  const quick=(x,z)=>{const u=clamp((x-O)/G,0,N-.001),v=clamp((z-O)/G,0,N-.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*(N+1)+i;return(grid[k]*(1-a)+grid[k+1]*a)*(1-b)+(grid[k+N+1]*(1-a)+grid[k+N+2]*a)*b};
  const rim=T.shape==='slope'?16:T.shape==='basin'||!T.shape?RADIUS*S-12:size;
  return {regions:places,scale:S,height:quick,noise,fbm,path,river,rim,slope:T.shape==='slope'}
}
export class World{
  // A world is one place with its things, its tasks and one hero. Realms and minigames are both places.
  constructor(onto,place,seed='fox',opts={}){
    this.o=onto;this.place=place;this.seed=seedOf(seed+'|'+place+'|'+(opts.round??0)+(opts.stage===undefined?'':'|round '+opts.stage));this.rand=rng(this.seed);
    for(const [k,c] of [['terrain','Terrain'],['sky','Sky'],['weather','Weather'],['arena','Arena'],['tale','Tale']])this[k]=onto.part(place,c);
    // played alone, a small game has rounds: see rounds.mjs. Without `stage` nothing here changes
    const G=this.stage=opts.stage===undefined||!this.arena?null:roundOf(this.arena.like||place,onto.part(onto.links(place,'has_task')[0],'Task').kind,opts.stage);if(G){this.round=opts.stage;this.arena={...this.arena,seconds:G.seconds};this.terrain={...this.terrain,...G.terrain};this.sky={...this.sky,...G.sky}}
    if(opts.star){const h=k=>seedOf(opts.star+'#'+k)/4294967296;this.star={address:opts.star,gravity:[.32,.5,.75,1,1.35][floor(h(1)*5)],hue:h(2)};this.terrain={...this.terrain,hills:this.terrain.hills*(.5+h(3)*1.2)}}
    this.land=land(this.seed,{...this.terrain,relief:onto.part(place,'Relief')?.list});this.tick=0;this.events=[];this.list=[];this.rain=0;this.stormIn=Infinity;this.done=false;this.won=new Set(opts.won??[]);this.pack=opts.pack??{};this.found=opts.found??[];this.did={};this.sideDone=new Set(opts.side??[]);this.saved=!!opts.saved;
    const T=this.terrain;this.water=this.saved||T.start_water===0?T.water:T.start_water;this.waterTo=this.water;this.smoke=this.saved?0:this.sky.smoke;this.smokeTo=this.smoke;this.glow=0;this.beam=null;this.scent=0;
    this.parts=new Map();this.graph=new Graph(onto.relations);this.scatter(opts.scale??1);
    const sx=T.shape==='slope'?0:0,sz=T.shape==='slope'?T.size*.88:T.shape==='lake'?T.isle:this.arena?T.size*.55:3;this.start=[sx,sz];
    const p=this.player=this.add(opts.hero??'RedFox',sx,sz,0);Object.assign(p,{hero:true,air:0,vy:0,lean:0,bucket:0,mode:'walk',spin:0,leap:0,rest:100,food:100,drink:100,...opts.needs,warm:this.info(p.type).Warm?.most??100});
    // skills are patches on this one fox, not on its kind
    const H=structuredClone(this.info(p.type));for(const k of opts.skills??[])for(const [c,f] of Object.entries(onto.part(k,'Skill')?.changes??{}))Object.assign(H[c]??={},f);if(opts.fair){const E=this.info('Rowan');for(const c of ['Move','Jump','Warm','Powers','Needs'])H[c]=structuredClone(E[c])}this.heroInfo=H;p.warm=H.Warm?.most??100;this.kits=opts.kits??[];
    const nest=this.list.find(e=>e.type==='Nest');if(nest){this.nest=nest;nest.on=!!opts.nest;if(opts.nest){[nest.x,nest.z]=opts.nest;nest.y=this.land.height(nest.x,nest.z);if(opts.wake){p.x=nest.x;p.z=nest.z+1.2;p.y=this.land.height(p.x,p.z);this.start=[p.x,p.z]}}}
    this.love=onto.links(p.type,'loves')[0]??null;(opts.company??[]).forEach((c,i)=>this.join(this.add(c,sx-1.4+2.8*i,sz+2)));
    const cage=this.list.find(e=>this.info(e.type).Holds);if(cage&&this.love&&!this.saved&&!opts.company?.length){this.captive=this.add(this.love,cage.x,cage.z,2);this.captive.held=true}
    this.tasks=[...onto.links(place,'has_task').map(id=>[id,false]),...onto.links(place,'has_side').map(id=>[id,true])].map(([id,side])=>({id,side,...onto.part(id,'Task'),...this.stage?.task,after:onto.links(id,'after'),effect:onto.part(id,'Effect'),n:0,state:'wait'}));
    if(this.saved){for(const t of this.tasks)if(!t.side){t.state='done';t.n=t.count}for(const e of this.list)if(this.info(e.type).Melts)e.on=false}for(const t of this.tasks){if(this.sideDone.has(t.id))t.state='done';if(t.state==='done')continue;t.s={};KINDS[t.kind].prepare?.(this,t,t.s)}
    for(const t of this.tasks)if(opts.finished?.includes(t.id)&&t.state!=='done')this.quiet(t);
    for(const e of this.list){const S=this.info(e.type).Secret;if(S&&this.found.includes(e.type))e.on=false}
    movesPrepare(this);this.index();
    this.tag=null;this.dims=Object.fromEntries(onto.below('Dimension').map(d=>onto.part(d,'Laws')).map(L=>[L.id,L]));this.law=this.dims.now??{gravity:1,jump:1,glide:1,speed:1,size:1,solid:true};p.size0=p.size;if(this.arena?.law)this.dims.now=this.law={...this.law,...this.arena.law};if(this.stage)this.dims.now=this.law={...this.law,...this.stage.law};if(this.star)this.dims.now=this.law={...this.law,gravity:this.star.gravity,jump:this.star.gravity<.6?1.2:1};this.time='now';this.turn('now',true);if(!this.arena)for(const e of this.list){const S=this.info(e.type).Shard;if(S&&opts.shards?.[S.of]){e.on=false;e.slept=false;e.got=true}}
    if(this.pendingJoin)this.join(this.pendingJoin);this.open=this.saved;this.wake()
  }
  index(){const has=c=>this.list.filter(e=>this.info(e.type)[c]);Object.assign(this,{movers:has('Move'),items:has('Collect'),fires:has('Heat'),pads:has('Platform'),acts:has('Act'),portals:has('Portal'),lost:has('Lead'),wells:has('Fills'),burn:has('Burns'),bushes:has('Picks'),prey:has('Prey'),piles:has('Pile'),beds:has('Rests'),hit:has('Struck'),secrets:has('Secret'),gate:this.list.find(e=>this.info(e.type).Gate)});
    this.solid=new Map();for(const e of this.list){const s=this.info(e.type).Solid;if(s&&!this.info(e.type).Move&&!this.info(e.type).Pushed&&e.on)this.wall(e,s)}this.scary=null;this.shade=null;this.blocks?.enter(this)} // blocks
  wall(e,s){const k=floor(e.x/8)+','+floor(e.z/8);(this.solid.get(k)??this.solid.set(k,[]).get(k)).push({x:e.x,z:e.z,r:s.radius*e.size,h:s.height*e.size,y:e.y+s.height*e.size,id:e.id,crawl:!!this.info(e.type).Crawl})}
  // The top of a solid is a dome: full height in the middle, lower at the rim. Falling, pushing and standing all use this one line.
  roof(s,d){const k=min(1,d/s.r);return s.y-.4*s.h*k*k}
  unwall(e){for(const L of this.solid.values()){const i=L.findIndex(q=>q.id===e.id);if(i>=0)L.splice(i,1)}}
  info(t){let p=this.parts.get(t);if(!p){p={};for(const c of Object.keys(this.o.get(t).set))p[c]=this.o.part(t,c);this.parts.set(t,p)}return p}
  add(type,x,z,turnY=0,lift=0){const L=this.info(type).Look,s=(L?.size??1)*(1+(this.rand()-.5)*2*(L?.vary??0)),e={id:this.list.length,type,x,z,y:this.land.height(x,z)+lift,lift,rot:turnY,size:s,home:[x,z],go:0,speed:0,dist:0,seed:this.rand(),on:true,fire:0,char:0,lit:0};if(this.tag){e.when=this.tag.when;e.deed=this.tag.deed}this.list.push(e);return e}
  all(kind){return this.list.filter(e=>this.o.isA(e.type,kind))}
  scatter(scale){
    const S=this.stage?lay(this.info(this.place).Scatter?.items??{},this.stage.items):this.info(this.place).Scatter?.items??{},placed=new Map(),r=this.rand,T=this.terrain,wet=T.water,key=(x,z)=>floor(x/6)+','+floor(z/6);
    const clear=(x,z,g)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const p of placed.get(key(x+i*6,z+j*6))??[])if(hypot(p[0]-x,p[1]-z)<g+p[2])return false;return true},mark=(x,z,g)=>(placed.get(key(x,z))??placed.set(key(x,z),[]).get(key(x,z))).push([x,z,g]);
    const rank=s=>!s?9:s.at||s.river?0:s.on?2:s.fixed?1:3; // what the story needs is placed before what only decorates
    if(T.shape==='slope')mark(0,T.size*.88,7);else if(this.arena)mark(0,T.shape==='lake'?T.isle:T.size*.55,4);
    for(const s of Object.values(S).sort((a,b)=>rank(a)-rank(b))){
      if(!s||!this.o.types[s.type])continue;this.tag=s.when||s.deed?{when:s.when??null,deed:s.deed??null}:null;
      if(s.at){let [x,z,ry=0,lift=0]=s.at;const I=this.info(s.type);if((I.Portal||I.Shift||I.StarDoor)&&!this.arena)for(let q=0;q<260&&(this.land.height(x,z)<wet+.4||this.land.path(x,z)<(I.Portal?4.2:2.4)&&!(this.land.scale>1)||q&&!clear(x,z,5));q++){const d=1.1*Math.sqrt(q+1),a=q*2.4;x=s.at[0]+cos(a)*d;z=s.at[1]+sin(a)*d} // a way in stands on dry ground
        const e=this.add(s.type,x,z,ry,lift);if(s.air!==undefined)e.y=(this.airBase??=this.land.height(-9,14))+s.air;mark(x,z,s.gap??2);continue}
      if(s.river){const [z,dx=0,ry=0,lift=0]=s.river,x=this.land.river(z)+dx;const e=this.add(s.type,x,z,ry,lift);if(s.level!==undefined)e.y=s.level;mark(x,z,s.gap??2);continue}
      if(s.on){const B=this.list.filter(e=>this.o.isA(e.type,s.on)).sort((a,b)=>this.land.noise(a.x,a.z)-this.land.noise(b.x,b.z)).slice(0,s.count);for(const e of B)this.add(s.type,e.x,e.z,0,(this.info(e.type).Platform?.height??0)*e.size);continue}
      const moves=!!this.info(s.type).Move,n=Math.round((s.count??1)*(s.fixed?1:scale)),near=s.from??12,far=s.to??(this.arena?T.size*.9:90*(this.land.scale??1)),[ax,az]=s.around??[0,0],base=s.angle??0;
      for(let i=0,tries=0;i<n&&tries<n*(s.fixed?200:s.tries??14);tries++){
        let x,z;if(T.shape==='slope'){x=(r()-.5)*2*(s.wide??11);if(s.aside&&abs(x)<s.aside)x=Math.sign(x||1)*(s.aside+r()*((s.wide??11)-s.aside));z=T.size*.72-(s.even?(i+r())/n:r())*T.size*1.5}
        else{const a=(s.even&&tries<n*30?(i+.7*r())/n:r())*2*PI+base,d=Math.sqrt(mix(near*near,far*far,r()));x=ax+cos(a)*d;z=az+sin(a)*d}
        const h=this.land.height(x,z);
        if(!s.wet&&h<wet+.35||s.wet&&(h>wet-.2||h<wet-1.6)||!this.arena&&!s.onPath&&this.land.path(x,z)<2.6||s.grove&&this.land.noise(x*.045+s.grove,z*.045)<.5||!moves&&!clear(x,z,s.gap??1))continue;
        const nu=this.add(s.type,x,z,r()*2*PI,s.lift??0);if(s.afloat)nu.y=wet+.25;if(!moves)mark(x,z,s.gap??1);i++}
    }
  }
  // One ground, three times. A thing may belong to Now, Then or the Dream, and may wait for a deed.
  // Changing time switches things on and off and rebuilds the walls. Nothing is loaded, so it is instant.
  turn(time,quiet){
    if(!quiet&&time===this.time)return;this.time=time;const done=id=>this.tasks.some(t=>t.id===id&&t.state==='done');
    for(const e of this.list){if(!e.when&&!e.deed)continue;const here=(!e.when||e.when===time)&&(!e.deed||done(e.deed));if(!here&&e.on){e.on=false;e.slept=true}else if(here&&e.slept&&!e.got){e.on=true;e.slept=false}}
    const L=this.law=this.dims[time]??this.law,p=this.player;p.size=p.size0*L.size*(this.power?.size??1);this.index();if(!quiet){this.beam=null;this.say('time',{to:time});p.y=Math.max(p.y,this.floor(p.x,p.z,p.y+1))}
  }
  // how deep this body stands before it swims: up to the belly, whatever its size
  wet(type){this.wetOf??=new Map();let v=this.wetOf.get(type);if(v===undefined){const I=this.info(type);if(I.Rig)v=.33;else{const sh=this.o.links(type,'looks_like')[0],L=sh?Object.values(this.o.part(sh,'Parts').list).filter(p=>p?.limb).map(p=>p.limb[0]):[];v=I.Swim||/Beaver|Otter|Frog/.test(type)?.3:L.length&&L[0]>.3?L[0]*.4:.05}this.wetOf.set(type,v)}return v}
  get wade(){return .5*(this.player?.size??.9)}
  floor(x,z,y){let h=this.land.height(x,z);if(this.law?.ice&&h<this.water)h=this.water;for(const p of this.pads){if(!p.on)continue;const P=this.info(p.type).Platform,t=p.y+P.height*p.size;if(hypot(p.x-x,p.z-z)<P.radius*p.size&&y>=t-.5&&t>h)h=t}
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of this.solid?.get(floor(x/8+i)+','+floor(z/8+j))??[]){const d=hypot(s.x-x,s.z-z);if(d<s.r&&s.h<LOW){const t=this.roof(s,d);if(y>=t-.25&&t>h)h=t}}return this.blocks?this.blocks.top(x,z,y,h):h} // blocks
  say(kind,data={}){this.events.push({kind,tick:this.tick,...data})}
  tell(text,who){this.say('text',{text,who})}
  push(e,r){if(e.hero&&!this.law.solid){this.edge(e);return}const tiny=e.hero&&this.law.size*(this.power?.size??1)<.5;if(e.hero)r*=this.law.size;this.blocks?.push(e,r);/* blocks */for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of this.solid.get(floor(e.x/8+i)+','+floor(e.z/8+j))??[]){if(tiny&&s.crawl)continue;const dx=e.x-s.x,dz=e.z-s.z,d=hypot(dx,dz),m=s.r+r;if(d<m&&e.y<(s.h<LOW?this.roof(s,d):s.y)-.2){const k=d>1e-4?m/d:1;e.x=s.x+(d>1e-4?dx:m)*k;e.z=s.z+dz*k}}
    this.edge(e)}
  edge(e){if(this.land.slope){e.x=clamp(e.x,-this.land.rim,this.land.rim);return}const d=hypot(e.x,e.z);if(d>this.land.rim){e.x*=this.land.rim/d;e.z*=this.land.rim/d}}
  join(e){const n=this.graph.to(this.player.id,'follows').length;e.side=n%2?1:-1;e.row=n>>1;e.still=false;this.scary=null;this.graph.add(e.id,'follows',this.player.id,null,'world')}
  leave(e){this.graph.cut(e.id,'follows',this.player.id)}
  back(why){const p=this.player;p.x=this.start[0];p.z=this.start[1];p.y=this.land.height(p.x,p.z);p.speed=0;p.vy=0;p.rot=0;this.say('back',{why})}
  // tasks form a graph: one wakes when everything it comes after is done
  wake(){for(const t of this.tasks)if(t.state==='wait'&&t.after.every(a=>this.tasks.find(x=>x.id===a)?.state==='done')){t.state='on';KINDS[t.kind].begin?.(this,t,t.s);this.say('task',{id:t.id})}
    if(this.tasks.length&&!this.open&&this.tasks.every(t=>t.side||t.state==='done')){this.open=true;this.say('open')}}
  quiet(t){ // done on an earlier visit: the change is there, without the show
    if(t.kind==='light'&&this.net){this.net.solve(t.of);this.net.flow()}
    t.state='done';t.n=t.count;const E=t.effect;if(t.kind==='gather')for(const e of this.all(t.of))e.on=false;if(t.kind==='guide'||t.kind==='herd')for(const e of this.all(t.of))e.on=false;if(t.kind==='douse')for(const e of t.s.B??[]){if(e.fire>0)e.char=.25;e.fire=0}
    if(!E)return;if(E.water_on)this.water=this.waterTo=E.water;if(E.smoke_on)this.smoke=this.smokeTo=E.smoke;if(E.glow)this.glow=E.glow;if(E.gone)for(const e of this.all(E.gone))e.on=false;if(E.frees&&this.captive){this.captive.held=false;this.pendingJoin=this.captive}}
  finish(t){t.state='done';t.n=t.count;const E=t.effect;if(E){if(E.water!==null&&E.water_on)this.waterTo=E.water;if(E.smoke_on)this.smokeTo=E.smoke;if(E.rain)this.shower=this.tick+E.rain*60;if(E.grow)this.grow=true;if(E.glow)this.glow=E.glow;if(E.gone)for(const e of this.all(E.gone)){e.on=false;this.graph.drop(e.id);this.unwall(e)}
      if(E.frees&&this.captive){this.join(this.captive);this.captive.held=false;this.say('freed',{id:this.captive.id})}if(E.say)this.tell(E.say)}const film=this.o.links(t.id,'shows')[0];if(film)this.say('film',{id:film});
    this.say('taskdone',{id:t.id,side:t.side});if(t.gives)this.take(t.gives,t.many);this.turn(this.time,true);this.wake()}
  // the pack: a few slots, each holding one kind of thing
  take(item,n=1){if(!(item in this.pack)&&Object.keys(this.pack).length>=(this.heroInfo.Powers?.slots??6)){this.tell('Your pack is full. Eat something or give it away.');return false}this.pack[item]=(this.pack[item]??0)+n;this.say('take',{item,n});return true}
  drop(item,n=1){if(!((this.pack[item]??0)>=n))return false;this.pack[item]-=n;if(!this.pack[item])delete this.pack[item];return true}
  eat(item){const F=this.o.part(item,'Food'),p=this.player;if(!F||!this.drop(item))return false;p.food=min(100,p.food+F.food);p.drink=min(100,p.drink+F.drink);p.warm=min(100,p.warm+F.warm);this.did.eat=true;this.say('eat',{item});return true}
  get active(){return this.tasks.filter(t=>t.state==='on')}
  hint(){if(this.open&&!this.done&&!this.saved&&this.gate&&this.follow?.state!=='on')return this.gate; // the way on comes before favors, unless you chose to follow one
    for(const t of this.active.sort((a,b)=>a.side-b.side)){if(t.side&&this.tasks.some(x=>!x.side&&x.state!=='done')&&t!==this.follow)continue;const k=KINDS[t.kind],h=(k.point??k.target)?.call(k,this,t,t.s);if(h)return hypot(h.x-this.player.x,h.z-this.player.z)<(k.point?9:0)?null:h}return this.open&&!this.done&&this.gate?this.gate:null}
  near(L,r,ok=()=>true){let b=r,v=null;const p=this.player;for(const e of L)if(e.on&&ok(e)){const d=hypot(e.x-p.x,e.z-p.z);if(d<b){b=d;v=e}}return v}
  step(input={}){
    this.tick++;const t=this.tick*STEP,p=this.player,I=this.heroInfo,dt=STEP;input=this.powers(input,p,I,dt);
    const act=!!input.act&&!this.actHeld;this.actHeld=!!input.act;this.act=act;this.prompt=null;
    if(this.weather?.every>0&&!this.saved){const W=this.weather,c=(t+W.every*.45)%W.every,lead=W.every-W.lasts;this.stormIn=c<lead?lead-c:0;this.rain+=((c>=lead?1:0)-this.rain)*dt*.7}
    else this.rain+=((this.shower>this.tick?1:0)-this.rain)*dt*.7;
    this.water+=clamp(this.waterTo-this.water,-dt*1.1,dt*1.1);this.smoke+=(this.smokeTo-this.smoke)*dt*.35;
    if(this.grow)for(const e of this.burn)if(e.char>0)e.char=max(0,e.char-dt*.12);
    if(!movesFirst(this,input,p,I,dt))this.move(input,p,I,dt);movesAfter(this,p,I,dt);
    if(I.Warm&&this.weather){let heat=0;for(const f of this.fires){const H=this.info(f.type).Heat;if(hypot(f.x-p.x,f.z-p.z)<H.radius)heat=max(heat,H.power)}
      const cold=this.weather.cold+this.weather.storm_cold*this.rain;p.warm=clamp(p.warm+(heat>0?heat:-cold*I.Warm.loss)*dt,0,I.Warm.most);if(p.warm<=0){this.back('cold');p.warm=I.Warm.most}}
    for(const e of this.items)if(e.on){const C=this.info(e.type).Collect;if(hypot(e.x-p.x,e.z-p.z)<C.radius&&abs(e.y-p.y)<C.reach){e.on=false;this.graph.drop(e.id);this.graph.add(p.id,'carries',e.id,null,'world');this.say('light',{id:e.id,type:e.type})}}
    this.live(input,p,I,dt);if(!this.arena)this.room();
    // water for putting out fires
    const well=p.bucket<3&&this.burn.length&&this.near(this.wells,4.2);if(well){this.prompt={text:'Fill the bucket',e:well};if(this.act){this.act=false;p.bucket=3;this.say('fill',{id:well.id})}}
    for(const k of this.active)KINDS[k.kind].step(this,k,k.s,input,dt);
    for(const k of this.active)if(k.n>=k.count)this.finish(k);
    this.after(p,I,dt);watch(this,dt);
    for(const e of this.portals){const d=hypot(e.x-p.x,e.z-p.z);if(d<1.5&&!e.used){e.used=true;this.did.portal=true;this.say('enter',{to:this.o.links(e.type,'opens')[0],id:e.id})}else if(d>4)e.used=false}
    if(this.arena&&!this.done){this.left=this.arena.seconds-t;if(this.open){this.done=true;const u=t/this.arena.seconds;this.say('won',{stars:p.mode==='trail'?t<17.6?3:t<21.5?2:1:u<.45?3:u<.72?2:1,time:t})}else if(this.left<=0||this.fail){this.done=true;this.say('lost',{why:this.fail??'time'})}}
    else if(this.gate&&this.open&&!this.done&&!this.saved&&hypot(this.gate.x-p.x,this.gate.z-p.z)<2.8){this.done=true;this.say('through')}
    for(const e of this.movers)if(e!==p)this.animal(e,t)
  }
  // powers: curl up, send the spirit, call a kit, build a nest
  powers(input,p,I,dt){
    const W=I.Powers??{};if(this.arena&&p.mode!=='walk')return input;
    this.curlDown=!!input.curl;this.heldJump=!!input.jump;if(input.curl&&!this.curlHeld&&!this.ghost)rollNow(this,p);this.curlHeld=!!input.curl;
    const curl=input.curl&&!(p.roll>0)&&p.speed<5&&p.mode==='walk'&&p.vy===0&&!this.ghost;p.curl=clamp((p.curl??0)+(curl?dt*3.5:-dt*4));if(curl){this.did.curl=true;p.warm=min(I.Warm?.most??100,p.warm+W.curl*dt);p.rest=min(100,p.rest+W.curl*.45*dt);input={act:input.act}}
    if(input.spirit&&!this.spiritHeld&&W.spirit>0&&p.mode==='walk'){if(this.ghost)this.ghost=null;else{this.ghost={x:p.x,y:p.y+1.2,z:p.z,rot:p.rot,t:W.spirit,speed:0,dist:0};this.did.spirit=true;this.say('spirit')}}this.spiritHeld=!!input.spirit;
    if(this.ghost){const g=this.ghost,l=hypot(input.x??0,input.z??0);g.t-=dt;g.speed+=((l>.1?12:0)-g.speed)*dt*5;if(l>.1)g.rot=turn(g.rot,atan2(-input.x,-input.z),1-exp(-dt*7));g.x-=sin(g.rot)*g.speed*dt;g.z-=cos(g.rot)*g.speed*dt;g.dist+=g.speed*dt;const r=hypot(g.x,g.z),R=this.land.rim+8;if(r>R){g.x*=R/r;g.z*=R/r}g.y+=(this.floor(g.x,g.z,99)+1.3+sin(this.tick*.05)*.25-g.y)*dt*5;
      if(W.spirit>=15&&input.tail)for(const e of this.hit)if(e.on&&hypot(e.x-g.x,e.z-g.z)<3&&e.struck!==this.tick-1)e.struck=this.tick;
      if(W.spirit>=20)for(const e of this.list)if(this.info(e.type).Look?.glow>.3&&!e.lit&&hypot(e.x-g.x,e.z-g.z)<5)e.lit=1;
      for(const e of this.secrets)if(e.on&&!e.known&&hypot(e.x-g.x,e.z-g.z)<9){e.known=true;this.say('known',{id:e.id})}
      if(g.t<=0){this.ghost=null;this.say('spiritback')}return{}}
    // moon gates, and the ninth tail, step between Now and Then
    if(!this.arena){let near=null;for(const e of this.gates??=this.list.filter(e=>this.info(e.type).Shift))if(e.on&&hypot(e.x-p.x,e.z-p.z)<1.6)near=e;if(near&&!this.gateHeld&&this.time!=='dream'){const to=this.info(near.type).Shift.to;this.turn(this.time===to?'now':to)}this.gateHeld=!!near;
      if(this.law.calm){p.rest=min(100,p.rest+dt);p.food=min(100,p.food+dt*.25);p.drink=min(100,p.drink+dt*.3)}
      if(this.law.wind){const a=this.tick*STEP*.23,k=this.law.wind*(.6+.4*sin(this.tick*.013))*(p.air>.3?1.5:.45);p.x+=cos(a)*k*dt;p.z+=sin(a)*k*dt}
      for(const e of this.shards??=this.list.filter(e=>this.info(e.type).Shard))if(e.on&&hypot(e.x-p.x,e.z-p.z)<1.5+.5*this.law.size&&abs(e.y-p.y)<1.6){e.on=false;e.got=true;this.say('shard',{id:e.id,type:e.type,dim:this.info(e.type).Shard.of})}
      if(this.time==='dream'){this.dream-=dt;p.rest=100;p.warm=I.Warm?.most??100;if(this.dream<=0||input.curl&&this.dream<this.dreamFor-2){this.turn('now');this.say('woke')}}}
    for(const e of this.rings??=this.list.filter(e=>this.info(e.type).StarDoor))if(e.on){const d=hypot(e.x-p.x,e.z-p.z);if(d<3.6){this.prompt={text:this.info(e.type).Act.prompt,e};if(input.act&&!this.actHeld0){this.say('ring',{id:e.id,home:this.info(e.type).StarDoor.home})}}}this.actHeld0=!!input.act;
    this.sniff=!!input.sniff&&p.mode==='walk';if(this.sniff)this.did.sniff=true;
    if(input.call&&!this.callHeld){this.say('howl');if(this.kits.length&&!this.helpers?.length&&!this.arena){this.helpers=[];for(const k of this.kits.slice(-(W.calls??1))){const e=this.add('HomeKit'+k,p.x+3,p.z+3);this.movers.push(e);this.join(e);e.stay=50;this.helpers.push(e);this.say('spawn',{id:e.id})}}}this.callHeld=!!input.call;
    if(this.helpers?.length)for(const e of this.helpers.slice()){e.stay-=dt;e.busy=(e.busy??2)-dt;if(e.fetch){const f=e.fetch;if(hypot(f.x-e.x,f.z-e.z)<1.3){const Q=this.info(f.type);if(Q.Picks&&(f.left??Q.Picks.left)>0){f.left=(f.left??Q.Picks.left)-1;this.take(Q.Picks.item)}else if(Q.Pile&&f.on){f.on=false;this.say('burst',{id:f.id});if(Q.Pile.item)this.take(Q.Pile.item)}e.fetch=null;e.goal=null;e.busy=5}else if((e.busy)<-7){e.fetch=null;e.goal=null;e.busy=4}}
        else if(e.busy<=0){const f=nearestOf(e,[...this.bushes.filter(b=>(b.left??this.info(b.type).Picks.left)>0),...this.piles.filter(b=>b.on)],13);if(f){e.fetch=f;e.goal=[f.x,f.z];e.pace=7}else e.busy=3}
        if(e.stay<=0){e.on=false;this.leave(e);this.helpers.splice(this.helpers.indexOf(e),1);this.say('kitleaves',{id:e.id})}}
    if(input.nest&&!this.nestHeld&&this.nest&&!this.arena){if(this.drop('Leaves',3)){const n=this.nest;n.on=true;n.x=p.x-sin(p.rot)*1.3;n.z=p.z-cos(p.rot)*1.3;n.y=this.land.height(n.x,n.z);this.start=[p.x,p.z];this.did.nest=true;this.say('nest',{id:n.id,at:[n.x,n.z]})}else this.tell('A nest takes three bundles of leaves. Pounce on leaf piles.')}this.nestHeld=!!input.nest;
    if(W.sense>0&&this.tick%60===0){let b=W.sense;for(const e of this.secrets)if(e.on&&!this.found.includes(e.type)){const d=hypot(e.x-p.x,e.z-p.z);if(d<b)b=d}this.sensed=1-b/W.sense}
    return input
  }
  // staying alive: hunger, thirst and tiredness fall slowly. Nothing kills a fox, but a weak fox is slow.
  live(input,p,I,dt){
    const N=I.Needs;if(N&&!this.arena){const hard=p.speed>5?1.5:1;p.food=max(0,p.food-N.food*dt);p.drink=max(0,p.drink-N.drink*dt);p.rest=max(0,p.rest-N.rest*hard*dt);p.weak=p.food<=0||p.drink<=0||p.rest<=0;for(const k of ['food','drink','rest'])if(p[k]<22&&!(p['low_'+k])){p['low_'+k]=true;this.say('need',{k})}else if(p[k]>35)p['low_'+k]=false}
    if(p.speed>5)this.did.run=true;if(p.speed>1)this.did.walk=true;if(p.air>.5)this.did.jump=true;
    // tail: a quick turn that works levers and buttons
    p.spin=max(0,p.spin-dt*2.6);if(input.tail&&!this.tailHeld&&p.spin<=0&&p.mode==='walk'){p.spin=1;this.did.tail=true;this.tailed=(this.tailed??0)+1;this.say('tail');for(const e of this.hit)if(e.on&&hypot(e.x-p.x,e.z-p.z)<2.9){e.struck=this.tick;this.say('struck',{id:e.id});const S=this.info(e.type).Struck;if(S.line&&!e.told){e.told=true;this.tell(S.line)}if(S.opens&&!e.used){e.used=true;e.lit=1;for(const x of this.all(S.opens)){x.on=false;this.unwall(x);this.graph.drop(x.id)}}}}this.tailHeld=!!input.tail;
    // pounce: a flat fast leap. What it lands on is caught, or bursts open
    if(input.pounce&&!this.pounceHeld&&p.leap<=0&&p.vy===0&&p.mode==='walk'){p.leap=1;p.vy=6.2;p.y+=.06;this.did.pounce=true;this.say('pounce')}this.pounceHeld=!!input.pounce;
    if(p.leap>0){p.leap=max(0,p.leap-dt*1.75);p.speed=max(p.speed,11*p.leap);
      for(const e of this.prey)if(e.on&&hypot(e.x-p.x,e.z-p.z)<1.5){e.on=false;this.graph.drop(e.id);this.take(this.info(e.type).Prey.item);this.did.catch=true;this.say('caught',{id:e.id})}
      for(const e of this.piles)if(e.on&&hypot(e.x-p.x,e.z-p.z)<1.7*e.size){e.on=false;this.graph.drop(e.id);const P=this.info(e.type).Pile;this.say('burst',{id:e.id});if(P.item)this.take(P.item,I.Powers?.forage??1);else this.tell('Only leaves. It was still worth it.')}}
  }
  after(p,I,dt){for(const e of this.notes??=this.list.filter(e=>this.info(e.type).Note))if(e.on&&!e.read&&hypot(e.x-p.x,e.z-p.z)<2){e.read=true;e.lit=1;this.say('letter',{id:e.id,type:e.type});this.tell(this.info(e.type).Note.line,'love')}
    // what E does when no task needs it
    for(const e of this.secrets)if(e.on&&!this.found.includes(e.type)&&hypot(e.x-p.x,e.z-p.z)<2.2&&abs(e.y-p.y)<2.5){this.found.push(e.type);e.lit=1;this.say('secret',{type:e.type});this.tell(this.info(e.type).Secret.line)}
    if(this.blocks&&!this.arena&&p.mode==='walk'){if(this.gathering)this.blocks.gather(this,p);if(!this.prompt&&this.blocks.touch(this,p))return} // blocks
    if(this.arena||p.mode!=='walk'||this.prompt)return;const b=this.near(this.bushes,2.4,e=>(e.left??this.info(e.type).Picks.left)>0);
    if(b){const P=this.info(b.type).Picks;this.prompt={text:P.prompt,e:b};if(this.act){this.act=false;b.left=(b.left??P.left)-1;this.take(P.item,I.Powers?.forage??1);this.did.pick=true}return}
    const bed=this.near(this.beds,3.6);if(bed&&p.rest>=92&&this.time==='now'&&this.o.part(this.place,'Then')){this.prompt={text:'Close your eyes and dream',e:bed};if(this.act){this.act=false;this.dream=this.dreamFor=75;this.turn('dream')}return}
    if(bed&&p.rest<92){this.prompt={text:'Rest here',e:bed};if(this.act){this.act=false;p.rest=100;p.warm=100;this.did.rest=true;this.say('sleep')}return}
    if(p.drink<92&&this.water>this.terrain.water-1&&this.land.height(p.x-sin(p.rot)*1.1,p.z-cos(p.rot)*1.1)<this.water+.12){this.prompt={text:'Drink',e:null};if(this.act){this.act=false;p.drink=100;this.did.drink=true;this.say('drink')}}
  }
  move(input,p,I,dt){
    const M=I.Move,J=I.Jump??{height:0,glide:0},ix=input.x??0,iz=input.z??0,len=hypot(ix,iz),L=this.land;
    if(p.mode==='fly'){ // steady flight: turn, climb while jump is held
      const want=len>.1?atan2(-ix,-iz):p.rot,b=p.rot;p.rot=turn(p.rot,want,1-exp(-dt*2.1));let d=p.rot-b;if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;p.lean+=(clamp(d/dt*.5,-1,1)-p.lean)*dt*5;p.speed+=(12-p.speed)*dt*2;p.vy+=((input.jump?6:-3.4)-p.vy)*dt*2.6;
      p.x-=sin(p.rot)*p.speed*dt;p.z-=cos(p.rot)*p.speed*dt;p.y=clamp(p.y+p.vy*dt,L.height(p.x,p.z)+1.4,34);p.air=1;p.dist+=p.speed*dt*.25;this.push(p,.3);return}
    if(p.mode==='trail'){ // forward on its own; steer and jump
      const v=p.trip>0?4.5:12+(input.sprint?1:0);p.speed+=(v-p.speed)*dt*(p.trip>0?9:2);p.sx=(p.sx??0)+(clamp(ix,-1,1)*8-(p.sx??0))*dt*7;p.x=clamp(p.x+p.sx*dt,-8.4,8.4);p.z-=p.speed*dt;p.rot=atan2(-p.sx,p.speed)*.9;p.lean=clamp(-p.sx*.09,-1,1);p.dist+=p.speed*dt;const g=L.height(p.x,p.z);if(p.y<=g+.05&&input.jump&&!p.held&&p.trip<=0){p.vy=9.6;p.held=true;this.say('jump')}if(!input.jump)p.held=false;p.vy-=(input.jump&&p.vy>0?19:29)*dt;p.y+=p.vy*dt;if(p.y<=g){if(p.vy<-6)this.say('land');p.y=g;p.vy=0}p.air+=((p.y>g+.12?1:0)-p.air)*dt*11;return}
    if(p.mode==='slide'){ // downhill on ice: gravity runs, the player steers
      p.speed+=((p.bump>0?6:input.jump?19:15)-p.speed)*dt*1.2;p.bump=max(0,(p.bump??0)-dt);p.sx=(p.sx??0)+(clamp(ix,-1,1)*11-(p.sx??0))*dt*3.4;p.x+=p.sx*dt;p.z-=p.speed*dt;const bx=p.x,bz=p.z;this.push(p,.45);if(hypot(p.x-bx,p.z-bz)>.02&&p.bump<=0){p.bump=.7;this.say('bump')}
      p.rot=atan2(-p.sx*dt,p.speed*dt)*.8;p.lean=clamp(-p.sx*.09,-1,1);p.y=L.height(p.x,p.z);p.air=0;p.dist+=p.speed*dt*.16;return}
    const X=this.power??{},W={...this.law,speed:this.law.speed*(X.run??1),jump:this.law.jump*(X.jump??1),glide:this.law.glide*(X.glide??1)},deep=!W.ice&&L.height(p.x,p.z)<this.water-this.wade&&p.y<this.water+.1,dash=input.sprint&&input.run&&!p.weak&&p.rest>4,top=(input.run&&!p.weak?M.run*(dash?1.4:1):M.walk)*(deep?.55:1)*W.speed;if(dash&&len>.1&&I.Needs&&!this.arena)p.rest=max(0,p.rest-dt*1.1);
    const grip=this.blocks?.grip(p)??1; // blocks
    p.speed+=((len>.08?top*min(1,len):0)-p.speed)*(1-exp(-dt*grip*(len>.08?6:9)));
    const slip=W.slip&&L.height(p.x,p.z)<this.water&&p.y<this.water+.2;if(slip){p.gx=(p.gx??0)*(1-dt*.55)-sin(p.rot)*p.speed*dt*1.5;p.gz=(p.gz??0)*(1-dt*.55)-cos(p.rot)*p.speed*dt*1.5;const g=hypot(p.gx,p.gz);if(g>13){p.gx*=13/g;p.gz*=13/g}p.x+=p.gx*dt*W.slip;p.z+=p.gz*dt*W.slip}else p.gx=p.gz=0;
    if(len>.08){const w=atan2(-ix,-iz),b=p.rot;p.rot=turn(p.rot,w,1-exp(-dt*grip*M.turn));let d=p.rot-b;if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;p.lean+=(clamp(d/dt*.22,-1,1)-p.lean)*dt*7}else p.lean*=1-dt*6;
    p.x-=sin(p.rot)*p.speed*dt;p.z-=cos(p.rot)*p.speed*dt;p.dist+=p.speed*dt;this.push(p,.35);
    let g=this.floor(p.x,p.z,p.y);p.swim=g<this.water-this.wade&&p.y<this.water+.15;if(g<this.water-this.wade)g=this.water-this.wade;
    const ground=p.y<=g+.04;
    if(ground&&input.jump&&!p.held&&J.height>0){p.vy=Math.sqrt(2*22*J.height*W.jump);p.y=g+.05;p.held=true;this.say('jump')}
    if(ground)p.jumps=0;else if(input.jump&&!p.held&&(p.jumps??0)<(I.Powers?.twice??0)+(X.flaps??0)){p.jumps=(p.jumps??0)+1;p.held=true;p.vy=Math.sqrt(2*22*J.height*W.jump)*.92;this.say('jump')}
    if(!input.jump)p.held=false;
    if(!ground||p.vy>0){p.vy-=22*W.gravity*dt;if(input.jump&&p.vy<0&&J.glide>0)p.vy=max(p.vy,-J.glide*W.glide);p.y+=p.vy*dt;if(p.y<=g){p.y=g;if(p.vy<-5)this.say('land');p.vy=0}}else{p.vy=0;p.y=p.y>g?max(g,p.y-9*dt):g}
    p.air+=((p.y>g+.12?1:0)-p.air)*dt*11
  }
  animal(e,t){
    if(e.held)return;if(e.on===false)return;
    const A=this.info(e.type),M=A.Move,dt=STEP,r=()=>{e.seed=(e.seed*9301.13+.49297)%1;return e.seed};let tx=null,tz,v=0;
    if(e.goal){[tx,tz]=e.goal;v=hypot(tx-e.x,tz-e.z)>.7?e.pace??M.run:0}
    else{
    const lead=this.graph.one(e.id,'follows');if(lead!==undefined){const F=A.Follow??{beside:1.7,behind:.6},o=this.list[lead];if(!e.row){const at=(e.x-o.x)*cos(o.rot)-(e.z-o.z)*sin(o.rot);if(abs(at)>.45)e.side=sign(at)} // stay on the side where you are: nobody walks through a friend who turns round
      const s=e.side*(F.beside+(e.row??0)*.5),b=F.behind+(e.row??0)*1.5;tx=o.x+cos(o.rot)*s+sin(o.rot)*b;tz=o.z-sin(o.rot)*s+cos(o.rot)*b;const d=hypot(tx-e.x,tz-e.z);v=d>.5?min(max(M.run,8)*1.2,d*2.2):0;if(d>30){e.x=tx;e.z=tz}}
    if(tx===null&&this.shy(e.type)&&(this.tick+e.id)%6===0){let best=1e9;e.flee=0;const was=this.graph.one(e.id,'flees_from');
      for(const m of this.scary??=this.feared()){if(m===e)continue;const d=hypot(m.x-e.x,m.z-e.z);if(d<best&&d<this.fears(e.type,m.type)){best=d;e.flee=1;e.from=m.id;const back=this.law.flip?-1:1;e.fx=(e.x-m.x)*back;e.fz=(e.z-m.z)*back}}
      if(e.flee){e.plan=null;e.stay=0;e.doing=null}if(e.flee)this.graph.add(e.id,'flees_from',e.from,null,'world');else if(was!==undefined)this.graph.cut(e.id,'flees_from',was)}
    if(tx===null&&e.shy>0){e.shy-=dt;e.doing=null;e.stay=0;tx=e.home[0];tz=e.home[1];v=M.walk}
    if(tx===null&&e.flee){tx=e.x+e.fx*4;tz=e.z+e.fz*4;v=M.run}
    else if(tx===null&&A.Signal&&this.stormIn<A.Signal.before){
      if(!e.shelter){let best=70;for(const s of this.shelters(e.type)){const d=hypot(s.x-e.x,s.z-e.z);if(d<best){best=d;e.shelter=[s.x+1.5*cos(e.id),s.z+1.5*sin(e.id)];this.graph.add(e.id,'shelters_at',s.id,null,'world')}}e.shelter??=e.home}
      [tx,tz]=e.shelter;v=hypot(tx-e.x,tz-e.z)>1.2?M.run*.6:0}
    else if(tx===null&&A.Fly&&M.run>0&&this.o.links(e.type,'perches_on').length){ // birds go from perch to perch, and sit
      if(e.sit>0){e.sit-=dt;e.speed=0;e.alt+=(e.top-e.alt)*dt*4;e.y=e.alt;if(this.player&&hypot(this.player.x-e.x,this.player.z-e.z)<5&&abs(this.player.y-e.y)<4)e.sit=0;if(e.sit<=0)e.spot=null;e.flap=0;return}
      if(!e.spot){const L=this.spots(e.type,'perches_on').filter(s=>s.on&&hypot(s.x-e.home[0],s.z-e.home[1])<46);if(L.length){const s=L[floor(r()*L.length)],S=this.info(s.type).Solid,h=S?S.height*s.size*(this.o.isA(s.type,'Tree')?.92:1):1;e.spot=[s.x+(r()-.5)*.8,s.z+(r()-.5)*.8,s.y+h];this.graph.add(e.id,'heads_for',s.id,null,'world')}else e.spot=[e.home[0],e.home[1],e.y]}
      const [sx,sz,sy]=e.spot,d=hypot(sx-e.x,sz-e.z),cruise=max(this.land.height(e.x,e.z),this.water)+A.Fly.height*e.size;e.alt??=cruise;e.top=sy;const want=d<9?sy+d*.35:max(cruise,sy+2);e.alt+=(want-e.alt)*dt*1.3;const v=M.run*(d<6?.35+d/6*.65:1);e.rot=turn(e.rot,atan2(-(sx-e.x),-(sz-e.z)),1-exp(-dt*(d<6?5:1.8)));e.speed+=(v-e.speed)*dt*2;e.x-=sin(e.rot)*e.speed*dt;e.z-=cos(e.rot)*e.speed*dt;e.dist+=e.speed*dt;e.y=e.alt;e.flap=1;if(d<.45){e.sit=5+r()*14;e.x=sx;e.z=sz;this.graph.cut(e.id,'heads_for',this.graph.one(e.id,'heads_for'))}return}
    else if(tx===null&&!e.free&&A.Wander?.radius!==0&&this.busy(e.type)){ // a small life: pick somewhere the graph says it goes, walk there, do something
      const p=this.player,close=A.Act&&p&&hypot(p.x-e.x,p.z-e.z)<4.2;if(close){tx=e.x;tz=e.z;v=0;e.rot=turn(e.rot,atan2(-(p.x-e.x),-(p.z-e.z)),1-exp(-dt*5));e.doing='look'}
      else if(e.stay>0){e.stay-=dt;v=0;tx=e.x;tz=e.z;if(e.stay<=0){e.doing=null;e.plan=null}}
      else{if(!e.plan){const mates=this.o.links(e.type,'plays_with'),mate=mates.length&&r()<.45?this.movers.find(m=>m!==e&&m.on&&mates.includes(m.type)&&hypot(m.x-e.x,m.z-e.z)<26):null;if(mate)e.plan={mate,t:5+r()*6};else{const L=this.spots(e.type,'visits').filter(s=>s.on&&hypot(s.x-e.home[0],s.z-e.home[1])<26&&hypot(s.x-e.x,s.z-e.z)>2.5);if(L.length){const s=L[floor(r()*L.length)],E=this.o.between(e.type,'visits',s.type).data;e.plan={s,does:E.does??'look',secs:(E.secs??6)*(.6+r()*.8),t:24,a:r()*2*PI};this.graph.add(e.id,'heads_for',s.id,null,'world')}else if(!mates.length)e.free=true;else{e.stay=3+r()*4;e.doing='look'}}}
        const q=e.plan;if(q){q.t-=dt;if(q.mate){tx=q.mate.x+cos(q.t)*1.5;tz=q.mate.z+sin(q.t)*1.5;v=M.run*.62;if(q.t<=0){e.plan=null;e.stay=1+r()*2;e.doing='look'}}
          else{const R=(this.info(q.s.type).Solid?.radius??.2)*q.s.size+.75*e.size;tx=q.s.x+cos(q.a)*R;tz=q.s.z+sin(q.a)*R;const d=hypot(tx-e.x,tz-e.z);v=d>9?M.walk*1.7:M.walk;if(d<.5||hypot(q.s.x-e.x,q.s.z-e.z)<R+.35){e.stay=q.secs;e.doing=q.does;const c=this.graph.one(e.id,'heads_for');if(c!==undefined)this.graph.cut(e.id,'heads_for',c);v=0}else if(q.t<=0)e.plan=null}}}}
    else if(A.Wander&&tx===null){if(e.shelter){e.shelter=null;const s=this.graph.one(e.id,'shelters_at');if(s!==undefined)this.graph.cut(e.id,'shelters_at',s)}e.go-=dt;if(e.go<=0){e.go=2+r()*6;e.rest=r()<A.Wander.rest;const a=r()*2*PI,d=r()*A.Wander.radius;e.tx=e.home[0]+cos(a)*d;e.tz=e.home[1]+sin(a)*d}
      tx=e.tx;tz=e.tz;v=e.rest||hypot(tx-e.x,tz-e.z)<.8?0:M.walk}}
    const why=e.goal?'goal':this.graph.one(e.id,'follows')!==undefined?'follow':e.flee?'flee':e.shelter?'shelter':v>0?'stroll':'rest';
    gait(e,{x:tx,z:tz,speed:v,why},dt,A,r);const ox=e.x,oz=e.z;if(e.speed<.01&&!A.Fly&&e.still0){e.y+=(e.base+e.hopY-e.y);return}e.still0=true;e.x-=sin(e.rot)*e.speed*dt;e.z-=cos(e.rot)*e.speed*dt;
    if(this.arena&&!A.Fly&&!e.goal&&(this.tick+e.id)%2===0)for(const o of this.movers){if(o===e||!o.on||o.held||this.info(o.type).Fly)continue;const dx=e.x-o.x,dz=e.z-o.z,q=(e.size+o.size)*(o.hero?.32:.27),d2=dx*dx+dz*dz;if(d2<q*q&&d2>1e-6){const d=Math.sqrt(d2),k=(q-d)*.12/d;e.x+=dx*k;e.z+=dz*k}} // nobody stands inside somebody
    if(!A.Fly){this.push(e,.3);if(this.land.height(e.x,e.z)<this.water-this.wet(e.type)*e.size&&!e.goal&&this.graph.one(e.id,'follows')===undefined){e.x=ox;e.z=oz;e.go=0;e.plan=null;e.shy=1.6}const went=hypot(e.x-ox,e.z-oz)/dt;if(went<e.speed*.6&&e.speed>.3){e.dist-=(e.speed-went)*dt;if(went<e.speed*.25&&!e.goal){e.plan=null;e.shy=max(e.shy??0,.7)}}}
    let h=max(this.land.height(e.x,e.z),this.water-.3);if(this.blocks)h=this.blocks.top(e.x,e.z,e.base??e.y,h);/* blocks */e.base=h;
    e.y=A.Fly?h+A.Fly.height*(A.Fly.height>3?e.size:1)+sin(t*1.3+e.id)*A.Fly.bob:h+e.hopY
  }
  // everybody makes room for everybody, also while standing. In small games bodies may touch: there it is part of the play
  room(){const L=this.crowd=this.movers.filter(e=>e.on!==false&&!this.info(e.type).Falls&&(!this.info(e.type).Fly||e.sit>0&&e.y<this.land.height(e.x,e.z)+.8));if(this.player&&!L.includes(this.player))L.push(this.player);
    for(const e of L){if(e===this.player||e.held||this.info(e.type).Fly)continue;const [x,z]=apart(this,e);if(!x&&!z)continue;const ox=e.x,oz=e.z;e.x+=x;e.z+=z;this.push(e,.3);if(this.land.height(e.x,e.z)<this.water-this.wet(e.type)*e.size&&this.land.height(ox,oz)>=this.water-this.wet(e.type)*e.size){e.x=ox;e.z=oz}else e.y+=max(this.land.height(e.x,e.z),this.water-.3)-max(this.land.height(ox,oz),this.water-.3)}}
  busy(t){this.busyOf??=new Map();let v=this.busyOf.get(t);if(v===undefined){v=this.o.links(t,'visits').length>0||this.o.links(t,'plays_with').length>0;this.busyOf.set(t,v)}return v}
  spots(t,rel){const k=t+rel;this.spotOf??=new Map();let v=this.spotOf.get(k);if(!v){const ok=new Map();v=this.list.filter(s=>{let b=ok.get(s.type);if(b===undefined)ok.set(s.type,b=!!this.o.between(t,rel,s.type));return b});this.spotOf.set(k,v)}return v}
  shelters(t){this.shade??=new Map();let v=this.shade.get(t);if(!v){const ok=new Map();v=this.list.filter(s=>{let k=ok.get(s.type);if(k===undefined)ok.set(s.type,k=!!this.o.between(t,'shelters_under',s.type));return k});this.shade.set(t,v)}return v}
  feared(){const T=[...new Set(this.movers.map(m=>m.type))];return this.movers.filter(m=>T.some(t=>this.fears(t,m.type)))} // only these need checking, so ten thousand rabbits stay cheap
  shy(t){this.shyOf??=new Map();let v=this.shyOf.get(t);if(v===undefined){v=this.o.links(t,'fears').length>0;this.shyOf.set(t,v)}return v}
  fears(a,b){const k=a+'>'+b;this.memo??=new Map();let v=this.memo.get(k);if(v===undefined){v=this.o.between(a,'fears',b)?.data.distance??0;this.memo.set(k,v)}return v}
  hash(){let h=2166136261;const f=new Float64Array(1),u=new Uint32Array(f.buffer);const add=v=>{f[0]=v;h=Math.imul(h^u[0],16777619);h=Math.imul(h^u[1],16777619)};
    add(this.tick);add(this.water);for(const t of this.tasks)add(t.n);for(const e of this.list){add(e.type.length);add(e.x);add(e.y);add(e.z);add(e.rot);add(e.on?1:0)}return(h>>>0).toString(16).padStart(8,'0')}
}
// A player made of rules. It looks at the first open task and does what a person would do. Used by tests and by "Watch".
// a ring that is not the goal is walked around
function pastRings(w,b,goal){if(w.arena||!(b.x||b.z))return b;const p=w.player,l=Math.hypot(b.x,b.z)||1,x=b.x/l,z=b.z/l;for(const e of w.portals){if(!e.on||Math.abs(e.y-p.y)>2.5||goal&&hypot(goal.x-e.x,goal.z-e.z)<4.5)continue;const dx=e.x-p.x,dz=e.z-p.z,f=dx*x+dz*z,s=dx*z-dz*x;if(f>-1&&f<4.5&&Math.abs(s)<2.2){const k=s>0?-1:1;return{...b,x:x*.35+z*k,z:z*.35-x*k}}}return b}
export function guide(w,only){
  for(const t of only?[only]:w.active.filter(t=>!t.side)){if(w.time==='dream'&&!w.all(t.of).some(e=>e.when==='dream'))return{curl:true};const b=KINDS[t.kind].bot?.(w,t,t.s);if(b)return careful(w,t.kind==='win'||t.kind==='learn'?b:pastRings(w,b,KINDS[t.kind].target?.(w,t,t.s)))}
  return w.open&&w.gate?careful(w,pastRings(w,walk(w,w.gate),w.gate)):{}
}
export function walk(w,t,opt={}){const p=w.player;if(!t)return{};let dx=t.x-p.x,dz=t.z-p.z,d=hypot(dx,dz)||1;
  const slow=p.speed>1&&hypot(p.x-(w.lx??1e9),p.z-(w.lz??1e9))<p.speed*STEP*.35;w.stuck=slow?(w.stuck??0)+1:max(0,(w.stuck??0)-.4);w.lx=p.x;w.lz=p.z;if(w.stuck>90){w.side=-(w.side??1);w.stuck=20}
  if(d<.9&&p.y-t.y>1.1&&p.vy!==0)return{x:0,z:0,jump:false}; // right above it: fall, do not run in circles in the air
  dx/=d;dz/=d;[dx,dz]=around(w,p,dx,dz,d,t);const s=w.stuck>14?1.15*(w.side??1):0,go=d<(opt.stop??0)?0:1;
  // Touching something is a reason to turn, not to jump. Once the button is let go in the air it stays up until the landing, or the fox bounces.
  const high=t.y-p.y>1.2&&d<5&&!opt.low,jump=p.vy===0?!p.held&&(high||w.stuck>60):p.held&&t.y>p.y-2&&!opt.low;
  return{x:(dx*cos(s)-dz*sin(s))*go,z:(dx*sin(s)+dz*cos(s))*go,run:opt.run??d>5,jump,act:opt.act&&d<opt.act&&w.tick%8===0}}
// Bends the way ahead past solid things, before the fox touches them. The goal itself may be solid, so that one is left alone.
export function around(w,p,dx,dz,d,t){let bend=0;const see=1.6+p.speed*.32;
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of w.solid.get(floor(p.x/8+i)+','+floor(p.z/8+j))??[]){
    if(p.y>s.y-.2||hypot(s.x-t.x,s.z-t.z)<s.r+.9)continue;const ex=s.x-p.x,ez=s.z-p.z,on=ex*dx+ez*dz,off=ex*dz-ez*dx,m=s.r+.62;
    if(on<-.1||on>min(d,see+s.r)||abs(off)>m)continue;const k=(1-abs(off)/m*.55)*(1-clamp((on-s.r)/see)*.6)*1.35;if(k>abs(bend))bend=(abs(off)>.08?-Math.sign(off):w.side??1)*k}
  const x=dx+dz*bend,z=dz-dx*bend,l=hypot(x,z)||1;return[x/l,z/l]}
